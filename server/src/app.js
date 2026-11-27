import "dotenv/config";
import cors from "cors";
import express from "express";
import { errorHandler } from "./lib/errors.js";
import { createAcademicRouter } from "./routes/academic.js";
import { createSyllabusRouter } from "./routes/syllabus.js";

const allowedOrigins = new Set([
  "http://localhost:5173",
  ...(process.env.FRONTEND_ORIGIN ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);

export function createApp({ db }) {
  const app = express();
  app.set("trust proxy", 1);

  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      const error = new Error("Origin is not allowed by CORS.");
      error.status = 403;
      callback(error);
    },
  }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/api", createAcademicRouter(db));
  app.use("/api", createSyllabusRouter(db));
  app.use((_request, response) => {
    response.status(404).json({ error: "API route not found." });
  });
  app.use(errorHandler);
  return app;
}
