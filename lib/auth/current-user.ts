import "server-only";
import { redirect } from "next/navigation";
import { getSessionUrl } from "@/lib/auth/return-to";
import {
  refreshKeycloakToken,
  requestKeycloakSubject,
} from "@/lib/auth/keycloak";
import {
  clearKeycloakTokens,
  getKeycloakTokens,
  setKeycloakTokens,
} from "@/lib/auth/session";
import { env } from "@/lib/config/env";
import { prisma } from "@/prisma/prisma";
import { logger } from "@/lib/logging/logger";
import { getStudentAvatarConfiguration } from "@/lib/avatar/student-configuration";
import { appearanceSchema, type Appearance } from "@/lib/appearance/appearance";
import type { AvatarConfiguration } from "@/types/avatar";
import type { UserRole } from "@/lib/generated/prisma/enums";
import {
  getLoginDestination,
  isPlatformAdmin,
  isSchoolStudent,
  isSchoolTeacher,
} from "@/lib/auth/user-roles";

export type CurrentUser = {
  id: string;
  schoolCode: string | null;
  personalCode: string;
  role: UserRole;
  coins: number;
  ownedShopItems: string[];
  appearance: Appearance;
  avatarConfiguration: AvatarConfiguration;
};

const findUserByAccessToken = async (
  accessToken: string | undefined,
): Promise<{ user: CurrentUser | null; invalidToken: boolean }> => {
  if (!accessToken) {
    return { user: null, invalidToken: true };
  }

  if (!env.KEYCLOAK_ISSUER) {
    logger.error("Keycloak session verification is not configured");
    throw new AuthError(503, "Authentication service unavailable");
  }

  let subject: Awaited<ReturnType<typeof requestKeycloakSubject>>;

  try {
    subject = await requestKeycloakSubject({
      issuer: env.KEYCLOAK_ISSUER,
      accessToken,
    });
  } catch {
    logger.error("Keycloak session userinfo request failed");
    throw new AuthError(503, "Authentication service unavailable");
  }

  if (subject.kind === "invalid_token") {
    return { user: null, invalidToken: true };
  }

  if (subject.kind === "unavailable") {
    logger.error("Keycloak returned invalid session userinfo");
    throw new AuthError(503, "Authentication service unavailable");
  }

  let user:
    | (Omit<CurrentUser, "avatarConfiguration" | "appearance"> & {
        avatarConfiguration: unknown;
        appearance: string;
      })
    | null;

  try {
    user = await prisma.user.findUnique({
      where: { keycloakUserId: subject.subject },
      select: {
        id: true,
        schoolCode: true,
        personalCode: true,
        role: true,
        coins: true,
        ownedShopItems: true,
        appearance: true,
        avatarConfiguration: true,
      },
    });
  } catch {
    logger.error("Application session user lookup failed");
    throw new AuthError(503, "Authentication service unavailable");
  }

  if (!user) return { user: null, invalidToken: false };

  if (
    !isPlatformAdmin(user) &&
    !isSchoolStudent(user) &&
    !isSchoolTeacher(user)
  ) {
    return { user: null, invalidToken: false };
  }

  const parsedAppearance = appearanceSchema.safeParse(user.appearance);
  if (!parsedAppearance.success) {
    logger.error("Application session user appearance is invalid");
    throw new AuthError(503, "Authentication service unavailable");
  }

  return {
    user: {
      ...user,
      appearance: parsedAppearance.data,
      avatarConfiguration: getStudentAvatarConfiguration(
        user.avatarConfiguration,
      ),
    },
    invalidToken: false,
  };
};

export const getCurrentUser = async (): Promise<CurrentUser | null> => {
  const { accessToken } = await getKeycloakTokens();
  const result = await findUserByAccessToken(accessToken);
  return result.user;
};

export const getPageUser = async (
  returnTo = "/",
): Promise<CurrentUser | null> => {
  const user = await getCurrentUser();

  if (user) return user;

  const { refreshToken } = await getKeycloakTokens();

  if (refreshToken) {
    redirect(getSessionUrl(returnTo));
  }

  return null;
};

export const getStudentPageUser = async (
  returnTo = "/",
): Promise<CurrentUser | null> => {
  const user = await getPageUser(returnTo);

  if (user && !isSchoolStudent(user)) {
    redirect(getLoginDestination(user.role, "/"));
  }

  return user;
};

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403 | 503,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export const requireAuth = async () => {
  const tokens = await getKeycloakTokens();
  const current = await findUserByAccessToken(tokens.accessToken);

  if (current.user) {
    return current.user;
  }

  if (!current.invalidToken || !tokens.refreshToken) {
    throw new AuthError(401, "Authentication required");
  }

  if (
    !env.KEYCLOAK_ISSUER ||
    !env.KEYCLOAK_CLIENT_ID ||
    !env.KEYCLOAK_CLIENT_SECRET
  ) {
    logger.error("Keycloak session refresh is not configured");
    throw new AuthError(503, "Authentication service unavailable");
  }

  let refreshed: Awaited<ReturnType<typeof refreshKeycloakToken>>;

  try {
    refreshed = await refreshKeycloakToken({
      issuer: env.KEYCLOAK_ISSUER,
      clientId: env.KEYCLOAK_CLIENT_ID,
      clientSecret: env.KEYCLOAK_CLIENT_SECRET,
      refreshToken: tokens.refreshToken,
    });
  } catch {
    logger.error("Keycloak session refresh request failed");
    throw new AuthError(503, "Authentication service unavailable");
  }

  if (refreshed.kind === "invalid_session") {
    await clearKeycloakTokens();
    throw new AuthError(401, "Authentication required");
  }

  if (
    refreshed.kind === "unavailable" ||
    refreshed.kind === "invalid_credentials"
  ) {
    logger.error("Keycloak returned an invalid session refresh response");
    throw new AuthError(503, "Authentication service unavailable");
  }

  try {
    await setKeycloakTokens(refreshed.tokens);
  } catch {
    logger.error("Keycloak refreshed token cookie setup failed");
    await clearKeycloakTokens();
    throw new AuthError(503, "Authentication service unavailable");
  }

  const renewedUser = await findUserByAccessToken(refreshed.tokens.accessToken);

  if (!renewedUser.user) {
    await clearKeycloakTokens();
    throw new AuthError(401, "Authentication required");
  }

  return renewedUser.user;
};

export const requireStudentAuth = async () => {
  const user = await requireAuth();

  if (!isSchoolStudent(user)) {
    throw new AuthError(403, "Student access required");
  }

  return user;
};

export const requireAdminAuth = async () => {
  const user = await requireAuth();
  if (!isPlatformAdmin(user)) throw new AuthError(403, "Admin access required");
  return user;
};

export const requireTeacherAuth = async () => {
  const user = await requireAuth();
  if (!isSchoolTeacher(user) || !user.schoolCode) {
    throw new AuthError(403, "Teacher access required");
  }
  return { ...user, schoolCode: user.schoolCode };
};
