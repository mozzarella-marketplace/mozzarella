import React, { type FC } from "react";
import { Quote } from "lucide-react";
import { getMessages } from "@/lib/i18n/messages";

const visibleAvatarCount = 4;

export const PedagogyBanner: FC<{
  avatars: string[];
  isCurriculumView: boolean;
}> = ({ avatars, isCurriculumView }) => {
  const { townSquare } = getMessages();

  return (
    <aside
      aria-labelledby="pedagogy-label"
      className="flex flex-col gap-content rounded-panel bg-secondary p-content content:flex-row content:items-center content:justify-between content:p-section"
    >
      <div className="flex min-w-0 items-center gap-content content:flex-1">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-background text-primary">
          <Quote aria-hidden="true" className="size-5" />
        </span>
        <figure className="flex min-w-0 flex-col gap-1">
          <blockquote
            id="pedagogy-label"
            className="text-title font-bold content:text-heading"
          >
            {townSquare.pedagogy.quote}
          </blockquote>
          <figcaption className="text-label text-muted">
            {townSquare.pedagogy.attribution}
          </figcaption>
        </figure>
      </div>
      <div className="flex shrink-0 items-center gap-control content:ps-content">
        <ul aria-hidden="true" className="flex -space-x-2">
          {avatars.slice(0, visibleAvatarCount).map((avatar, index) => (
            <li
              key={index}
              className="flex size-9 items-center justify-center rounded-pill border-2 border-secondary bg-background"
            >
              {avatar}
            </li>
          ))}
        </ul>
        <p className="text-label font-medium text-muted">
          {isCurriculumView
            ? townSquare.pedagogy.waitingCountForStudents(avatars.length)
            : townSquare.pedagogy.waitingCount(avatars.length)}
        </p>
      </div>
    </aside>
  );
};
