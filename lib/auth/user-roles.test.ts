import assert from "node:assert/strict";
import test from "node:test";
import { UserRole } from "@/lib/generated/prisma/enums";
import {
  isPlatformAdmin,
  isSchoolStudent,
  isSchoolTeacher,
  canViewCurriculum,
  getLoginDestination,
  matchesLoginIdentity,
} from "./user-roles";

test("curriculum access is limited to teachers and platform admins", () => {
  assert.equal(
    canViewCurriculum({ role: UserRole.teacher, schoolCode: "B001" }),
    true,
  );
  assert.equal(
    canViewCurriculum({ role: UserRole.admin, schoolCode: "AD00" }),
    true,
  );
  assert.equal(
    canViewCurriculum({ role: UserRole.student, schoolCode: "B001" }),
    false,
  );
  assert.equal(
    canViewCurriculum({ role: UserRole.teacher, schoolCode: "AD00" }),
    false,
  );
  assert.equal(
    canViewCurriculum({ role: UserRole.admin, schoolCode: "B001" }),
    false,
  );
});

test("platform admins belong to the reserved admin school", () => {
  const admin = {
    role: UserRole.admin,
    schoolCode: "AD00",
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
  assert.equal(isPlatformAdmin({ ...admin, schoolCode: "B001" }), false);
  assert.equal(isSchoolStudent({ ...admin, role: UserRole.student }), false);
  assert.equal(isSchoolTeacher({ ...admin, role: UserRole.teacher }), false);
  assert.equal(
    matchesLoginIdentity(
      { ...admin, role: UserRole.teacher },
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
  assert.equal(getLoginDestination(UserRole.teacher, "/"), "/teacher");
  assert.equal(getLoginDestination(UserRole.admin, "/"), "/admin");
  assert.equal(
    getLoginDestination(UserRole.teacher, "/town-square"),
    "/town-square",
  );
  assert.equal(
    getLoginDestination(UserRole.admin, "/factory-shop"),
    "/factory-shop",
  );
  assert.equal(
    getLoginDestination(UserRole.student, "/town-square"),
    "/town-square",
  );
});
