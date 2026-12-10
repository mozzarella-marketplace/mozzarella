import assert from "node:assert/strict";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { getMessages } from "@/lib/i18n/messages";
import {
  schoolRosterFilename,
  schoolRosterPrintHtml,
  schoolRosterSpreadsheet,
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

test("workbooks contain a right-to-left sheet and both codes as text for the selected role", async () => {
  for (const role of ["teacher", "student"] as const) {
    const workbook = await schoolRosterSpreadsheet(school, role);
    assert.equal(
      workbook.type,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    const files = unzipSync(new Uint8Array(await workbook.arrayBuffer()));
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
    const strings = strFromU8(files["xl/sharedStrings.xml"]);
    assert.match(sheet, /rightToLeft="1"/);
    assert.match(sheet, /<c r="A2"[^>]*t="s"><v>2<\/v><\/c>/);
    assert.match(sheet, /<c r="B2"[^>]*t="s"><v>3<\/v><\/c>/);
    assert.ok(strings.includes("<t>0001</t>"));
    assert.ok(
      strings.includes(role === "teacher" ? "<t>00AF</t>" : "<t>0000</t>"),
    );
    assert.ok(
      !strings.includes(role === "teacher" ? "<t>0000</t>" : "<t>00AF</t>"),
    );
    assert.ok(!strings.includes("pending"));
  }
  const empty = await schoolRosterSpreadsheet(
    { ...school, accounts: [] },
    "teacher",
  );
  const files = unzipSync(new Uint8Array(await empty.arrayBuffer()));
  assert.doesNotMatch(
    strFromU8(files["xl/worksheets/sheet1.xml"]),
    /<row r="2">/,
  );
});

test("workbook filenames use the school name and role without unsafe filename characters", () => {
  assert.equal(
    schoolRosterFilename({ ...school, name: "בית ספר / אורנים" }, "student"),
    "בית ספר אורנים - תלמידים.xlsx",
  );
  assert.equal(
    schoolRosterFilename({ ...school, name: "///" }, "teacher"),
    `${getMessages().admin.schoolName} - מורים.xlsx`,
  );
});

test("print cards contain both codes, branding, URL and a privacy reminder for each selected account", () => {
  const print = schoolRosterPrintHtml(
    school,
    "teacher",
    'https://example.test/?a=1&b="2"',
  );
  assert.doesNotMatch(print, /<script>/);
  assert.match(print, /&lt;script&gt;/);
  assert.match(print, /Test city/);
  assert.match(print, /מורים/);
  assert.match(print, /https:\/\/example.test\/\?a=1&amp;b=&quot;2&quot;/);
  assert.match(
    print,
    /<thead>[\s\S]*class="page-header"><img src="\/logo-horizontal.svg"/,
  );
  assert.match(
    print,
    /<article class="card">\s*<img src="\/logo-horizontal.svg"/,
  );
  assert.match(print, /<div class="url"><bdi dir="ltr">https:/);
  assert.match(print, />0001<\/bdi>/);
  assert.match(print, />00AF<\/bdi>/);
  assert.ok(print.includes(getMessages().admin.cardCredentialsWarning));
  assert.ok(!print.includes("0000"));
  assert.ok(!print.includes("pending"));
  assert.match(print, /table-header-group/);
  assert.match(print, /@page\{size:A4;margin:0\}/);
  assert.match(print, /<tfoot><tr><td class="print-spacer" colspan="2"/);
});

test("print cards preserve every account across full and partial rows", () => {
  const many = {
    ...school,
    accounts: Array.from({ length: 201 }, (_, index) => ({
      ...school.accounts[0],
      personalCode: index.toString(16).toUpperCase().padStart(4, "0"),
    })),
  };
  const print = schoolRosterPrintHtml(many, "teacher", "https://example.test");
  assert.equal((print.match(/<article class="card">/g) ?? []).length, 201);
  assert.equal((print.match(/<td><\/td>/g) ?? []).length, 1);
  assert.ok(print.includes(">00C8</bdi>"));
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
