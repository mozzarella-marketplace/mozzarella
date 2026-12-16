import { z } from "zod";
import { customerSort } from "@/consts/town-square";
import type {
  CustomerSummary,
  TagSummary,
  TeacherCurriculum,
  TownSquareCustomer,
} from "@/types/customer";

export const availableCustomers = (customers: TownSquareCustomer[]) =>
  customers.filter((customer) => !customer.isCompleted);

export type CustomerFilters = {
  query: string;
  tagSlugs: ReadonlySet<string>;
};

export const customerSortSchema = z.enum(customerSort);
export type CustomerSort = z.infer<typeof customerSortSchema>;

export const sortCustomersByReward = <T extends CustomerSummary>(
  customers: T[],
  sort: CustomerSort,
) => {
  if (sort === customerSort.default) return customers;

  return [...customers].sort((first, second) =>
    sort === customerSort.rewardAscending
      ? first.rewardCoins - second.rewardCoins
      : second.rewardCoins - first.rewardCoins,
  );
};

export const sortCustomersByProgress = <
  T extends CustomerSummary & {
    isCompleted?: boolean;
    isStarted?: boolean;
    lastActivityAt?: number | null;
    completedAt?: number | null;
  },
>(
  customers: T[],
) => {
  const group = (customer: T) =>
    customer.isCompleted ? 2 : customer.isStarted ? 0 : 1;

  return [...customers].sort((first, second) => {
    const difference = group(first) - group(second);
    if (difference !== 0) return difference;
    const firstTime = first.isCompleted
      ? first.completedAt
      : first.isStarted
        ? first.lastActivityAt
        : null;
    const secondTime = second.isCompleted
      ? second.completedAt
      : second.isStarted
        ? second.lastActivityAt
        : null;
    if (firstTime == null) return secondTime == null ? 0 : 1;
    if (secondTime == null) return -1;
    return secondTime - firstTime;
  });
};

export const shuffleCustomers = <
  T extends CustomerSummary & {
    isCompleted?: boolean;
    isStarted?: boolean;
    lastActivityAt?: number | null;
    completedAt?: number | null;
  },
>(
  customers: T[],
) => {
  const shuffled = [...customers];

  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }

  return sortCustomersByProgress(shuffled);
};

const matchesQuery = (customer: CustomerSummary, normalizedQuery: string) =>
  [
    customer.name,
    customer.role,
    customer.businessName,
    customer.city,
    customer.domain,
    customer.topic,
  ].some((field) => field.toLowerCase().includes(normalizedQuery));

// A customer matches when it has any selected tag, so students can widen the list by interest.
const matchesTags = (
  customer: CustomerSummary,
  tagSlugs: ReadonlySet<string>,
) => tagSlugs.size === 0 || customer.tags.some((tag) => tagSlugs.has(tag.slug));

export const filterCustomers = <T extends CustomerSummary>(
  customers: T[],
  { query, tagSlugs }: CustomerFilters,
) => {
  const normalizedQuery = query.trim().toLowerCase();

  return customers.filter(
    (customer) =>
      matchesTags(customer, tagSlugs) &&
      (!normalizedQuery || matchesQuery(customer, normalizedQuery)),
  );
};

export const getCustomerTags = (customers: CustomerSummary[]): TagSummary[] =>
  [
    ...new Map(
      customers.flatMap((customer) =>
        customer.tags.map((tag) => [tag.slug, tag] as const),
      ),
    ).values(),
  ].sort((first, second) => first.label.localeCompare(second.label));

export const filterCustomersByCurriculum = <T extends CustomerSummary>(
  customers: T[],
  curriculum: TeacherCurriculum,
  topicId: string,
  skillIds: ReadonlySet<string>,
  cutoffId: string,
) => {
  const cutoff = curriculum.skills.find((skill) => skill.id === cutoffId);
  const skillsById = new Map(
    curriculum.skills.map((skill) => [skill.id, skill]),
  );
  return customers.filter((customer) => {
    const classification = curriculum.customers[customer.id];
    if (!classification?.reviewed)
      return !topicId && skillIds.size === 0 && !cutoffId;
    const skills = classification.skillIds.map((id) => skillsById.get(id));
    if (skills.some((skill) => !skill)) return false;
    return (
      (!topicId || skills.some((skill) => skill?.topicId === topicId)) &&
      (skillIds.size === 0 ||
        skills.some((skill) => skill && skillIds.has(skill.id))) &&
      (!cutoffId ||
        (cutoff !== undefined &&
          skills.length > 0 &&
          skills.every((skill) => skill && skill.position <= cutoff.position)))
    );
  });
};
