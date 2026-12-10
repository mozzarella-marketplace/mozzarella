import type { Row } from "write-excel-file/universal";
import { defaultLocale } from "@/consts/locales";
import { getMessages } from "@/lib/i18n/messages";
import type { AdminSchool, SchoolAccount } from "./schemas";

const escapeMarkup = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

const roleTitle = (role: SchoolAccount["role"]) => {
  const { admin } = getMessages();
  return role === "teacher" ? admin.teachers : admin.students;
};

export const schoolRosterFilename = (
  school: AdminSchool,
  role: SchoolAccount["role"],
) => {
  const name = school.name
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/g, "");
  return `${name || getMessages().admin.schoolName} - ${roleTitle(role)}.xlsx`;
};

export const schoolRosterSpreadsheet = async (
  school: AdminSchool,
  role: SchoolAccount["role"],
) => {
  const { default: writeExcelFile } =
    await import("write-excel-file/universal");
  const { admin, login } = getMessages();
  const rows: Row[] = [
    [
      { value: login.form.schoolCode, fontWeight: "bold" },
      { value: login.form.personalCode, fontWeight: "bold" },
    ],
    ...school.accounts
      .filter((account) => account.role === role)
      .map((account) => [account.schoolCode, account.personalCode]),
  ];
  return writeExcelFile(rows, {
    sheet: role === "teacher" ? admin.teachers : admin.students,
    rightToLeft: defaultLocale.direction === "rtl",
    columns: [{ width: 20 }, { width: 20 }],
    stickyRowsCount: 1,
  }).toBlob();
};

export const schoolRosterPrintHtml = (
  school: AdminSchool,
  role: SchoolAccount["role"],
  appUrl: string,
) => {
  const { admin, app, login } = getMessages();
  const accounts = school.accounts.filter((account) => account.role === role);
  const rows = [];
  for (let index = 0; index < accounts.length; index += 2) {
    rows.push(accounts.slice(index, index + 2));
  }
  const title = `${school.name} - ${school.city} - ${roleTitle(role)}`;
  const card = (account: SchoolAccount) =>
    `<td><article class="card">
<img src="/logo-horizontal.svg" alt="${escapeMarkup(app.title)}" />
<div class="url"><bdi dir="ltr">${escapeMarkup(appUrl)}</bdi></div>
<div class="codes">
<div><span>${escapeMarkup(login.form.schoolCode)}</span><bdi dir="ltr">${escapeMarkup(account.schoolCode)}</bdi></div>
<div><span>${escapeMarkup(login.form.personalCode)}</span><bdi dir="ltr">${escapeMarkup(account.personalCode)}</bdi></div>
</div>
<p class="reminder">${escapeMarkup(admin.cardCredentialsWarning)}</p>
</article></td>`;
  return `<!doctype html><html lang="${defaultLocale.code}" dir="${defaultLocale.direction}"><head><meta charset="utf-8"/><title>${escapeMarkup(title)}</title>
<style>
@page{size:A4;margin:0}
body{font-family:Arial,sans-serif;color:#111;background:white;margin:0}
table{width:calc(100% - 24mm);margin-inline:12mm;border-collapse:collapse;table-layout:fixed}
thead{display:table-header-group}
tfoot{display:table-footer-group}
th{text-align:start;padding:12mm 0 5mm}
.print-spacer{height:12mm;border:0;padding:0}
.page-header{display:flex;align-items:center;gap:6mm;padding-block:2mm 4mm;border-bottom:1px solid #888}
.page-header img{width:38mm;height:auto;flex:none}
.school-details{min-width:0}
h1{font-size:18pt;line-height:1.2;margin:0 0 2mm;overflow-wrap:anywhere}
.school-meta{display:flex;flex-wrap:wrap;align-items:center;gap:2mm 4mm;font-size:11pt;font-weight:normal;overflow-wrap:anywhere}
.role{font-weight:bold;border:1px solid #888;border-radius:2mm;padding:1mm 3mm}
.notice{font-size:10pt;font-weight:normal;margin:3mm 0 0}
tr{break-inside:avoid}
td{width:50%;vertical-align:top;border:1px dashed #888;padding:0}
.card{box-sizing:border-box;min-height:53mm;padding:4mm;display:flex;flex-direction:column;gap:2mm}
.card img{width:32mm;height:auto;align-self:start}
.url{font-size:10pt;text-align:start;overflow-wrap:anywhere}
.codes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5mm}
.codes div{display:flex;min-width:0;flex-direction:column;align-items:flex-start;gap:1mm}
.codes span{font-size:10pt}
.codes bdi{font-family:monospace;font-size:17pt;font-weight:bold;letter-spacing:0.08em}
.reminder{font-size:9pt;margin:0}
</style></head><body><table><thead><tr><th colspan="2"><div class="page-header"><img src="/logo-horizontal.svg" alt="${escapeMarkup(app.title)}" /><div class="school-details"><h1>${escapeMarkup(school.name)}</h1><div class="school-meta"><span>${escapeMarkup(school.city)}</span><span class="role">${escapeMarkup(roleTitle(role))}</span></div></div></div><p class="notice">${escapeMarkup(admin.credentialsWarning)}</p></th></tr></thead><tbody>${rows.map((row) => `<tr>${row.map(card).join("")}${row.length === 1 ? "<td></td>" : ""}</tr>`).join("")}</tbody><tfoot><tr><td class="print-spacer" colspan="2"></td></tr></tfoot></table></body></html>`;
};
