import { existsSync } from "node:fs";
import { z } from "zod";
import { UserRole } from "../lib/generated/prisma/enums";
import { Prisma } from "../lib/generated/prisma/client";
import {
  logoutKeycloakSession,
  requestKeycloakSubject,
  requestKeycloakToken,
} from "../lib/auth/keycloak";
import { PLATFORM_ADMIN_SCHOOL_CODE } from "../consts/schools";
import { logger } from "../lib/logging/logger";
import {
  configureManagementClient,
  saveAppConfiguration,
} from "./management-client";
import { KEYCLOAK_MANAGEMENT_CLIENT_ID } from "../consts/keycloak";

class SetupError extends Error {}

const prompt = (label: string, hidden = false) => {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new SetupError("Admin setup requires an interactive terminal");
  }

  const wasRaw = process.stdin.isRaw;
  process.stdin.setRawMode(true);
  process.stdin.setEncoding("utf8");
  process.stdout.write(label);

  return new Promise<string>((resolve, reject) => {
    let value = "";

    const finish = (error?: Error) => {
      process.stdin.off("data", onData);
      process.stdin.setRawMode(wasRaw ?? false);
      process.stdin.pause();
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\u0003" || character === "\u0004") {
          finish(new SetupError("Admin setup cancelled"));
          return;
        }

        if (character === "\r" || character === "\n") {
          finish();
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          if (!hidden) process.stdout.write("\b \b");
          continue;
        }

        value += character;
        if (!hidden) process.stdout.write(character);
      }
    };

    process.stdin.on("data", onData);
    process.stdin.resume();
  });
};

