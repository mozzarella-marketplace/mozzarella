import "server-only";
import { randomInt } from "node:crypto";
import { PLATFORM_ADMIN_SCHOOL_CODE } from "@/consts/schools";
import { Prisma, type PrismaClient } from "@/lib/generated/prisma/client";

export class ProvisioningError extends Error {
  constructor(public readonly status: 404 | 409 | 503) {
    super("School account provisioning failed");
    this.name = "ProvisioningError";
  }
}

const generateCode = () =>
  randomInt(0x10000).toString(16).padStart(4, "0").toUpperCase();

const isUniqueConflict = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002";

export const createSchool = async (
  database: {
    school: {
      findUnique: (input: { where: { id: string } }) => Promise<{
        id: string;
        schoolCode: string;
        name: string;
        city: string;
      } | null>;
      create: (input: {
        data: { id: string; schoolCode: string; name: string; city: string };
      }) => Promise<{
        id: string;
        schoolCode: string;
        name: string;
        city: string;
      }>;
    };
  },
  input: { requestId: string; name: string; city: string },
  nextCode = generateCode,
) => {
  for (let attempt = 0; attempt < 32; attempt++) {
    const existing = await database.school.findUnique({
      where: { id: input.requestId },
    });
    if (existing) {
      if (existing.name !== input.name || existing.city !== input.city) {
        throw new ProvisioningError(409);
      }
      return existing;
    }

    const schoolCode = nextCode();
    if (schoolCode === PLATFORM_ADMIN_SCHOOL_CODE) continue;

    try {
      return await database.school.create({
        data: {
          id: input.requestId,
          schoolCode,
          name: input.name,
          city: input.city,
        },
      });
    } catch (error) {
      if (!isUniqueConflict(error)) throw error;
    }
  }

  throw new ProvisioningError(503);
};

export const updateSchoolDetails = async (
  database: PrismaClient,
  input: { schoolCode: string; name: string; city: string },
) => {
  if (input.schoolCode === PLATFORM_ADMIN_SCHOOL_CODE) {
    throw new ProvisioningError(404);
  }
  try {
    return await database.school.update({
      where: { schoolCode: input.schoolCode },
      data: { name: input.name, city: input.city },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new ProvisioningError(404);
    }
    throw error;
  }
};

const accountSelection = {
  id: true,
  schoolCode: true,
  personalCode: true,
  role: true,
} as const;

export const createSchoolAccount = async (
  database: PrismaClient,
  input: { requestId: string; schoolCode: string; role: "teacher" | "student" },
  ensureAccount: (identity: {
    requestId: string;
    schoolCode: string;
    personalCode: string;
  }) => Promise<{ kind: "ready"; subject: string } | { kind: "collision" }>,
  nextCode = generateCode,
) => {
  if (input.schoolCode === PLATFORM_ADMIN_SCHOOL_CODE) {
    throw new ProvisioningError(404);
  }
  for (let attempt = 0; attempt < 32; attempt++) {
    const reserved = await database.$transaction(async (transaction) => {
      // Serialize code allocation and completion within each school.
      const schools = await transaction.$queryRaw<{ school_code: string }[]>`
        SELECT "school_code" FROM "schools"
        WHERE "school_code" = ${input.schoolCode} FOR UPDATE
      `;
      if (schools.length === 0) throw new ProvisioningError(404);

      const completed = await transaction.user.findUnique({
        where: { id: input.requestId },
        select: accountSelection,
      });
      if (completed) {
        if (
          completed.role !== input.role ||
          completed.schoolCode !== input.schoolCode
        ) {
          throw new ProvisioningError(409);
        }
        return { kind: "completed", account: completed } as const;
      }

      const pending = await transaction.accountProvisioning.findUnique({
        where: { id: input.requestId },
      });
      if (pending) {
        if (
          pending.schoolCode !== input.schoolCode ||
          pending.role !== input.role
        )
          throw new ProvisioningError(409);
        return { kind: "pending", reservation: pending } as const;
      }

      for (let codeAttempt = 0; codeAttempt < 32; codeAttempt++) {
        const personalCode = nextCode();
        const where = {
          schoolCode_personalCode: {
            schoolCode: input.schoolCode,
            personalCode,
          },
        };
        const existing = await transaction.user.findUnique({
          where,
          select: { id: true },
        });
        const existingReservation =
          await transaction.accountProvisioning.findUnique({ where });
        if (existing || existingReservation) continue;

        const reservation = await transaction.accountProvisioning.create({
          data: {
            id: input.requestId,
            schoolCode: input.schoolCode,
            personalCode,
            role: input.role,
          },
        });
        return { kind: "pending", reservation } as const;
      }
      throw new ProvisioningError(503);
    });

    if (reserved.kind === "completed") return reserved.account;

    const account = await ensureAccount({
      requestId: reserved.reservation.id,
      schoolCode: reserved.reservation.schoolCode,
      personalCode: reserved.reservation.personalCode,
    });

    if (account.kind === "collision") {
      await database.accountProvisioning.deleteMany({
        where: {
          id: input.requestId,
          personalCode: reserved.reservation.personalCode,
        },
      });
      continue;
    }

    return database.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT "school_code" FROM "schools"
        WHERE "school_code" = ${input.schoolCode} FOR UPDATE
      `;
      const completed = await transaction.user.findUnique({
        where: { id: input.requestId },
        select: accountSelection,
      });
      if (completed) {
        if (
          completed.role !== input.role ||
          completed.schoolCode !== input.schoolCode
        ) {
          throw new ProvisioningError(409);
        }
        return completed;
      }

      const reservation = await transaction.accountProvisioning.findUnique({
        where: { id: input.requestId },
      });
      if (
        !reservation ||
        reservation.schoolCode !== input.schoolCode ||
        reservation.role !== input.role ||
        reservation.personalCode !== reserved.reservation.personalCode
      ) {
        throw new ProvisioningError(409);
      }

      const createdAccount = await transaction.user.create({
        data: {
          id: input.requestId,
          keycloakUserId: account.subject,
          schoolCode: input.schoolCode,
          personalCode: reserved.reservation.personalCode,
          role: input.role,
        },
        select: accountSelection,
      });
      await transaction.accountProvisioning.delete({
        where: { id: input.requestId },
      });
      return createdAccount;
    });
  }

  throw new ProvisioningError(503);
};
