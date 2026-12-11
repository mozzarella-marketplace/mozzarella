"use client";

import { ArrowDownWideNarrow, Search } from "lucide-react";
import { useMemo, useState, type ReactNode, type FC } from "react";
import { getMessages } from "@/lib/i18n/messages";
import { StudentAvatar } from "@/components/student-avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { defaultLocale } from "@/consts/locales";
import {
  filterCustomers,
  getCustomerTags,
  shuffleCustomers,
  sortCustomersByReward,
  type CustomerSort,
} from "@/lib/town-square/customer-filters";
import type { TownSquareCustomer } from "@/types/customer";
import type { AvatarConfiguration } from "@/types/avatar";
import { CustomerCard } from "./customer-card";
import { townSquareGridClassName } from "./town-square-grid";
import { TownSquareHero } from "./town-square-hero";

const FilterChip: FC<{
  isSelected: boolean;
  onClick: () => void;
  children: ReactNode;
}> = ({ isSelected, onClick, children }) => {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center rounded-pill border px-3 py-1 text-caption font-medium whitespace-nowrap transition-colors duration-standard ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none ${
        isSelected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-transparent bg-secondary text-secondary-foreground hover:border-primary"
      }`}
    >
      {children}
    </button>
  );
};

export const TownSquare: FC<{
  customers: TownSquareCustomer[];
  avatarConfiguration: AvatarConfiguration;
}> = ({ customers, avatarConfiguration }) => {
  const { townSquare } = getMessages();
  const opportunityCount = customers.filter(
    (customer) => !customer.isCompleted,
  ).length;
  const [query, setQuery] = useState("");
  const [customerOrder, setCustomerOrder] = useState<string[] | null>(null);
  const [sort, setSort] = useState<CustomerSort>("default");
  const selectedSortLabel =
    sort === "default"
      ? townSquare.sortDefault
      : sort === "rewardAscending"
        ? townSquare.sortRewardAscending
        : townSquare.sortRewardDescending;
  const [selectedTagSlugs, setSelectedTagSlugs] = useState<ReadonlySet<string>>(
    new Set(),
  );

  const tags = useMemo(() => getCustomerTags(customers), [customers]);
  const visibleCustomers = useMemo(() => {
    const filtered = filterCustomers(customers, {
      query,
      tagSlugs: selectedTagSlugs,
    });

    if (customerOrder) {
      const positions = new Map(customerOrder.map((id, index) => [id, index]));
      filtered.sort(
        (first, second) =>
          (positions.get(first.id) ?? customerOrder.length) -
          (positions.get(second.id) ?? customerOrder.length),
      );
    }

    return sortCustomersByReward(filtered, sort);
  }, [customers, query, selectedTagSlugs, customerOrder, sort]);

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
        opportunityCount={opportunityCount}
        allCompleted={opportunityCount === 0}
        filters={
          <div
            role="group"
            aria-label={townSquare.filtersLabel}
            className="col-span-2 -m-1 flex min-w-0 gap-2 overflow-x-auto p-1 content:flex-wrap content:overflow-visible"
          >
            <FilterChip
              isSelected={selectedTagSlugs.size === 0}
              onClick={() => {
                reshuffle();
                setSelectedTagSlugs(new Set());
              }}
            >
              {townSquare.allFilter(customers.length)}
            </FilterChip>
            {tags.map((tag) => (
              <FilterChip
                key={tag.slug}
                isSelected={selectedTagSlugs.has(tag.slug)}
                onClick={() => toggleTag(tag.slug)}
              >
                {tag.label}
              </FilterChip>
            ))}
          </div>
        }
        search={
          <div className="flex flex-wrap gap-control content:w-72">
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
            <Select
              dir={defaultLocale.direction}
              value={sort}
              onValueChange={(value) => {
                if (
                  value === "default" ||
                  value === "rewardAscending" ||
                  value === "rewardDescending"
                ) {
                  setSort(value);
                }
              }}
            >
              <Tooltip content={selectedSortLabel}>
                <SelectTrigger
                  id="customer-sort"
                  aria-label={townSquare.sortControlLabel(selectedSortLabel)}
                  className={`size-11 shrink-0 cursor-pointer justify-center gap-0 px-0 py-0 shadow-panel transition-colors duration-standard ease-standard hover:border-primary data-[state=open]:border-primary motion-reduce:transition-none [&>svg:last-child]:hidden ${
                    sort === "default"
                      ? "bg-background text-muted"
                      : "border-primary bg-secondary text-secondary-foreground"
                  }`}
                >
                  <ArrowDownWideNarrow aria-hidden="true" className="size-4" />
                  <span className="sr-only">
                    <SelectValue />
                  </span>
                </SelectTrigger>
              </Tooltip>
              <SelectContent align="end">
                <SelectItem value="default">
                  {townSquare.sortDefault}
                </SelectItem>
                <SelectItem value="rewardAscending">
                  {townSquare.sortRewardAscending}
                </SelectItem>
                <SelectItem value="rewardDescending">
                  {townSquare.sortRewardDescending}
                </SelectItem>
              </SelectContent>
            </Select>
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
              <CustomerCard customer={customer} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
