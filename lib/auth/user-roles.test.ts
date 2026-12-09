import assert from "node:assert/strict";
import test from "node:test";
import { UserRole } from "@/lib/generated/prisma/enums";
import {
  isPlatformAdmin,
  isSchoolStudent,
  isSchoolTeacher,
  getLoginDestination,
  matchesLoginIdentity,
} from "./user-roles";

test("platform admins use the reserved admin school code and have no school", () => {
  const admin = {
    role: UserRole.admin,
    schoolCode: null,
    personalCode: "1234",
  };

  assert.equal(isPlatformAdmin(admin), true);
  assert.equal(
    matchesLoginIdentity(admin, { schoolCode: "AD00", personalCode: "1234" }),
    true,
  );
  assert.equal(
    matchesLoginIdentity(admin, { schoolCode: "B001", personalCode: "1234" }),
    false,
  );
  assert.equal(
    matchesLoginIdentity(
      { ...admin, schoolCode: "B001" },
      { schoolCode: "AD00", personalCode: "1234" },
    ),
    false,
  );
});

test("school students and teachers sign in with their own school and personal codes", () => {
  const student = {
    role: UserRole.student,
    schoolCode: "B001",
    personalCode: "1234",
  };

  assert.equal(isSchoolStudent(student), true);
  assert.equal(
    matchesLoginIdentity(student, {
      schoolCode: "B001",
      personalCode: "1234",
    }),
    true,
  );
  assert.equal(
    matchesLoginIdentity(student, {
      schoolCode: "B002",
      personalCode: "1234",
    }),
    false,
  );
  assert.equal(
    matchesLoginIdentity(
      { ...student, role: UserRole.teacher },
      { schoolCode: "B001", personalCode: "1234" },
    ),
    true,
  );
  assert.equal(isSchoolStudent({ ...student, role: UserRole.teacher }), false);
  assert.equal(isSchoolTeacher({ ...student, role: UserRole.teacher }), true);
  assert.equal(
    matchesLoginIdentity(
      { ...student, role: UserRole.teacher },
      { schoolCode: "B002", personalCode: "1234" },
    ),
    false,
  );
  assert.equal(
    getLoginDestination(UserRole.teacher, "/town-square"),
    "/teacher",
  );
  assert.equal(getLoginDestination(UserRole.admin, "/teacher"), "/admin");
  assert.equal(
    getLoginDestination(UserRole.student, "/town-square"),
    "/town-square",
  );
});
