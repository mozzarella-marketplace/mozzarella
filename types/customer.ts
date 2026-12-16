import type { Customer, Tag } from "@/lib/generated/prisma/client";

export type TagSummary = Pick<Tag, "slug" | "label">;

export type CustomerSummary = Pick<
  Customer,
  | "id"
  | "name"
  | "role"
  | "businessName"
  | "city"
  | "avatar"
  | "domain"
  | "rewardCoins"
  | "topic"
  | "summary"
> & { tags: TagSummary[] };

export type TownSquareCustomer = CustomerSummary & {
  isCompleted: boolean;
  isStarted: boolean;
  lastActivityAt: number | null;
  completedAt: number | null;
};

export type TeacherCurriculum = {
  skills: {
    id: string;
    label: string;
    topicId: string;
    topicLabel: string;
    position: number;
  }[];
  customers: Record<string, { reviewed: boolean; skillIds: string[] }>;
};
