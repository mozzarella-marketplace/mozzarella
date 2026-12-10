import assert from "node:assert/strict";
import test from "node:test";
import {
  deleteKeycloakAccount,
  ensureKeycloakAccount,
} from "./keycloak-management";
import { KEYCLOAK_PROVISIONING_ATTRIBUTE } from "@/consts/keycloak";
import { configureManagementClient } from "../../Keycloak/management-client";

const configuration = {
  issuer: "https://keycloak.test/realms/mozzarella",
  clientId: "management",
  clientSecret: "test-only",
};
const identity = {
  requestId: "389ef648-9677-4c50-9bb6-e960e33fcd91",
  schoolCode: "B001",
  personalCode: "1001",
};
const user = {
  id: "teacher-subject",
  username: "b001-1001",
  enabled: true,
  attributes: { [KEYCLOAK_PROVISIONING_ATTRIBUTE]: [identity.requestId] },
};

test("deletes only the mapped subject, permits retries and reports identity failures", async () => {
  for (const status of [204, 404, 403, 503]) {
    const mockFetch: typeof fetch = async (url, options) => {
      if (String(url).endsWith("/token"))
        return Response.json({ access_token: "test-token" });
      assert.equal(
        String(url),
        "https://keycloak.test/admin/realms/mozzarella/users/teacher-subject",
      );
      assert.equal(options?.method, "DELETE");
      assert.equal(options?.cache, "no-store");
      return new Response(null, { status });
    };
    if (status === 204 || status === 404)
      await deleteKeycloakAccount(configuration, user.id, mockFetch);
    else
      await assert.rejects(
        deleteKeycloakAccount(configuration, user.id, mockFetch),
        { status: 503 },
      );
  }
});

test("creates a marked teacher and resumes the same identity without resetting credentials", async () => {
  let exists = false;
  let creations = 0;
  const mockFetch: typeof fetch = async (url, options) => {
    if (String(url).endsWith("/token")) {
      assert.equal(
        new URLSearchParams(String(options?.body)).get("grant_type"),
        "client_credentials",
      );
      return Response.json({ access_token: "test-token" });
    }
    if (options?.method === "POST") {
      creations++;
      const body = JSON.parse(String(options.body));
      assert.equal(body.credentials[0].value, "B001-1001");
      assert.deepEqual(body.attributes, user.attributes);
      exists = true;
      return new Response(null, { status: 201 });
    }
    return Response.json(exists ? [user] : []);
  };
  assert.deepEqual(
    await ensureKeycloakAccount(configuration, identity, mockFetch),
    { kind: "ready", subject: user.id },
  );
  assert.deepEqual(
    await ensureKeycloakAccount(configuration, identity, mockFetch),
    { kind: "ready", subject: user.id },
  );
  assert.equal(creations, 1);
});

test("does not adopt an unrelated username or overwrite a disabled managed account", async () => {
  const mockFetch: typeof fetch = async (url) =>
    String(url).endsWith("/token")
      ? Response.json({ access_token: "test-token" })
      : Response.json([{ ...user, attributes: {} }]);
  assert.deepEqual(
    await ensureKeycloakAccount(configuration, identity, mockFetch),
    { kind: "collision" },
  );

  const disabledFetch: typeof fetch = async (url) =>
    String(url).endsWith("/token")
      ? Response.json({ access_token: "test-token" })
      : Response.json([{ ...user, enabled: false }]);
  await assert.rejects(
    ensureKeycloakAccount(configuration, identity, disabledFetch),
    { status: 409 },
  );
});

test("a lost creation response can be recovered by searching the same marked identity", async () => {
  let exists = false;
  const mockFetch: typeof fetch = async (url, options) => {
    if (String(url).endsWith("/token"))
      return Response.json({ access_token: "test-token" });
    if (options?.method === "POST") {
      exists = true;
      throw new Error("connection closed");
    }
    return Response.json(exists ? [user] : []);
  };
  await assert.rejects(
    ensureKeycloakAccount(configuration, identity, mockFetch),
  );
  assert.deepEqual(
    await ensureKeycloakAccount(configuration, identity, mockFetch),
    { kind: "ready", subject: user.id },
  );
});

test("management setup assigns the required Admin API scope and rejects missing or failed assignments", async () => {
  for (const scenario of ["available", "missing", "rejected"]) {
    let scopeAssignments = 0;
    let secretReads = 0;
    const adminRequest = async (path: string, options?: RequestInit) => {
      if (path === "/clients?clientId=mozzarella-management")
        return Response.json([
          {
            id: "management-client",
            clientId: "mozzarella-management",
            description: "Mozzarella account provisioning",
            enabled: true,
            serviceAccountsEnabled: true,
            fullScopeAllowed: false,
          },
        ]);
      if (path === "/clients?clientId=realm-management")
        return Response.json([{ id: "realm-management" }]);
      if (path === "/client-scopes")
        return Response.json(
          scenario === "missing"
            ? []
            : [{ id: "admin-api-scope", name: "kc-admin-api" }],
        );
      if (
        path ===
        "/clients/management-client/default-client-scopes/admin-api-scope"
      ) {
        assert.equal(options?.method, "PUT");
        scopeAssignments++;
        return new Response(null, {
          status: scenario === "rejected" ? 403 : 204,
        });
      }
      if (path === "/clients/management-client/service-account-user")
        return Response.json({ id: "service-account" });
      if (path.startsWith("/clients/realm-management/roles/")) {
        const name = path.split("/").at(-1);
        return Response.json({ id: name, name });
      }
      if (
        path ===
          "/users/service-account/role-mappings/clients/realm-management" ||
        path ===
          "/clients/management-client/scope-mappings/clients/realm-management"
      )
        return new Response(null, { status: 204 });
      if (path === "/users/profile")
        return Response.json({
          attributes: [
            {
              name: KEYCLOAK_PROVISIONING_ATTRIBUTE,
              permissions: { view: ["admin"], edit: ["admin"] },
            },
          ],
        });
      if (path === "/clients/management-client/client-secret") {
        secretReads++;
        return Response.json({ value: "test-only" });
      }
      assert.fail(`Unexpected management setup request: ${path}`);
    };

    if (scenario === "available") {
      assert.equal(await configureManagementClient(adminRequest), "test-only");
      assert.equal(secretReads, 1);
    } else {
      await assert.rejects(
        configureManagementClient(adminRequest),
        scenario === "missing"
          ? /kc-admin-api client scope is missing/
          : /Admin API client scope assignment failed/,
      );
      assert.equal(secretReads, 0);
    }
    assert.equal(scopeAssignments, scenario === "missing" ? 0 : 1);
  }
});
