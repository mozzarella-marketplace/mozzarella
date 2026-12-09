# Schools and account creation

## Goal

Create schools and accounts through the app instead of manually creating records
in both Keycloak and the database.

- The platform has one admin, who can manage all schools.
- Each school can have multiple teachers and students.
- Teachers manage students in their own school.
- Students and teachers sign in with a school code and a personal code.
- Classes can be added later as groups within a school; they do not determine
  login codes.
- [x] Reserve school code `AD00` for platform admin sign-in; schools cannot use
      this code.
- [x] Existing classes are treated as schools during migration.

## Implementation checklist

### 1. Schools and roles

- [x] Add schools and student, teacher, and admin roles to the database.
- [x] Associate students and teachers with a school; allow the admin to operate
      across schools without belonging to one.
- [x] Use school-code and personal-code terminology throughout the data model,
      login form, and related application code.
- [x] Migrate existing users to the appropriate schools as students without
      losing their accounts, progress, balances, or sessions.
- [x] Preserve existing login codes and Keycloak usernames during migration.
- [x] Resolve any existing school-code conflict with reserved admin code
      `AD00` before deployment; the migration fails safely instead of changing
      codes or credentials.

### 2. Admin access

- [ ] Create the first admin account using the admin's chosen login codes.
- [x] Add a one-time CLI bootstrap that creates the initial admin identity in
      Keycloak and maps it in the application database without saving codes or
      Keycloak administrator credentials.
- [x] Check roles and school membership on the server for every existing
      student-protected page and API operation.
- [x] Restrict platform-wide school and teacher management to the admin.

### 3. Create schools and teachers

- [x] Add an admin page to create a school with a randomly generated, unique
      school code.
- [x] Let the admin create the first teacher and add more teachers to a school,
      with randomly generated personal codes.
- [x] Create each teacher account in Keycloak and the application database as one
      workflow, without requiring manual database or realm edits.
- [x] Show the generated codes to the admin for secure distribution.

### 4. Create students

- [x] Add a teacher page to create multiple students in the teacher's school.
- [x] Generate a unique random personal code for each student in that school.
- [x] Create the Keycloak accounts and database mappings, and display the codes
      for secure distribution.
- [x] Prevent teachers from creating or managing students in another school.

### 5. Reliability and verification

- [x] Report school and teacher partial failures clearly and allow safe retries
      without overwriting existing accounts or creating duplicate users.
- [x] Keep Keycloak management credentials server-only and avoid logging codes.
- [ ] Test existing-user migration and login, role checks, school isolation,
      account creation, and retry behavior.
- [x] Update setup documentation and development example accounts for the new
      school and role model.

## Later

- [ ] Add class groups inside schools when needed; keep login independent of
      these groups.