const request = async (url: string, options?: RequestInit) => {
  try {
    return await fetch(url, {
      ...options,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new SetupError("Keycloak request failed; check connectivity");
  }
};

const readJson = async (response: Response): Promise<unknown> => {
  if (!response.ok) {
    throw new SetupError(`Keycloak returned HTTP ${response.status}`);
  }

  try {
    return await response.json();
  } catch {
    throw new SetupError("Keycloak returned invalid JSON");
  }
};

const getPersonalCode = async () => {
  const personalCode = (
    await prompt("Admin personal code (4 hex characters): ", true)
  )
    .trim()
    .toUpperCase();

  if (!/^[0-9A-F]{4}$/.test(personalCode)) {
    throw new SetupError(
      "The personal code must contain four hexadecimal characters",
    );
  }

  const confirmation = (await prompt("Confirm personal code: ", true))
    .trim()
    .toUpperCase();

  if (confirmation !== personalCode) {
    throw new SetupError("The personal-code entries do not match");
  }

  return personalCode;
};

const createAdmin = async () => {
  for (const path of [".env.local", ".env"]) {
    if (existsSync(path)) {
      process.loadEnvFile(path);
    }
  }

  const { env } = await import("../lib/config/env");

  if (
    !env.KEYCLOAK_ISSUER ||
    !env.KEYCLOAK_CLIENT_ID ||
    !env.KEYCLOAK_CLIENT_SECRET
  ) {
    throw new SetupError(
      "Configure the Keycloak issuer and confidential client first",
    );
  }

  const personalCode = await getPersonalCode();
  const adminUsername = await prompt("Keycloak administrator username: ");
  const adminPassword = await prompt("Keycloak administrator password: ", true);

  if (!adminUsername.trim() || !adminPassword) {
    throw new SetupError("Keycloak administrator credentials are required");
  }

  const issuer = new URL(env.KEYCLOAK_ISSUER);
  const masterTokenUrl = new URL(
    "/realms/master/protocol/openid-connect/token",
    issuer.origin,
  );
  const adminApiUrl = new URL("/admin/realms/mozzarella/users", issuer.origin);
  const adminToken = z.object({ access_token: z.string().min(1) }).parse(
    await readJson(
      await request(masterTokenUrl.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: "admin-cli",
          grant_type: "password",
          username: adminUsername.trim(),
          password: adminPassword,
        }),
      }),
    ),
  ).access_token;

  const adminRequest = (url: string, options?: RequestInit) =>
    request(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    });

  const username = `${PLATFORM_ADMIN_SCHOOL_CODE}-${personalCode}`;
  const search = new URLSearchParams({ username, exact: "true" });
  const userSchema = z.object({
    id: z.string().min(1),
    username: z.string(),
    enabled: z.boolean(),
  });
  let users = z
    .array(userSchema)
    .parse(await readJson(await adminRequest(`${adminApiUrl}?${search}`)));
  let created = false;

  if (users.length === 0) {
    const response = await adminRequest(adminApiUrl.toString(), {
      method: "POST",
      body: JSON.stringify({
        username,
        enabled: true,
        credentials: [{ type: "password", value: username, temporary: false }],
      }),
    });

    if (response.status !== 201) {
      throw new SetupError(
        `Admin account creation failed with HTTP ${response.status}`,
      );
    }

    created = true;
    users = z
      .array(userSchema)
      .parse(await readJson(await adminRequest(`${adminApiUrl}?${search}`)));
  }

  if (
    users.length !== 1 ||
    users[0].username.toUpperCase() !== username ||
    !users[0].enabled
  ) {
    throw new SetupError(
      "The reserved admin username conflicts with an existing account",
    );
  }

  const keycloakUserId = users[0].id;

  if (!created) {
    const credentials = await requestKeycloakToken({
      issuer: env.KEYCLOAK_ISSUER,
      clientId: env.KEYCLOAK_CLIENT_ID,
      clientSecret: env.KEYCLOAK_CLIENT_SECRET,
      username,
    });

    if (credentials.kind !== "authenticated") {
      throw new SetupError(
        "The existing Keycloak account was not changed; its credentials could not be verified",
      );
    }

    let subject: Awaited<ReturnType<typeof requestKeycloakSubject>> | undefined;
    let subjectRequestFailed = false;
    try {
      subject = await requestKeycloakSubject({
        issuer: env.KEYCLOAK_ISSUER,
        accessToken: credentials.tokens.accessToken,
      });
    } catch {
      subjectRequestFailed = true;
    }

    const logout = await logoutKeycloakSession({
      issuer: env.KEYCLOAK_ISSUER,
      clientId: env.KEYCLOAK_CLIENT_ID,
      clientSecret: env.KEYCLOAK_CLIENT_SECRET,
      refreshToken: credentials.tokens.refreshToken,
    });

    if (logout === "unavailable") {
      throw new SetupError("Could not revoke the verification session");
    }

    if (
      subjectRequestFailed ||
      !subject ||
      subject.kind !== "authenticated" ||
      subject.subject !== keycloakUserId
    ) {
      throw new SetupError(
        "The existing Keycloak account could not be verified",
      );
    }
  }

  const { prisma } = await import("../prisma/prisma");

  try {
    await prisma.$transaction(
      async (transaction) => {
        const existingAdmin = await transaction.user.findFirst({
          where: { role: UserRole.admin },
          select: { keycloakUserId: true, personalCode: true },
        });

        if (existingAdmin) {
          if (
            existingAdmin.keycloakUserId === keycloakUserId &&
            existingAdmin.personalCode === personalCode
          ) {
            return;
          }

          throw new SetupError(
            "A different platform admin account is already mapped",
          );
        }

        const existingUser = await transaction.user.findUnique({
          where: { keycloakUserId },
          select: { id: true },
        });

        if (existingUser) {
          throw new SetupError(
            "The Keycloak account is already mapped to another role",
          );
        }

        await transaction.user.create({
          data: {
            keycloakUserId,
            schoolCode: PLATFORM_ADMIN_SCHOOL_CODE,
            personalCode,
            role: UserRole.admin,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } finally {
    await prisma.$disconnect();
  }

  logger.info(
    created
      ? "Platform admin account provisioned"
      : "Platform admin account mapping verified or resumed",
  );

  const realmAdminUrl = adminApiUrl.toString().replace(/\/users$/, "");
  const managementSecret = await configureManagementClient((path, options) =>
    adminRequest(`${realmAdminUrl}${path}`, options),
  );
  await saveAppConfiguration({
    KEYCLOAK_MANAGEMENT_CLIENT_ID,
    KEYCLOAK_MANAGEMENT_CLIENT_SECRET: managementSecret,
  });
  logger.info(
    "Account provisioning configured; restart the app to load its server-only configuration",
  );
};

createAdmin().catch((error: unknown) => {
  logger.error(
    error instanceof SetupError
      ? error.message
      : "Platform admin setup failed; no credentials or login codes were logged",
  );
  process.exitCode = 1;
});
