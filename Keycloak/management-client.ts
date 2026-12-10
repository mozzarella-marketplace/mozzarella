import { existsSync } from "node:fs";
import { chmod, readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import {
  KEYCLOAK_MANAGEMENT_CLIENT_ID,
  KEYCLOAK_PROVISIONING_ATTRIBUTE,
} from "../consts/keycloak";

const ownerMarker = "Mozzarella account provisioning";

export const configureManagementClient = async (
  adminRequest: (path: string, options?: RequestInit) => Promise<Response>,
) => {
  const readJson = async (response: Response): Promise<unknown> => {
    if (!response.ok) {
      throw new Error("Keycloak management client setup request failed");
    }
    return response.json();
  };
  const clientSchema = z.object({
    id: z.string().min(1),
    clientId: z.string(),
    description: z.string().optional(),
    enabled: z.boolean(),
    serviceAccountsEnabled: z.boolean().optional(),
    publicClient: z.boolean().optional(),
    standardFlowEnabled: z.boolean().optional(),
    directAccessGrantsEnabled: z.boolean().optional(),
    fullScopeAllowed: z.boolean().optional(),
  });
  const clientQuery = `/clients?clientId=${KEYCLOAK_MANAGEMENT_CLIENT_ID}`;
  let clients = z
    .array(clientSchema)
    .parse(await readJson(await adminRequest(clientQuery)));
  if (clients.length === 0) {
    const response = await adminRequest("/clients", {
      method: "POST",
      body: JSON.stringify({
        clientId: KEYCLOAK_MANAGEMENT_CLIENT_ID,
        description: ownerMarker,
        protocol: "openid-connect",
        enabled: true,
        publicClient: false,
        serviceAccountsEnabled: true,
        standardFlowEnabled: false,
        directAccessGrantsEnabled: false,
        implicitFlowEnabled: false,
        fullScopeAllowed: false,
      }),
    });
    if (response.status !== 201) {
      throw new Error("Keycloak management client creation failed");
    }
    clients = z
      .array(clientSchema)
      .parse(await readJson(await adminRequest(clientQuery)));
  }
  if (
    clients.length !== 1 ||
    clients[0].clientId !== KEYCLOAK_MANAGEMENT_CLIENT_ID ||
    clients[0].description !== ownerMarker ||
    !clients[0].enabled ||
    !clients[0].serviceAccountsEnabled ||
    clients[0].publicClient ||
    clients[0].standardFlowEnabled ||
    clients[0].directAccessGrantsEnabled ||
    clients[0].fullScopeAllowed
  ) {
    throw new Error(
      "Existing Keycloak management client is incompatible; it was not overwritten",
    );
  }

  const managementClients = z
    .array(z.object({ id: z.string().min(1) }))
    .parse(
      await readJson(await adminRequest("/clients?clientId=realm-management")),
    );
  if (managementClients.length !== 1) {
    throw new Error("Keycloak realm-management client is missing");
  }
  const clientId = encodeURIComponent(clients[0].id);
  const adminApiScope = z
    .array(z.object({ id: z.string().min(1), name: z.string() }))
    .parse(await readJson(await adminRequest("/client-scopes")))
    .find((scope) => scope.name === "kc-admin-api");
  if (!adminApiScope) {
    throw new Error("Keycloak kc-admin-api client scope is missing");
  }
  const scopeResponse = await adminRequest(
    `/clients/${clientId}/default-client-scopes/${encodeURIComponent(adminApiScope.id)}`,
    { method: "PUT" },
  );
  if (!scopeResponse.ok) {
    throw new Error("Keycloak Admin API client scope assignment failed");
  }
  const realmManagementId = encodeURIComponent(managementClients[0].id);
  const serviceAccount = z
    .object({ id: z.string().min(1) })
    .parse(
      await readJson(
        await adminRequest(`/clients/${clientId}/service-account-user`),
      ),
    );
  const roleSchema = z
    .object({ id: z.string().min(1), name: z.string() })
    .passthrough();
  const roles = [];
  for (const name of ["manage-users", "view-users", "query-users"]) {
    roles.push(
      roleSchema.parse(
        await readJson(
          await adminRequest(`/clients/${realmManagementId}/roles/${name}`),
        ),
      ),
    );
  }
  for (const path of [
    `/users/${encodeURIComponent(serviceAccount.id)}/role-mappings/clients/${realmManagementId}`,
    `/clients/${clientId}/scope-mappings/clients/${realmManagementId}`,
  ]) {
    const response = await adminRequest(path, {
      method: "POST",
      body: JSON.stringify(roles),
    });
    if (!response.ok)
      throw new Error("Keycloak provisioning role assignment failed");
  }

  const profile = z
    .object({
      attributes: z.array(z.object({ name: z.string() }).passthrough()),
    })
    .passthrough()
    .parse(await readJson(await adminRequest("/users/profile")));
  const existingAttribute = profile.attributes.find(
    (attribute) => attribute.name === KEYCLOAK_PROVISIONING_ATTRIBUTE,
  );
  const permissions = z.object({
    view: z.tuple([z.literal("admin")]),
    edit: z.tuple([z.literal("admin")]),
  });
  if (
    existingAttribute &&
    !permissions.safeParse(existingAttribute.permissions).success
  ) {
    throw new Error(
      "The existing provisioning attribute has incompatible permissions",
    );
  }
  if (!existingAttribute) {
    profile.attributes.push({
      name: KEYCLOAK_PROVISIONING_ATTRIBUTE,
      multivalued: false,
      permissions: { view: ["admin"], edit: ["admin"] },
    });
    const response = await adminRequest("/users/profile", {
      method: "PUT",
      body: JSON.stringify(profile),
    });
    if (!response.ok)
      throw new Error("Keycloak provisioning attribute configuration failed");
  }

  return z
    .object({ value: z.string().min(1) })
    .parse(
      await readJson(await adminRequest(`/clients/${clientId}/client-secret`)),
    ).value;
};

export const saveAppConfiguration = async (values: Record<string, string>) => {
  const path = ".env.local";
  let content = existsSync(path) ? await readFile(path, "utf8") : "";
  for (const [name, value] of Object.entries(values)) {
    const assignment = `${name}=${JSON.stringify(value)}`;
    const pattern = new RegExp(`^(?:export\\s+)?${name}\\s*=.*$`, "gm");
    content = pattern.test(content)
      ? content.replace(pattern, () => assignment)
      : `${content}${content.endsWith("\n") || !content ? "" : "\n"}${assignment}\n`;
  }
  await writeFile(path, content, { mode: 0o600 });
  await chmod(path, 0o600);
};
