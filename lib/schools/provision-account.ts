import "server-only";
import { env } from "@/lib/config/env";
import {
  deleteKeycloakAccount,
  ensureKeycloakAccount,
} from "@/lib/auth/keycloak-management";
import { prisma } from "@/prisma/prisma";
import { createSchoolAccount, ProvisioningError } from "./provisioning";

const getManagementConfiguration = () => {
  if (
    !env.KEYCLOAK_ISSUER ||
    !env.KEYCLOAK_MANAGEMENT_CLIENT_ID ||
    !env.KEYCLOAK_MANAGEMENT_CLIENT_SECRET
  ) {
    throw new ProvisioningError(503);
  }

  return {
    issuer: env.KEYCLOAK_ISSUER,
    clientId: env.KEYCLOAK_MANAGEMENT_CLIENT_ID,
    clientSecret: env.KEYCLOAK_MANAGEMENT_CLIENT_SECRET,
  };
};

export const removeSchoolIdentity = (subject: string) =>
  deleteKeycloakAccount(getManagementConfiguration(), subject);

export const provisionSchoolAccount = (input: {
  requestId: string;
  schoolCode: string;
  role: "teacher" | "student";
}) => {
  const configuration = getManagementConfiguration();
  return createSchoolAccount(prisma, input, (identity) =>
    ensureKeycloakAccount(configuration, identity),
  );
};
