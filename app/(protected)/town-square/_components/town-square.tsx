"use client";

import { ArrowDownWideNarrow, Search } from "lucide-react";
import { useMemo, useState, type FC } from "react";
import { getMessages } from "@/lib/i18n/messages";
import { StudentAvatar } from "@/components/avatar/student-avatar";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { defaultLocale } from "@/consts/locales";
import { customerSort, townSquareSortStorageKey } from "@/consts/town-square";
import { useLocalStorage } from "@/lib/storage/use-local-storage";
import {
  customerSortSchema,
  filterCustomers,
  filterCustomersByCurriculum,
  getCustomerTags,
  shuffleCustomers,
  sortCustomersByReward,
} from "@/lib/town-square/customer-filters";
import type { TeacherCurriculum, TownSquareCustomer } from "@/types/customer";
import type { AvatarConfiguration } from "@/types/avatar";
import { CustomerCard } from "./customer-card";
import { townSquareGridClassName } from "./town-square-grid";
import { TownSquareHero } from "./town-square-hero";
import { TownSquareFilters } from "./town-square-filters";

export const TownSquare: FC<{
  customers: TownSquareCustomer[];
  avatarConfiguration: AvatarConfiguration;
  curriculum?: TeacherCurriculum;
}> = ({ customers, avatarConfiguration, curriculum }) => {
  const { townSquare } = getMessages();
  const opportunityCount = customers.filter(
    (customer) => !customer.isCompleted,
  ).length;
  const [query, setQuery] = useState("");
  const [customerOrder, setCustomerOrder] = useState<string[] | null>(null);
  const [sort, setSort] = useLocalStorage(
    townSquareSortStorageKey,
    customerSort.default,
    customerSortSchema,
  );
  const selectedSortLabel =
    sort === customerSort.default
      ? townSquare.sortDefault
      : sort === customerSort.rewardAscending
        ? townSquare.sortRewardAscending
        : townSquare.sortRewardDescending;
  const [selectedTagSlugs, setSelectedTagSlugs] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [topicId, setTopicId] = useState("");
  const [cutoffId, setCutoffId] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<ReadonlySet<string>>(
    new Set(),
  );

  const tags = useMemo(() => getCustomerTags(customers), [customers]);
  const topics = curriculum
    ? [
        ...new Map(
          curriculum.skills.map((skill) => [skill.topicId, skill.topicLabel]),
        ).entries(),
      ]
    : [];
  const visibleCustomers = useMemo(() => {
    let filtered = filterCustomers(customers, {
      query: curriculum ? "" : query,
      tagSlugs: curriculum ? new Set() : selectedTagSlugs,
    });

    if (curriculum) {
      filtered = filterCustomersByCurriculum(
        filtered,
        curriculum,
        topicId,
        selectedSkills,
        cutoffId,
      );
    }

    if (customerOrder) {
      const positions = new Map(customerOrder.map((id, index) => [id, index]));
      filtered.sort(
        (first, second) =>
          (positions.get(first.id) ?? customerOrder.length) -
          (positions.get(second.id) ?? customerOrder.length),
      );
    }

    return sortCustomersByReward(
      filtered,
      curriculum ? customerSort.default : sort,
    );
  }, [
    customers,
    query,
    selectedTagSlugs,
    customerOrder,
    sort,
    curriculum,
    topicId,
    selectedSkills,
    cutoffId,
  ]);
  const unreviewedCustomers =
    curriculum && cutoffId
      ? customers.filter(
          (customer) => !curriculum.customers[customer.id]?.reviewed,
        )
      : [];

  const reshuffle = () =>
    setCustomerOrder(
      shuffleCustomers(customers).map((customer) => customer.id),
    );

  const toggleTag = (slug: string) => {
    reshuffle();
    setSelectedTagSlugs((current) => {
      const next = new Set(current);

      if (!next.delete(slug)) {
        next.add(slug);
      }

      return next;
    });
  };

  return (
    <div className="flex flex-col gap-section">
      <TownSquareHero
        avatar={
          <StudentAvatar
            configuration={avatarConfiguration}
            size={160}
            className="h-auto w-full"
          />
        }
        opportunityCount={curriculum ? customers.length : opportunityCount}
        allCompleted={opportunityCount === 0}
        isCurriculumView={Boolean(curriculum)}
        filters={
          <TownSquareFilters
            curriculum={curriculum}
            customers={customers}
            tags={tags}
            topics={topics}
            topicId={topicId}
            setTopicId={setTopicId}
            selectedSkills={selectedSkills}
            setSelectedSkills={setSelectedSkills}
            selectedTagSlugs={selectedTagSlugs}
            setSelectedTagSlugs={setSelectedTagSlugs}
            reshuffle={reshuffle}
            toggleTag={toggleTag}
          />
        }
        search={
          <div className="flex flex-wrap gap-control content:w-72">
            {!curriculum && (
              <div className="relative min-w-[min(14rem,100%)] flex-1">
                <label htmlFor="customer-search" className="sr-only">
                  {townSquare.searchLabel}
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 start-4 my-auto size-4 text-muted"
                />
                <input
                  id="customer-search"
                  type="search"
                  value={query}
                  onChange={(event) => {
                    reshuffle();
                    setQuery(event.target.value);
                  }}
                  placeholder={townSquare.searchPlaceholder}
                  className="h-11 w-full rounded-control border border-border bg-background py-2 ps-11 pe-content text-label text-foreground shadow-panel transition-colors duration-standard ease-standard placeholder:text-muted hover:border-primary/40 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                />
              </div>
            )}
            {curriculum ? (
              <div className="flex min-w-48 flex-1 flex-col gap-1">
                <label htmlFor="curriculum-cutoff" className="text-caption">
                  {townSquare.curriculumCutoff}
                </label>
                <Select
                  dir={defaultLocale.direction}
                  value={cutoffId || "all"}
                  onValueChange={(value) =>
                    setCutoffId(value === "all" ? "" : value)
                  }
                >
                  <SelectTrigger
                    id="curriculum-cutoff"
                    className="h-11 w-full [&>span]:truncate"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {townSquare.noCurriculumCutoff}
                    </SelectItem>
                    {topics.map(([id, label]) => (
                      <SelectGroup key={id}>
                        <SelectLabel>{label}</SelectLabel>
                        {curriculum.skills
                          .filter((skill) => skill.topicId === id)
                          .map((skill) => (
                            <SelectItem key={skill.id} value={skill.id}>
                              {skill.label}
                            </SelectItem>
                          ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <Select
                dir={defaultLocale.direction}
                value={sort}
                onValueChange={(value) => {
                  const result = customerSortSchema.safeParse(value);
                  if (result.success) setSort(result.data);
                }}
              >
                <Tooltip content={selectedSortLabel}>
                  <SelectTrigger
                    id="customer-sort"
                    aria-label={townSquare.sortControlLabel(selectedSortLabel)}
                    className={`size-11 shrink-0 cursor-pointer justify-center gap-0 px-0 py-0 shadow-panel transition-colors duration-standard ease-standard hover:border-primary data-[state=open]:border-primary motion-reduce:transition-none [&>svg:last-child]:hidden ${
                      sort === customerSort.default
                        ? "bg-background text-muted"
                        : "border-primary bg-secondary text-secondary-foreground"
                    }`}
                  >
                    <ArrowDownWideNarrow
                      aria-hidden="true"
                      className="size-4"
                    />
                    <span className="sr-only">
                      <SelectValue />
                    </span>
                  </SelectTrigger>
                </Tooltip>
                <SelectContent align="end">
                  <SelectItem value={customerSort.default}>
                    {townSquare.sortDefault}
                  </SelectItem>
                  <SelectItem value={customerSort.rewardAscending}>
                    {townSquare.sortRewardAscending}
                  </SelectItem>
                  <SelectItem value={customerSort.rewardDescending}>
                    {townSquare.sortRewardDescending}
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        }
      />
      {visibleCustomers.length === 0 ? (
        <div
          role="status"
          className="flex flex-col items-center gap-control rounded-panel border border-dashed border-border bg-background px-content py-section text-center"
        >
          <h2 className="font-semibold">{townSquare.searchEmptyState.title}</h2>
          <p className="text-muted">
            {townSquare.searchEmptyState.description}
          </p>
        </div>
      ) : (
        <ul className={townSquareGridClassName}>
          {visibleCustomers.map((customer) => (
            <li key={customer.id} className="flex">
              <CustomerCard
                customer={customer}
                curriculum={
                  curriculum
                    ? {
                        reviewed:
                          curriculum.customers[customer.id]?.reviewed ?? false,
                        skills: curriculum.skills
                          .filter((skill) =>
                            curriculum.customers[
                              customer.id
                            ]?.skillIds.includes(skill.id),
                          )
                          .map((skill) => skill.label),
                      }
                    : undefined
                }
              />
            </li>
          ))}
        </ul>
      )}
      {unreviewedCustomers.length > 0 && (
        <section
          className="flex flex-col gap-content"
          aria-labelledby="curriculum-unreviewed-title"
        >
          <h2 id="curriculum-unreviewed-title" className="text-title font-bold">
            {townSquare.curriculumUnreviewedHeading}
          </h2>
          <ul className={townSquareGridClassName}>
            {unreviewedCustomers.map((customer) => (
              <li key={customer.id} className="flex">
                <CustomerCard
                  customer={customer}
                  curriculum={{ reviewed: false, skills: [] }}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
