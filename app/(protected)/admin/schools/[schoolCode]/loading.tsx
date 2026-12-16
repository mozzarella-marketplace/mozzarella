import React, { type FC } from "react";
import { SchoolManagementSkeleton } from "@/components/school-management/school-management-skeleton";

const SchoolLoading: FC = () => (
  <SchoolManagementSkeleton view="school" breadcrumbs />
);

export default SchoolLoading;
