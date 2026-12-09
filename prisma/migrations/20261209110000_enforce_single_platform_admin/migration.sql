CREATE UNIQUE INDEX "users_single_platform_admin_idx"
  ON "users" ("role")
  WHERE "role" = 'admin';
