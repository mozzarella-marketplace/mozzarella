import type {
  CustomerSummary,
  TagSummary,
  TeacherCurriculum,
} from "@/types/customer";

export type CustomerFilters = {
  query: string;
  tagSlugs: ReadonlySet<string>;
};

export type CustomerSort = "default" | "rewardAscending" | "rewardDescending";

export const sortCustomersByReward = <T extends CustomerSummary>(
  customers: T[],
  sort: CustomerSort,
) => {
  if (sort === "default") return customers;

  return [...customers].sort((first, second) =>
    sort === "rewardAscending"
      ? first.rewardCoins - second.rewardCoins
      : second.rewardCoins - first.rewardCoins,
  );
};

export const shuffleCustomers = <
  T extends CustomerSummary & { isCompleted?: boolean },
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

  return shuffled.sort(
    (first, second) =>
      Number(first.isCompleted ?? false) - Number(second.isCompleted ?? false),
  );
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
