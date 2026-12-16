import React, { type FC } from "react";
import { SchoolManagementSkeleton } from "@/components/school-management/school-management-skeleton";

const AdminLoading: FC = () => <SchoolManagementSkeleton view="list" />;

export default AdminLoading;
