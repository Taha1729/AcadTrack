import { Router } from "express";
import {
  assessmentCreateSchema,
  assessmentUpdateSchema,
  attendanceSchema,
  assertUuid,
  courseSchema,
  courseUpdateSchema,
  parseDate,
  parseRequest,
  resourceSchema,
  resourceUpdateSchema,
  semesterSchema,
  semesterUpdateSchema,
} from "../lib/validation.js";
import { attendanceSummary, serializeAssessment } from "../lib/domain.js";
import { asyncRoute, notFound } from "../lib/errors.js";

function dateString(date) {
  return date.toISOString().slice(0, 10);
}

function validateSemesterDates(startDate, endDate) {
  if (dateString(startDate) > dateString(endDate)) {
    const error = new Error("End date must be on or after the start date.");
    error.status = 400;
    throw error;
  }
}

async function requireCourse(db, courseId) {
  assertUuid(courseId, "Course ID");
  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course) throw notFound("Course not found.");
  return course;
}

function withAttendanceSummary(course) {
  const { attendance, ...rest } = course;
  return {
    ...rest,
    ...attendanceSummary(attendance),
  };
}

export function createAcademicRouter(db) {
  const router = Router();

  router.get("/dashboard", asyncRoute(async (_request, response) => {
    const semester = await db.semester.findFirst({
      where: { isActive: true },
      include: {
        courses: {
          orderBy: { name: "asc" },
          include: { attendance: { select: { attended: true } } },
        },
      },
    });

    response.json({
      activeSemester: semester
        ? {
          ...semester,
          courses: semester.courses.map(withAttendanceSummary),
        }
        : null,
    });
  }));

  router.get("/semesters", asyncRoute(async (_request, response) => {
    const semesters = await db.semester.findMany({
      orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
      include: { _count: { select: { courses: true } } },
    });
    response.json(semesters);
  }));

  router.post("/semesters", asyncRoute(async (request, response) => {
    const input = parseRequest(semesterSchema, request.body);
    const semester = await db.semester.create({
      data: {
        ...input,
        startDate: parseDate(input.startDate),
        endDate: parseDate(input.endDate),
      },
    });
    response.status(201).json(semester);
  }));

  router.patch("/semesters/:semesterId", asyncRoute(async (request, response) => {
    const { semesterId } = request.params;
    assertUuid(semesterId, "Semester ID");
    const input = parseRequest(semesterUpdateSchema, request.body);
    const existing = await db.semester.findUnique({ where: { id: semesterId } });
    if (!existing) throw notFound("Semester not found.");

    const startDate = input.startDate ? parseDate(input.startDate) : existing.startDate;
    const endDate = input.endDate ? parseDate(input.endDate) : existing.endDate;
    validateSemesterDates(startDate, endDate);

    const semester = await db.semester.update({
      where: { id: semesterId },
      data: {
        ...input,
        ...(input.startDate ? { startDate } : {}),
        ...(input.endDate ? { endDate } : {}),
      },
    });
    response.json(semester);
  }));

  router.patch("/semesters/:semesterId/activate", asyncRoute(async (request, response) => {
    const { semesterId } = request.params;
    assertUuid(semesterId, "Semester ID");
    const semester = await db.$transaction(async (transaction) => {
      await transaction.semester.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
      return transaction.semester.update({
        where: { id: semesterId },
        data: { isActive: true },
      });
    });
    response.json(semester);
  }));

  router.get("/semesters/:semesterId/courses", asyncRoute(async (request, response) => {
    const { semesterId } = request.params;
    assertUuid(semesterId, "Semester ID");
    const courses = await db.course.findMany({
      where: { semesterId },
      orderBy: { name: "asc" },
      include: { attendance: { select: { attended: true } } },
    });
    response.json(courses.map(withAttendanceSummary));
  }));

  router.post("/semesters/:semesterId/courses", asyncRoute(async (request, response) => {
    const { semesterId } = request.params;
    assertUuid(semesterId, "Semester ID");
    const semester = await db.semester.findUnique({ where: { id: semesterId } });
    if (!semester) throw notFound("Semester not found.");
    const input = parseRequest(courseSchema, request.body);
    const course = await db.course.create({ data: { ...input, semesterId } });
    response.status(201).json(withAttendanceSummary({ ...course, attendance: [] }));
  }));

  router.get("/courses/:courseId", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const course = await db.course.findUnique({
      where: { id: courseId },
      include: {
        semester: true,
        attendance: { orderBy: [{ classDate: "desc" }, { createdAt: "desc" }] },
        assessments: { orderBy: [{ createdAt: "desc" }, { id: "asc" }] },
        resources: { orderBy: [{ createdAt: "desc" }, { id: "asc" }] },
        syllabus: {
          include: {
            units: {
              orderBy: [{ position: "asc" }, { id: "asc" }],
              include: {
                topics: {
                  orderBy: [{ position: "asc" }, { id: "asc" }],
                  include: {
                    subtopics: { orderBy: [{ position: "asc" }, { id: "asc" }] },
                  },
                },
              },
            },
          },
        },
      },
    });
    const { attendance, assessments, ...rest } = course;
    response.json({
      ...rest,
      ...attendanceSummary(attendance),
      attendance,
      assessments: assessments.map(serializeAssessment),
    });
  }));

  router.patch("/courses/:courseId", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const input = parseRequest(courseUpdateSchema, request.body);
    const course = await db.course.update({ where: { id: courseId }, data: input });
    response.json(course);
  }));

  router.delete("/courses/:courseId", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    await db.course.delete({ where: { id: courseId } });
    response.status(204).end();
  }));

  router.get("/courses/:courseId/attendance", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const records = await db.attendanceRecord.findMany({
      where: { courseId },
      orderBy: [{ classDate: "desc" }, { createdAt: "desc" }],
    });
    response.json({ records, ...attendanceSummary(records) });
  }));

  router.post("/courses/:courseId/attendance", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const input = parseRequest(attendanceSchema, request.body);
    const record = await db.attendanceRecord.create({
      data: { ...input, classDate: parseDate(input.classDate), courseId },
    });
    response.status(201).json(record);
  }));

  router.patch("/attendance/:recordId", asyncRoute(async (request, response) => {
    const { recordId } = request.params;
    assertUuid(recordId, "Attendance ID");
    const input = parseRequest(attendanceSchema.partial().strict(), request.body);
    if (!Object.keys(input).length) {
      const error = new Error("Provide a class date or attendance status to update.");
      error.status = 400;
      throw error;
    }
    const record = await db.attendanceRecord.update({
      where: { id: recordId },
      data: {
        ...input,
        ...(input.classDate ? { classDate: parseDate(input.classDate) } : {}),
      },
    });
    response.json(record);
  }));

  router.delete("/attendance/:recordId", asyncRoute(async (request, response) => {
    const { recordId } = request.params;
    assertUuid(recordId, "Attendance ID");
    await db.attendanceRecord.delete({ where: { id: recordId } });
    response.status(204).end();
  }));

  router.get("/courses/:courseId/assessments", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const assessments = await db.assessment.findMany({
      where: { courseId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    response.json(assessments.map(serializeAssessment));
  }));

  router.post("/courses/:courseId/assessments", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const input = parseRequest(assessmentCreateSchema, request.body);
    const assessment = await db.assessment.create({
      data: { ...input, courseId },
    });
    response.status(201).json(serializeAssessment(assessment));
  }));

  router.patch("/assessments/:assessmentId", asyncRoute(async (request, response) => {
    const { assessmentId } = request.params;
    assertUuid(assessmentId, "Assessment ID");
    const input = parseRequest(assessmentUpdateSchema, request.body);
    const assessment = await db.assessment.update({
      where: { id: assessmentId },
      data: input,
    });
    response.json(serializeAssessment(assessment));
  }));

  router.delete("/assessments/:assessmentId", asyncRoute(async (request, response) => {
    const { assessmentId } = request.params;
    assertUuid(assessmentId, "Assessment ID");
    await db.assessment.delete({ where: { id: assessmentId } });
    response.status(204).end();
  }));

  router.get("/courses/:courseId/resources", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const resources = await db.courseResource.findMany({
      where: { courseId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    response.json(resources);
  }));

  router.post("/courses/:courseId/resources", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    await requireCourse(db, courseId);
    const input = parseRequest(resourceSchema, request.body);
    const resource = await db.courseResource.create({
      data: { ...input, courseId },
    });
    response.status(201).json(resource);
  }));

  router.patch("/resources/:resourceId", asyncRoute(async (request, response) => {
    const { resourceId } = request.params;
    assertUuid(resourceId, "Resource ID");
    const input = parseRequest(resourceUpdateSchema, request.body);
    const resource = await db.courseResource.update({
      where: { id: resourceId },
      data: input,
    });
    response.json(resource);
  }));

  router.delete("/resources/:resourceId", asyncRoute(async (request, response) => {
    const { resourceId } = request.params;
    assertUuid(resourceId, "Resource ID");
    await db.courseResource.delete({ where: { id: resourceId } });
    response.status(204).end();
  }));

  return router;
}
