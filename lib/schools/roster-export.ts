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

const getRosterRows = (school: AdminSchool, role: SchoolAccount["role"]) => {
  const { admin, login } = getMessages();
  return [
    [admin.role, login.form.schoolCode, login.form.personalCode],
    ...school.accounts
      .filter((account) => account.role === role)
      .map((account) => [
        account.role === "teacher" ? admin.teacherRole : admin.studentRole,
        account.schoolCode,
        account.personalCode,
      ]),
  ];
};

export const schoolRosterCsv = (
  school: AdminSchool,
  role: SchoolAccount["role"],
) =>
  "\uFEFF" +
  getRosterRows(school, role)
    .map((row) =>
      row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","),
    )
    .join("\r\n");

export const schoolRosterSvg = (
  school: AdminSchool,
  role: SchoolAccount["role"],
) => {
  const rows = getRosterRows(school, role);
  const direction = defaultLocale.direction;
  const title = escapeMarkup(school.name);
  const height = 120 + rows.length * 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}" viewBox="0 0 900 ${height}" xml:lang="${defaultLocale.code}">
<title>${title}</title><rect width="100%" height="100%" fill="white"/>
<g fill="black" font-family="Arial, sans-serif" font-size="18">
<text x="450" y="40" text-anchor="middle" direction="${direction}" font-size="24">${title}</text>
<text x="450" y="70" text-anchor="middle" direction="${direction}">${escapeMarkup(school.city)}</text>
${rows.map((row, index) => `<g ${index === 0 ? 'font-weight="bold"' : ""}>${row.map((cell, column) => `<text x="${750 - column * 300}" y="${110 + index * 40}" text-anchor="middle" direction="${index === 0 || column === 0 ? direction : "ltr"}">${escapeMarkup(cell)}</text>`).join("")}</g>`).join("\n")}
</g></svg>`;
};

export const schoolRosterPrintHtml = (
  school: AdminSchool,
  role: SchoolAccount["role"],
) => {
  const [headers, ...rows] = getRosterRows(school, role);
  const cells = (row: string[], tag: "th" | "td") =>
    row
      .map(
        (cell) =>
          `<${tag}${tag === "th" ? ' scope="col"' : ""}><bdi>${escapeMarkup(cell)}</bdi></${tag}>`,
      )
      .join("");
  return `<!doctype html><html lang="${defaultLocale.code}" dir="${defaultLocale.direction}"><head><meta charset="utf-8"/><title>${escapeMarkup(school.name)}</title>
<style>@page{size:A4;margin:15mm}body{font-family:Arial,sans-serif;color:black;background:white}h1{font-size:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:10px;text-align:start}thead{display:table-header-group}tr{break-inside:avoid}caption{text-align:start;margin-bottom:12px}</style>
</head><body><h1>${escapeMarkup(school.name)}</h1><p>${escapeMarkup(school.city)}</p><table><caption>${escapeMarkup(getMessages().admin.credentialsWarning)}</caption><thead><tr>${cells(headers, "th")}</tr></thead><tbody>${rows.map((row) => `<tr>${cells(row, "td")}</tr>`).join("")}</tbody></table></body></html>`;
};
