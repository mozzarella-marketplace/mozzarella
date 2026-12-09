import { UserRole } from "@/lib/generated/prisma/enums";
import { PLATFORM_ADMIN_SCHOOL_CODE } from "@/consts/schools";

type UserIdentity = {
  role: UserRole;
  schoolCode: string | null;
};

export const isPlatformAdmin = (user: UserIdentity) =>
  user.role === UserRole.admin && user.schoolCode === null;

export const isSchoolStudent = (user: UserIdentity) =>
  user.role === UserRole.student && user.schoolCode !== null;

export const isSchoolTeacher = (user: UserIdentity) =>
  user.role === UserRole.teacher && user.schoolCode !== null;

export const getLoginDestination = (role: UserRole, returnTo: string) =>
  role === UserRole.admin
    ? "/admin"
    : role === UserRole.teacher
      ? "/teacher"
      : returnTo;

export const matchesLoginIdentity = (
  user: UserIdentity & { personalCode: string },
  input: { schoolCode: string; personalCode: string },
) =>
  user.personalCode === input.personalCode &&
  (isPlatformAdmin(user)
    ? input.schoolCode === PLATFORM_ADMIN_SCHOOL_CODE
    : (isSchoolStudent(user) || isSchoolTeacher(user)) &&
      user.schoolCode === input.schoolCode);
