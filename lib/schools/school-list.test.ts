import assert from "node:assert/strict";
import test from "node:test";
import { getVisibleSchools } from "./school-list";

const schools = [
  {
    id: "1",
    name: "ברוש",
    city: "חיפה",
    schoolCode: "B001",
    teacherCount: 0,
    studentCount: 0,
  },
  {
    id: "2",
    name: "אלון",
    city: "תל אביב",
    schoolCode: "A123",
    teacherCount: 0,
    studentCount: 0,
  },
  {
    id: "3",
    name: "דקל",
    city: "חיפה",
    schoolCode: "C002",
    teacherCount: 0,
    studentCount: 0,
  },
];
const codes = (result: typeof schools) =>
  result.map((school) => school.schoolCode);

test("searches name, city and code without case or surrounding whitespace", () => {
  assert.deepEqual(codes(getVisibleSchools(schools, " ברוש ", "default")), [
    "B001",
  ]);
  assert.deepEqual(codes(getVisibleSchools(schools, "חיפה", "default")), [
    "B001",
    "C002",
  ]);
  assert.deepEqual(codes(getVisibleSchools(schools, " a123 ", "default")), [
    "A123",
  ]);
  assert.deepEqual(getVisibleSchools(schools, "לא קיים", "default"), []);
});

test("sorts filtered schools by name or city without changing the source order", () => {
  assert.deepEqual(codes(getVisibleSchools(schools, "", "name")), [
    "A123",
    "B001",
    "C002",
  ]);
  assert.deepEqual(codes(getVisibleSchools(schools, "", "city")), [
    "B001",
    "C002",
    "A123",
  ]);
  assert.deepEqual(codes(getVisibleSchools(schools, "חיפה", "name")), [
    "B001",
    "C002",
  ]);
  assert.deepEqual(codes(getVisibleSchools(schools, " ", "default")), [
    "B001",
    "A123",
    "C002",
  ]);
  assert.deepEqual(codes(schools), ["B001", "A123", "C002"]);
});

test("sorts teacher and student counts highest first, breaking ties by name", () => {
  const counted = [
    { ...schools[0], teacherCount: 2, studentCount: 10 },
    { ...schools[1], teacherCount: 10, studentCount: 0 },
    { ...schools[2], teacherCount: 10, studentCount: 2 },
  ];
  assert.deepEqual(codes(getVisibleSchools(counted, "", "teacherCount")), [
    "A123",
    "C002",
    "B001",
  ]);
  assert.deepEqual(codes(getVisibleSchools(counted, "", "studentCount")), [
    "B001",
    "C002",
    "A123",
  ]);
  assert.deepEqual(codes(getVisibleSchools(counted, "חיפה", "studentCount")), [
    "B001",
    "C002",
  ]);
  assert.deepEqual(codes(counted), ["B001", "A123", "C002"]);
});
