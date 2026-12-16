import React, { type FC } from "react";
import { SchoolManagementSkeleton } from "@/components/school-management/school-management-skeleton";

const TeacherLoading: FC = () => <SchoolManagementSkeleton view="school" />;

export default TeacherLoading;
