import assert from "node:assert/strict";
import test from "node:test";
import { getMessages } from "@/lib/i18n/messages";
import {
  schoolRosterCsv,
  schoolRosterPrintHtml,
  schoolRosterSvg,
} from "./roster-export";
import type { AdminSchool } from "./schemas";

const school: AdminSchool = {
  id: "school",
  name: '<script>alert("school")</script> & school',
  city: "Test city",
  schoolCode: "0001",
  accounts: [
    {
      id: "teacher",
      schoolCode: "0001",
      personalCode: "00AF",
      role: "teacher",
    },
    {
      id: "student",
      schoolCode: "0001",
      personalCode: "0000",
      role: "student",
    },
  ],
  pendingTeachers: [{ id: "pending" }],
  pendingStudents: [],
};

test("CSV exports only the selected role, excludes pending accounts and preserves zeroes", () => {
  const csv = schoolRosterCsv(school, "teacher");
  assert.ok(csv.startsWith("\uFEFF"));
  const rows = csv.slice(1).split("\r\n");
  assert.equal(rows.length, 2);
  assert.equal(rows[1], `"${getMessages().admin.teacherRole}","0001","00AF"`);
  assert.ok(!csv.includes("0000"));
  const students = schoolRosterCsv(school, "student");
  assert.equal(
    students.slice(1).split("\r\n")[1],
    `"${getMessages().admin.studentRole}","0001","0000"`,
  );
  assert.ok(!students.includes("00AF"));
  assert.equal(
    schoolRosterCsv({ ...school, accounts: [] }, "teacher").split("\r\n")
      .length,
    1,
  );
});

test("image and print exports escape school details and exclude other roles", () => {
  for (const role of ["teacher", "student"] as const) {
    for (const result of [
      schoolRosterSvg(school, role),
      schoolRosterPrintHtml(school, role),
    ]) {
      assert.doesNotMatch(result, /<script>/);
      assert.match(result, /&lt;script&gt;/);
      assert.match(result, /&amp; school/);
      assert.ok(result.includes(role === "teacher" ? "00AF" : "0000"));
      assert.ok(!result.includes(role === "teacher" ? "0000" : "00AF"));
      assert.ok(!result.includes("pending"));
    }
  }
  const print = schoolRosterPrintHtml(school, "teacher");
  assert.equal(
    (print.match(/<tbody>[\s\S]*<\/tbody>/)?.[0].match(/<tr>/g) ?? []).length,
    1,
  );
  assert.match(print, /table-header-group/);
  const large = {
    ...school,
    accounts: Array.from({ length: 200 }, () => school.accounts[0]),
  };
  assert.equal(
    (schoolRosterSvg(large, "teacher").match(/>00AF<\/text>/g) ?? []).length,
    200,
  );
});

test("welcome message matches the classroom sharing format", () => {
  assert.equal(
    getMessages().admin.welcomeMessage(
      "https://mozzarella.test",
      "0001",
      "00AF",
    ),
    "ברוכים הבאים למוצרלה!\nhttps://mozzarella.test\n\n*קוד בית־ספר:* 0001\n*קוד אישי:* 00AF",
  );
});
