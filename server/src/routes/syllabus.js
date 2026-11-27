import { Router } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { asyncRoute, notFound } from "../lib/errors.js";
import { assertUuid, parseRequest, syllabusSchema } from "../lib/validation.js";
import { extractSyllabus } from "../services/syllabus-extraction.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(_request, file, callback) {
    if (file.mimetype !== "application/pdf") {
      const error = new Error("Upload a PDF file.");
      error.status = 400;
      callback(error);
      return;
    }
    callback(null, true);
  },
});

const extractionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many syllabus extraction requests. Try again later." },
});

function includeSyllabusTree() {
  return {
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
  };
}

export function createSyllabusRouter(db) {
  const router = Router();

  router.param("courseId", (request, _response, next, courseId) => {
    try {
      assertUuid(courseId, "Course ID");
      next();
    } catch (error) {
      next(error);
    }
  });

  const requireCourse = asyncRoute(async (request, _response, next) => {
    const course = await db.course.findUnique({ where: { id: request.params.courseId } });
    if (!course) throw notFound("Course not found.");
    next();
  });

  router.get("/courses/:courseId/syllabus", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) throw notFound("Course not found.");
    const syllabus = await db.courseSyllabus.findUnique({
      where: { courseId },
      include: includeSyllabusTree(),
    });
    response.json(syllabus ?? { courseDescription: null, units: [] });
  }));

  router.put("/courses/:courseId/syllabus", asyncRoute(async (request, response) => {
    const { courseId } = request.params;
    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) throw notFound("Course not found.");
    const syllabus = parseRequest(syllabusSchema, request.body);

    await db.$transaction(async (transaction) => {
      const saved = await transaction.courseSyllabus.upsert({
        where: { courseId },
        create: { courseId, courseDescription: syllabus.courseDescription },
        update: { courseDescription: syllabus.courseDescription },
        select: { id: true },
      });
      await transaction.syllabusUnit.deleteMany({ where: { syllabusId: saved.id } });
      for (const [unitPosition, unit] of syllabus.units.entries()) {
        await transaction.syllabusUnit.create({
          data: {
            syllabusId: saved.id,
            title: unit.title,
            position: unitPosition,
            topics: {
              create: unit.topics.map((topic, topicPosition) => ({
                title: topic.title,
                position: topicPosition,
                subtopics: {
                  create: topic.subtopics.map((subtopic, subtopicPosition) => ({
                    title: subtopic.title,
                    position: subtopicPosition,
                  })),
                },
              })),
            },
          },
        });
      }
    });

    const savedSyllabus = await db.courseSyllabus.findUnique({
      where: { courseId },
      include: includeSyllabusTree(),
    });
    response.json(savedSyllabus);
  }));

  router.post(
    "/courses/:courseId/syllabus/extract",
    requireCourse,
    extractionLimiter,
    upload.single("file"),
    asyncRoute(async (request, response) => {
      const { courseId } = request.params;
      const file = request.file;
      if (!file || file.buffer.length < 5 || file.buffer.subarray(0, 5).toString() !== "%PDF-") {
        const error = new Error("The uploaded file does not appear to be a valid PDF.");
        error.status = 400;
        throw error;
      }
      response.json(await extractSyllabus(file.buffer));
    }),
  );

  return router;
}
