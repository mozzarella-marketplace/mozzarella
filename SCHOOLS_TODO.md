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
- [ ] Choose how the platform admin signs in without belonging to a school. A
      reserved school code is one option, not a confirmed requirement.
- current classes should be treated as schools for the migration purpuses.

## Implementation checklist

### 1. Schools and roles

- [ ] Add schools and student, teacher, and admin roles to the database.
- [ ] Associate students and teachers with a school; allow the admin to operate
      across schools without belonging to one.
- [ ] Replace class-code and student-code terminology with school code and
      personal code in the data model, login form, and related application code.
- [ ] Migrate existing users to the appropriate schools as students without
      losing their accounts, progress, balances, or sessions.
- [ ] Preserve existing login codes where possible; explicitly resolve conflicts
      and coordinate any necessary Keycloak credential changes.

### 2. Admin access

- [ ] Create the first admin account using the admin's chosen login codes.
- [ ] Check roles and school membership on the server for every protected
      operation.
- [ ] Restrict platform-wide school and teacher management to the admin.

### 3. Create schools and teachers

- [ ] Add an admin page to create a school with a randomly generated, unique
      school code.
- [ ] Let the admin create the first teacher and add more teachers to a school,
      with randomly generated personal codes.
- [ ] Create each account in Keycloak and the application database as one
      workflow, without requiring manual database or realm edits.
- [ ] Show the generated codes to the admin for secure distribution.

### 4. Create students

- [ ] Add a teacher page to create multiple students in the teacher's school.
- [ ] Generate a unique random personal code for each student in that school.
- [ ] Create the Keycloak accounts and database mappings, and display the codes
      for secure distribution.
- [ ] Prevent teachers from creating or managing students in another school.

### 5. Reliability and verification

- [ ] Report partial failures clearly and allow safe retries without overwriting
      existing accounts or creating duplicate users.
- [ ] Keep Keycloak management credentials server-only and avoid logging codes.
- [ ] Test existing-user migration and login, role checks, school isolation,
      account creation, and retry behavior.
- [ ] Update setup documentation and development example accounts for the new
      school and role model.

## Later

- [ ] Add class groups inside schools when needed; keep login independent of
      these groups.
