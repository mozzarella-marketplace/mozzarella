import { UserRole } from "@/lib/generated/prisma/enums";
import { PLATFORM_ADMIN_SCHOOL_CODE } from "@/consts/schools";
import { routes } from "@/consts/routes";

type UserIdentity = {
  role: UserRole;
  schoolCode: string;
};

export const isPlatformAdmin = (user: UserIdentity) =>
  user.role === UserRole.admin &&
  user.schoolCode === PLATFORM_ADMIN_SCHOOL_CODE;

export const isSchoolStudent = (user: UserIdentity) =>
  user.role === UserRole.student &&
  user.schoolCode !== PLATFORM_ADMIN_SCHOOL_CODE;

export const isSchoolTeacher = (user: UserIdentity) =>
  user.role === UserRole.teacher &&
  user.schoolCode !== PLATFORM_ADMIN_SCHOOL_CODE;

export const canViewCurriculum = (user: UserIdentity) =>
  isSchoolTeacher(user) || isPlatformAdmin(user);

export const getLoginDestination = (role: UserRole, returnTo: string) =>
  returnTo !== routes.home
    ? returnTo
    : role === UserRole.admin
      ? routes.admin
      : role === UserRole.teacher
        ? routes.teacher
        : returnTo;

export const matchesLoginIdentity = (
  user: UserIdentity & { personalCode: string },
  input: { schoolCode: string; personalCode: string },
) =>
  user.personalCode === input.personalCode &&
  user.schoolCode === input.schoolCode &&
  (isPlatformAdmin(user) || isSchoolStudent(user) || isSchoolTeacher(user));
