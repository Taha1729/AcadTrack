import { z } from "zod";

const dateOnly = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}, "Expected a valid date in YYYY-MM-DD format.");

const optionalText = (max = 500) => z.string().trim().max(max).nullable().optional();
const nonEmptyText = (max = 200) => z.string().trim().min(1).max(max);
const httpUrl = z.string().trim().url().max(2048).refine((value) => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}, "URL must use HTTP or HTTPS.");

const semesterFields = z.object({
  name: nonEmptyText(100),
  startDate: dateOnly,
  endDate: dateOnly,
}).strict();

export const semesterSchema = semesterFields.refine((value) => value.startDate <= value.endDate, {
  message: "End date must be on or after the start date.",
  path: ["endDate"],
});

export const semesterUpdateSchema = semesterFields.partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

const courseFields = z.object({
  name: nonEmptyText(160),
  code: optionalText(40),
  credits: z.number().int().min(0).max(100).nullable().optional(),
}).strict();

export const courseSchema = courseFields;

export const courseUpdateSchema = courseFields.partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

export const attendanceSchema = z.object({
  classDate: dateOnly,
  attended: z.boolean(),
}).strict();

const assessmentFields = {
  name: nonEmptyText(160),
  type: nonEmptyText(60),
  marksObtained: z.number().finite().min(0).max(999999.99).nullable().optional(),
  maxMarks: z.number().finite().gt(0).max(999999.99).nullable().optional(),
};

function validateMarksPair(value, context) {
  const hasMarks = value.marksObtained !== undefined;
  const hasMaximum = value.maxMarks !== undefined;
  if (hasMarks !== hasMaximum) {
    context.addIssue({
      code: "custom",
      message: "Marks obtained and maximum marks must be supplied together.",
      path: [hasMarks ? "maxMarks" : "marksObtained"],
    });
    return;
  }
  if (hasMarks && ((value.marksObtained === null) !== (value.maxMarks === null))) {
    context.addIssue({
      code: "custom",
      message: "Both marks fields must be null to mark an assessment as upcoming.",
      path: ["marksObtained"],
    });
  }
  if (
    typeof value.marksObtained === "number" &&
    typeof value.maxMarks === "number" &&
    value.marksObtained > value.maxMarks
  ) {
    context.addIssue({
      code: "custom",
      message: "Marks obtained cannot exceed maximum marks.",
      path: ["marksObtained"],
    });
  }
}

export const assessmentCreateSchema = z.object(assessmentFields)
  .strict()
  .superRefine(validateMarksPair);

export const assessmentUpdateSchema = z.object(assessmentFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.")
  .superRefine(validateMarksPair);

const resourceFields = z.object({
  title: nonEmptyText(200),
  resourceType: nonEmptyText(50).default("other"),
  author: optionalText(160),
  url: httpUrl.nullable().optional(),
  description: optionalText(1000),
}).strict();

export const resourceSchema = resourceFields;

export const resourceUpdateSchema = resourceFields.partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

const syllabusSubtopicSchema = z.object({
  title: nonEmptyText(240),
}).strict();

const syllabusTopicSchema = z.object({
  title: nonEmptyText(240),
  subtopics: z.array(syllabusSubtopicSchema).max(100).default([]),
}).strict();

const syllabusUnitSchema = z.object({
  title: nonEmptyText(240),
  topics: z.array(syllabusTopicSchema).max(200).default([]),
}).strict();

export const syllabusSchema = z.object({
  courseDescription: z.string().trim().max(5000).nullable(),
  units: z.array(syllabusUnitSchema).max(100),
}).strict();

export const syllabusExtractionSchema = syllabusSchema;

export function parseRequest(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const error = new Error("Request validation failed.");
    error.status = 400;
    error.details = result.error.issues.map(({ path, message }) => ({
      path: path.join("."),
      message,
    }));
    throw error;
  }
  return result.data;
}

export function parseDate(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

export function assertUuid(value, label) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)) {
    const error = new Error(`${label} must be a valid ID.`);
    error.status = 400;
    throw error;
  }
  return value;
}
