import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { createApp } from "../src/app.js";

async function withServer(db, run) {
  const server = createApp({ db }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test("dashboard returns course-wise attendance without a semester aggregate", async () => {
  const db = {
    semester: {
      findFirst: async () => ({
        id: "00000000-0000-4000-8000-000000000001",
        name: "Autumn",
        courses: [{
          id: "00000000-0000-4000-8000-000000000002",
          name: "Biology",
          attendance: [{ attended: true }, { attended: false }],
        }],
      }),
    },
  };

  await withServer(db, async (origin) => {
    const response = await fetch(`${origin}/api/dashboard`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.activeSemester.courses[0].totalClasses, 2);
    assert.equal(body.activeSemester.courses[0].classesAttended, 1);
    assert.equal(body.activeSemester.courses[0].attendancePercentage, 50);
    assert.equal(Object.hasOwn(body, "attendancePercentage"), false);
  });
});

test("semester creation validates dates before writing", async () => {
  let created;
  const db = {
    semester: {
      create: async ({ data }) => {
        created = data;
        return { id: "semester-id", ...data };
      },
    },
  };

  await withServer(db, async (origin) => {
    const invalid = await fetch(`${origin}/api/semesters`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Autumn",
        startDate: "2026-09-01",
        endDate: "2026-08-31",
      }),
    });
    assert.equal(invalid.status, 400);
    assert.equal(created, undefined);

    const valid = await fetch(`${origin}/api/semesters`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Autumn",
        startDate: "2026-09-01",
        endDate: "2026-12-20",
      }),
    });
    assert.equal(valid.status, 201);
    assert.equal(created.startDate.toISOString(), "2026-09-01T00:00:00.000Z");
  });
});

test("assessment API rejects marks above the maximum", async () => {
  let created = false;
  const db = {
    course: { findUnique: async () => ({ id: "00000000-0000-4000-8000-000000000001" }) },
    assessment: {
      create: async () => {
        created = true;
        return {};
      },
    },
  };

  await withServer(db, async (origin) => {
    const response = await fetch(
      `${origin}/api/courses/00000000-0000-4000-8000-000000000001/assessments`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Quiz",
          type: "quiz",
          marksObtained: 11,
          maxMarks: 10,
        }),
      },
    );
    assert.equal(response.status, 400);
    assert.equal(created, false);
  });
});

