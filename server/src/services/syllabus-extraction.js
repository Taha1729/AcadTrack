import { GoogleGenAI } from "@google/genai";
import { syllabusExtractionSchema } from "../lib/validation.js";

const extractionPrompt = `Extract only the course description (if present), syllabus units or modules, topics within each unit, and subtopics within each topic from this PDF.
Return JSON with exactly this shape:
{"courseDescription": string or null, "units": [{"title": string, "topics": [{"title": string, "subtopics": [{"title": string}]}]}]}
Do not include assessments, dates, tasks, deadlines, events, reminders, or any other fields. Do not invent missing information.`;

let client;

export function parseSyllabusModelOutput(text) {
  let content;
  try {
    content = JSON.parse(text);
  } catch {
    const error = new Error("Gemini returned malformed syllabus JSON.");
    error.status = 502;
    throw error;
  }

  const result = syllabusExtractionSchema.safeParse(content);
  if (!result.success) {
    const error = new Error("Gemini returned syllabus data that did not match the required format.");
    error.status = 502;
    error.details = result.error.issues.map(({ path, message }) => ({
      path: path.join("."),
      message,
    }));
    throw error;
  }
  return result.data;
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error("Syllabus extraction is not configured on the server.");
    error.status = 503;
    throw error;
  }
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

export async function extractSyllabus(buffer) {
  const model = process.env.GEMINI_MODEL?.trim();
  if (!model) {
    const error = new Error("GEMINI_MODEL must be configured on the server.");
    error.status = 503;
    throw error;
  }

  const response = await getClient().models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          mimeType: "application/pdf",
          data: buffer.toString("base64"),
        },
      },
      { text: extractionPrompt },
    ],
    config: { responseMimeType: "application/json" },
  });

  return parseSyllabusModelOutput(response.text ?? "");
}
