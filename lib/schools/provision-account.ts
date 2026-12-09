import "server-only";
import { env } from "@/lib/config/env";
import { ensureKeycloakAccount } from "@/lib/auth/keycloak-management";
import { prisma } from "@/prisma/prisma";
import { createSchoolAccount, ProvisioningError } from "./provisioning";

export const provisionSchoolAccount = (input: {
  requestId: string;
  schoolCode: string;
  role: "teacher" | "student";
}) => {
  if (
    !env.KEYCLOAK_ISSUER ||
    !env.KEYCLOAK_MANAGEMENT_CLIENT_ID ||
    !env.KEYCLOAK_MANAGEMENT_CLIENT_SECRET
  ) {
    throw new ProvisioningError(503);
  }

  const configuration = {
    issuer: env.KEYCLOAK_ISSUER,
    clientId: env.KEYCLOAK_MANAGEMENT_CLIENT_ID,
    clientSecret: env.KEYCLOAK_MANAGEMENT_CLIENT_SECRET,
  };
  return createSchoolAccount(prisma, input, (identity) =>
    ensureKeycloakAccount(configuration, identity),
  );
};
