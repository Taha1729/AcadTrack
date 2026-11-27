import assert from "node:assert/strict";
import test from "node:test";
import { assessmentStatus, attendanceSummary, serializeAssessment } from "../src/lib/domain.js";
import {
  assessmentCreateSchema,
  assessmentUpdateSchema,
  attendanceSchema,
  resourceSchema,
  semesterSchema,
} from "../src/lib/validation.js";

test("attendance totals allow multiple classes on one date and update from records", () => {
  const records = [
    { attended: true },
    { attended: false },
    { attended: true },
  ];
  assert.deepEqual(attendanceSummary(records), {
    totalClasses: 3,
    classesAttended: 2,
    attendancePercentage: (2 / 3) * 100,
  });
  assert.deepEqual(attendanceSummary(records.slice(1)), {
    totalClasses: 2,
    classesAttended: 1,
    attendancePercentage: 50,
  });
});

test("attendance and semester inputs reject invalid dates and ranges", () => {
  assert.equal(attendanceSchema.safeParse({
    classDate: "2025-02-29",
    attended: true,
  }).success, false);
  assert.equal(semesterSchema.safeParse({
    name: "Fall",
    startDate: "2025-09-01",
    endDate: "2025-08-31",
  }).success, false);
});

test("assessment status is derived from marks and completed values are numeric", () => {
  assert.equal(assessmentStatus({ marksObtained: null }), "upcoming");
  assert.equal(assessmentStatus({ marksObtained: "18.50" }), "completed");
  assert.deepEqual(serializeAssessment({
    id: "assessment-id",
    marksObtained: "18.50",
    maxMarks: "20.00",
  }), {
    id: "assessment-id",
    marksObtained: 18.5,
    maxMarks: 20,
    status: "completed",
    percentage: 92.5,
  });
});

test("assessment validation requires a complete valid marks pair", () => {
  const base = { name: "Quiz 1", type: "quiz" };
  assert.equal(assessmentCreateSchema.safeParse(base).success, true);
  assert.equal(assessmentCreateSchema.safeParse({
    ...base,
    marksObtained: 21,
    maxMarks: 20,
  }).success, false);
  assert.equal(assessmentUpdateSchema.safeParse({
    marksObtained: 8,
  }).success, false);
  assert.equal(assessmentUpdateSchema.safeParse({
    marksObtained: 8,
    maxMarks: 10,
  }).success, true);
});

test("resource links must use HTTP or HTTPS", () => {
  assert.equal(resourceSchema.safeParse({
    title: "Textbook",
    url: "javascript:alert(1)",
  }).success, false);
  assert.equal(resourceSchema.safeParse({
    title: "Textbook",
    url: "https://example.com/book",
  }).success, true);
});
