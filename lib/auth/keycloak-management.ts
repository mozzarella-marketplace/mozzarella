import "server-only";
import { z } from "zod";
import { KEYCLOAK_PROVISIONING_ATTRIBUTE } from "@/consts/keycloak";
import { ProvisioningError } from "@/lib/schools/provisioning";

const managedUserSchema = z.object({
  id: z.string().min(1),
  username: z.string(),
  enabled: z.boolean(),
  requiredActions: z.array(z.string()).optional(),
  attributes: z.record(z.string(), z.array(z.string())).optional(),
});

const getManagementRequest = async (
  configuration: { issuer: string; clientId: string; clientSecret: string },
  fetchRequest: typeof fetch,
) => {
  const issuer = configuration.issuer.endsWith("/")
    ? configuration.issuer
    : `${configuration.issuer}/`;
  const realmUrl = new URL(issuer);
  realmUrl.pathname = realmUrl.pathname.replace("/realms/", "/admin/realms/");
  const request = async (url: URL, options?: RequestInit) =>
    fetchRequest(url, {
      ...options,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

  const tokenResponse = await request(
    new URL("protocol/openid-connect/token", issuer),
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: configuration.clientId,
        client_secret: configuration.clientSecret,
      }),
    },
  );
  if (!tokenResponse.ok) throw new ProvisioningError(503);
  const token = z
    .object({ access_token: z.string().min(1) })
    .parse(await tokenResponse.json());
  const adminRequest = (url: URL, options?: RequestInit) =>
    request(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token.access_token}`,
        "Content-Type": "application/json",
      },
    });
  return { realmUrl, adminRequest };
};

export const deleteKeycloakAccount = async (
  configuration: { issuer: string; clientId: string; clientSecret: string },
  subject: string,
  fetchRequest: typeof fetch = fetch,
) => {
  const { realmUrl, adminRequest } = await getManagementRequest(
    configuration,
    fetchRequest,
  );
  const response = await adminRequest(
    new URL(`users/${encodeURIComponent(subject)}`, realmUrl),
    { method: "DELETE" },
  );
  // A retry after Keycloak deletion must still be able to finish database cleanup.
  if (!response.ok && response.status !== 404) throw new ProvisioningError(503);
};

export const ensureKeycloakAccount = async (
  configuration: { issuer: string; clientId: string; clientSecret: string },
  identity: { requestId: string; schoolCode: string; personalCode: string },
  fetchRequest: typeof fetch = fetch,
) => {
  const { realmUrl, adminRequest } = await getManagementRequest(
    configuration,
    fetchRequest,
  );
  const username = `${identity.schoolCode}-${identity.personalCode}`;
  const usersUrl = new URL("users", realmUrl);
  const searchUrl = new URL(usersUrl);
  searchUrl.search = new URLSearchParams({
    username,
    exact: "true",
  }).toString();
  const findAccount = async () => {
    const response = await adminRequest(searchUrl);
    if (!response.ok) throw new ProvisioningError(503);
    const users = z.array(managedUserSchema).parse(await response.json());
    if (users.length > 1) throw new ProvisioningError(409);
    return users[0];
  };

  let user = await findAccount();
  if (!user) {
    const response = await adminRequest(usersUrl, {
      method: "POST",
      body: JSON.stringify({
        username,
        enabled: true,
        requiredActions: [],
        attributes: { [KEYCLOAK_PROVISIONING_ATTRIBUTE]: [identity.requestId] },
        credentials: [{ type: "password", value: username, temporary: false }],
      }),
    });
    if (response.status !== 201 && response.status !== 409) {
      throw new ProvisioningError(503);
    }
    user = await findAccount();
    if (!user) throw new ProvisioningError(503);
  }

  if (
    user.username.toUpperCase() !== username ||
    user.attributes?.[KEYCLOAK_PROVISIONING_ATTRIBUTE]?.[0] !==
      identity.requestId
  ) {
    return { kind: "collision" } as const;
  }
  if (!user.enabled || user.requiredActions?.length) {
    throw new ProvisioningError(409);
  }

  return { kind: "ready", subject: user.id } as const;
};
