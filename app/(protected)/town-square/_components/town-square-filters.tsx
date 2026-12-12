"use client";

import type { Dispatch, FC, ReactNode, SetStateAction } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { defaultLocale } from "@/consts/locales";
import { getMessages } from "@/lib/i18n/messages";
import type { getCustomerTags } from "@/lib/town-square/customer-filters";
import type { TeacherCurriculum, TownSquareCustomer } from "@/types/customer";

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

export const TownSquareFilters: FC<{
  curriculum?: TeacherCurriculum;
  customers: TownSquareCustomer[];
  tags: ReturnType<typeof getCustomerTags>;
  topics: [string, string][];
  topicId: string;
  setTopicId: Dispatch<SetStateAction<string>>;
  selectedSkills: ReadonlySet<string>;
  setSelectedSkills: Dispatch<SetStateAction<ReadonlySet<string>>>;
  selectedTagSlugs: ReadonlySet<string>;
  setSelectedTagSlugs: Dispatch<SetStateAction<ReadonlySet<string>>>;
  reshuffle: () => void;
  toggleTag: (slug: string) => void;
}> = ({
  curriculum,
  customers,
  tags,
  topics,
  topicId,
  setTopicId,
  selectedSkills,
  setSelectedSkills,
  selectedTagSlugs,
  setSelectedTagSlugs,
  reshuffle,
  toggleTag,
}) => {
  const { townSquare } = getMessages();
  return (
    <div
      role="group"
      aria-label={
        curriculum ? townSquare.curriculumFiltersLabel : townSquare.filtersLabel
      }
      className="col-span-2 -m-1 flex min-w-0 gap-2 overflow-x-auto p-1 content:flex-wrap content:overflow-visible"
    >
      {curriculum ? (
        <>
          <Select
            dir={defaultLocale.direction}
            value={topicId || "all"}
            onValueChange={(value) => {
              setTopicId(value === "all" ? "" : value);
              setSelectedSkills(new Set());
            }}
          >
            <SelectTrigger
              aria-label={townSquare.curriculumTopic}
              className={`h-9 w-auto min-w-40 ${
                topicId
                  ? "border-primary bg-primary text-primary-foreground"
                  : ""
              }`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {townSquare.allCurriculumTopics}
              </SelectItem>
              {topics.map(([id, label]) => (
                <SelectItem key={id} value={id}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {curriculum.skills
            .filter((skill) => !topicId || skill.topicId === topicId)
            .map((skill) => (
              <FilterChip
                key={skill.id}
                isSelected={selectedSkills.has(skill.id)}
                onClick={() => {
                  setSelectedSkills((current) => {
                    const next = new Set(current);
                    if (!next.delete(skill.id)) next.add(skill.id);
                    return next;
                  });
                }}
              >
                {skill.label}
              </FilterChip>
            ))}
        </>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
};
