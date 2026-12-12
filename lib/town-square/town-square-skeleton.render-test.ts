import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TownSquareSkeleton } from "@/app/(protected)/town-square/_components/town-square-skeleton";
import { canViewCurriculum } from "@/lib/auth/user-roles";
import { UserRole } from "@/lib/generated/prisma/enums";
import { getMessages } from "@/lib/i18n/messages";

test("town square skeleton reflects the authenticated perspective", () => {
  const { townSquare } = getMessages();
  for (const user of [
    { role: UserRole.student, schoolCode: "B001" },
    { role: UserRole.teacher, schoolCode: "B001" },
    { role: UserRole.admin, schoolCode: "AD00" },
  ]) {
    const isCurriculumView = canViewCurriculum(user);
    const markup = renderToStaticMarkup(
      createElement(TownSquareSkeleton, { isCurriculumView }),
    );
    assert.ok(
      markup.includes(
        isCurriculumView ? townSquare.curriculumTitle() : townSquare.title(),
      ),
    );
    assert.equal(
      markup.includes(townSquare.curriculumCutoff),
      isCurriculumView,
    );
    assert.equal(markup.includes("lucide-search"), !isCurriculumView);
  }
});