test("an upcoming assessment becomes completed after valid marks are entered", async () => {
  const assessmentId = "00000000-0000-4000-8000-000000000003";
  let assessment = {
    id: assessmentId,
    name: "Quiz",
    type: "quiz",
    marksObtained: null,
    maxMarks: null,
  };
  const db = {
    assessment: {
      update: async ({ data }) => {
        assessment = { ...assessment, ...data };
        return assessment;
      },
    },
  };

  await withServer(db, async (origin) => {
    const response = await fetch(`${origin}/api/assessments/${assessmentId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ marksObtained: 18.5, maxMarks: 20 }),
    });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.status, "completed");
    assert.equal(result.percentage, 92.5);
  });
});

test("a course is created under the semester in its route", async () => {
  let created;
  const semesterId = "00000000-0000-4000-8000-000000000001";
  const db = {
    semester: { findUnique: async () => ({ id: semesterId }) },
    course: {
      create: async ({ data }) => {
        created = data;
        return { id: "00000000-0000-4000-8000-000000000002", ...data };
      },
    },
  };

  await withServer(db, async (origin) => {
    const response = await fetch(`${origin}/api/semesters/${semesterId}/courses`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Biology", code: "BIO101" }),
    });
    assert.equal(response.status, 201);
    assert.equal(created.semesterId, semesterId);
  });
});

test("activating a semester clears the prior active semester in one transaction", async () => {
  const operations = [];
  const transaction = {
    semester: {
      updateMany: async (args) => operations.push(["clear", args]),
      update: async (args) => {
        operations.push(["activate", args]);
        return { id: args.where.id, isActive: true };
      },
    },
  };
  const db = { $transaction: async (callback) => callback(transaction) };

  await withServer(db, async (origin) => {
    const response = await fetch(
      `${origin}/api/semesters/00000000-0000-4000-8000-000000000001/activate`,
      { method: "PATCH" },
    );
    assert.equal(response.status, 200);
    assert.equal(operations[0][0], "clear");
    assert.deepEqual(operations[0][1].where, { isActive: true });
    assert.equal(operations[1][0], "activate");
  });
});

test("reviewed syllabus data is persisted as ordered relational content", async () => {
  const writes = [];
  const courseId = "00000000-0000-4000-8000-000000000001";
  const db = {
    course: { findUnique: async () => ({ id: courseId }) },
    $transaction: async (callback) => callback({
      courseSyllabus: {
        upsert: async ({ create }) => {
          writes.push(["syllabus", create]);
          return { id: "00000000-0000-4000-8000-000000000002" };
        },
      },
      syllabusUnit: {
        deleteMany: async (args) => writes.push(["deleteUnits", args]),
        create: async ({ data }) => writes.push(["unit", data]),
      },
    }),
    courseSyllabus: {
      findUnique: async () => ({
        courseDescription: "Reviewed description",
        units: [{ title: "Unit 1", position: 0, topics: [] }],
      }),
    },
  };

  await withServer(db, async (origin) => {
    const response = await fetch(`${origin}/api/courses/${courseId}/syllabus`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        courseDescription: "Reviewed description",
        units: [{
          title: "Unit 1",
          topics: [{
            title: "Topic 1",
            subtopics: [{ title: "Subtopic 1" }],
          }],
        }],
      }),
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.units[0].title, "Unit 1");
    assert.equal(writes[0][0], "syllabus");
    assert.equal(writes[2][1].position, 0);
    assert.equal(writes[2][1].topics.create[0].subtopics.create[0].title, "Subtopic 1");
  });
});

test("PDF upload rejects a spoofed MIME type before extraction", async () => {
  const courseId = "00000000-0000-4000-8000-000000000001";
  const db = { course: { findUnique: async () => ({ id: courseId }) } };

  await withServer(db, async (origin) => {
    const form = new FormData();
    form.append("file", new Blob(["not a PDF"], { type: "application/pdf" }), "syllabus.pdf");
    const response = await fetch(`${origin}/api/courses/${courseId}/syllabus/extract`, {
      method: "POST",
      body: form,
    });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.match(body.error, /valid PDF/);
  });
});

test("multiple classes on one date can be edited and deleted with derived totals", async () => {
  const courseId = "00000000-0000-4000-8000-000000000001";
  const records = [];
  const db = {
    course: { findUnique: async () => ({ id: courseId }) },
    attendanceRecord: {
      create: async ({ data }) => {
        const record = {
          id: `00000000-0000-4000-8000-${String(records.length + 10).padStart(12, "0")}`,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        records.push(record);
        return record;
      },
      findMany: async () => [...records],
      update: async ({ where, data }) => {
        const index = records.findIndex(({ id }) => id === where.id);
        records[index] = { ...records[index], ...data };
        return records[index];
      },
      delete: async ({ where }) => {
        const index = records.findIndex(({ id }) => id === where.id);
        return records.splice(index, 1)[0];
      },
    },
  };

  await withServer(db, async (origin) => {
    const url = `${origin}/api/courses/${courseId}/attendance`;
    const post = (attended) => fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ classDate: "2026-11-27", attended }),
    });
    await post(true);
    await post(false);

    let response = await fetch(url);
    let body = await response.json();
    assert.equal(body.totalClasses, 2);
    assert.equal(body.classesAttended, 1);
    assert.equal(body.records[0].classDate.slice(0, 10), "2026-11-27");

    await fetch(`${origin}/api/attendance/${records[1].id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ attended: true }),
    });
    await fetch(`${origin}/api/attendance/${records[0].id}`, { method: "DELETE" });

    response = await fetch(url);
    body = await response.json();
    assert.equal(body.totalClasses, 1);
    assert.equal(body.classesAttended, 1);
    assert.equal(body.attendancePercentage, 100);
  });
});

test("resource entries can be created, updated and removed", async () => {
  const courseId = "00000000-0000-4000-8000-000000000001";
  const resources = [];
  const db = {
    course: { findUnique: async () => ({ id: courseId }) },
    courseResource: {
      create: async ({ data }) => {
        const resource = {
          id: "00000000-0000-4000-8000-000000000002",
          ...data,
        };
        resources.push(resource);
        return resource;
      },
      update: async ({ where, data }) => {
        const resource = resources.find(({ id }) => id === where.id);
        Object.assign(resource, data);
        return resource;
      },
      delete: async ({ where }) => resources.splice(
        resources.findIndex(({ id }) => id === where.id),
        1,
      )[0],
      findMany: async () => [...resources],
    },
  };

  await withServer(db, async (origin) => {
    const listUrl = `${origin}/api/courses/${courseId}/resources`;
    const created = await fetch(listUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Textbook", resourceType: "book" }),
    });
    const resource = await created.json();
    assert.equal(created.status, 201);

    const updated = await fetch(`${origin}/api/resources/${resource.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Updated textbook" }),
    });
    assert.equal((await updated.json()).title, "Updated textbook");

    const deleted = await fetch(`${origin}/api/resources/${resource.id}`, { method: "DELETE" });
    assert.equal(deleted.status, 204);
    assert.equal((await fetch(listUrl).then((response) => response.json())).length, 0);
  });
});
