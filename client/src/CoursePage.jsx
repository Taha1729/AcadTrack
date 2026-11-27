import { useEffect, useState } from "react";
import { api, dateInputValue, formatDate, syllabusDraftFrom } from "./api.js";
import SyllabusEditor from "./components/SyllabusEditor.jsx";

function localToday() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function AttendanceRow({ record, disabled, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [classDate, setClassDate] = useState(dateInputValue(record.classDate));
  const [attended, setAttended] = useState(record.attended);

  useEffect(() => {
    setClassDate(dateInputValue(record.classDate));
    setAttended(record.attended);
  }, [record]);

  async function submit(event) {
    event.preventDefault();
    await onSave(record.id, { classDate, attended });
    setEditing(false);
  }

  if (editing) {
    return (
      <form className="record-row record-edit" onSubmit={submit}>
        <label className="field">
          Class date
          <input
            type="date"
            required
            value={classDate}
            onChange={(event) => setClassDate(event.target.value)}
          />
        </label>
        <label className="check-field">
          <input
            type="checkbox"
            checked={attended}
            onChange={(event) => setAttended(event.target.checked)}
          />
          Attended
        </label>
        <div className="inline-actions">
          <button className="button button-small" disabled={disabled}>Save</button>
          <button className="text-button" type="button" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="record-row">
      <div>
        <strong>{formatDate(record.classDate)}</strong>
        <span className={record.attended ? "status-pill status-active" : "status-pill status-absent"}>
          {record.attended ? "Attended" : "Absent"}
        </span>
      </div>
      <div className="inline-actions">
        <button className="text-button" type="button" onClick={() => setEditing(true)}>Edit</button>
        <button
          className="text-button danger-text"
          type="button"
          disabled={disabled}
          onClick={() => onDelete(record.id)}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function AssessmentCard({ assessment, disabled, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(assessment.name);
  const [type, setType] = useState(assessment.type);
  const [marks, setMarks] = useState(assessment.marksObtained ?? "");
  const [maximum, setMaximum] = useState(assessment.maxMarks ?? "");

  useEffect(() => {
    setName(assessment.name);
    setType(assessment.type);
    setMarks(assessment.marksObtained ?? "");
    setMaximum(assessment.maxMarks ?? "");
  }, [assessment]);

  async function submit(event) {
    event.preventDefault();
    await onSave(assessment.id, {
      name,
      type,
      marksObtained: marks === "" ? null : Number(marks),
      maxMarks: maximum === "" ? null : Number(maximum),
    });
    setEditing(false);
  }

  return (
    <article className="list-card">
      {editing ? (
        <form className="stack-form" onSubmit={submit}>
          <div className="form-grid two-columns">
            <label className="field">
              Assessment
              <input required value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="field">
              Type
              <input required value={type} onChange={(event) => setType(event.target.value)} />
            </label>
          </div>
          <div className="form-grid two-columns">
            <label className="field">
              Marks obtained
              <input
                type="number"
                min="0"
                step="0.01"
                value={marks}
                onChange={(event) => setMarks(event.target.value)}
              />
            </label>
            <label className="field">
              Maximum marks
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={maximum}
                onChange={(event) => setMaximum(event.target.value)}
              />
            </label>
          </div>
          <p className="field-hint">Leave both marks fields blank to keep this assessment upcoming.</p>
          <div className="form-actions">
            <button className="button button-small" disabled={disabled}>Save assessment</button>
            <button className="text-button" type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="record-row">
          <div className="assessment-info">
            <strong>{assessment.name}</strong>
            <span className="status-pill">{assessment.type}</span>
            {assessment.status === "completed" ? (
              <span className="muted">
                {assessment.marksObtained} / {assessment.maxMarks}
                {" · "}{assessment.percentage.toFixed(1)}%
              </span>
            ) : (
              <span className="muted">Upcoming</span>
            )}
          </div>
          <div className="inline-actions">
            <button className="text-button" type="button" onClick={() => setEditing(true)}>Edit</button>
            <button
              className="text-button danger-text"
              type="button"
              disabled={disabled}
              onClick={() => onDelete(assessment.id)}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function ResourceCard({ resource, disabled, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(resource);

  useEffect(() => setForm(resource), [resource]);

  function update(key, value) {
    setForm({ ...form, [key]: value });
  }

  async function submit(event) {
    event.preventDefault();
    await onSave(resource.id, {
      ...form,
      author: form.author || null,
      url: form.url || null,
      description: form.description || null,
    });
    setEditing(false);
  }

  return (
    <article className="list-card">
      {editing ? (
        <form className="stack-form" onSubmit={submit}>
          <div className="form-grid two-columns">
            <label className="field">
              Title
              <input required maxLength="200" value={form.title} onChange={(event) => update("title", event.target.value)} />
            </label>
            <label className="field">
              Resource type
              <select value={form.resourceType} onChange={(event) => update("resourceType", event.target.value)}>
                <option value="book">Book</option>
                <option value="website">Website</option>
                <option value="reference">Reference</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>
          <div className="form-grid two-columns">
            <label className="field">
              Author / creator
              <input value={form.author ?? ""} onChange={(event) => update("author", event.target.value)} />
            </label>
            <label className="field">
              URL
              <input type="url" value={form.url ?? ""} onChange={(event) => update("url", event.target.value)} />
            </label>
          </div>
          <label className="field">
            Description
            <textarea rows="2" value={form.description ?? ""} onChange={(event) => update("description", event.target.value)} />
          </label>
          <div className="form-actions">
            <button className="button button-small" disabled={disabled}>Save resource</button>
            <button className="text-button" type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="record-row">
          <div className="resource-info">
            <strong>{resource.title}</strong>
            <span className="status-pill">{resource.resourceType}</span>
            {resource.author && <span className="muted">{resource.author}</span>}
            {resource.description && <p>{resource.description}</p>}
            {resource.url && (
              <a href={resource.url} target="_blank" rel="noreferrer">Open resource ↗</a>
            )}
          </div>
          <div className="inline-actions">
            <button className="text-button" type="button" onClick={() => setEditing(true)}>Edit</button>
            <button
              className="text-button danger-text"
              type="button"
              disabled={disabled}
              onClick={() => onDelete(resource.id)}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function CoursePage({ courseId, onBack }) {
  const [course, setCourse] = useState(null);
  const [syllabusDraft, setSyllabusDraft] = useState(syllabusDraftFrom());
  const [editingSyllabus, setEditingSyllabus] = useState(false);
  const [reviewingExtraction, setReviewingExtraction] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState(localToday);
  const [attended, setAttended] = useState(true);
  const [assessmentForm, setAssessmentForm] = useState({ name: "", type: "assignment" });
  const [resourceForm, setResourceForm] = useState({
    title: "",
    resourceType: "book",
    author: "",
    url: "",
    description: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadCourse() {
    const result = await api(`/courses/${courseId}`);
    setCourse(result);
    setSyllabusDraft(syllabusDraftFrom(result.syllabus));
  }

  useEffect(() => {
    let cancelled = false;
    api(`/courses/${courseId}`)
      .then((result) => {
        if (!cancelled) {
          setCourse(result);
          setSyllabusDraft(syllabusDraftFrom(result.syllabus));
        }
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  async function runAction(action, successMessage) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await action();
      await loadCourse();
      setNotice(successMessage);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function addAttendance(event) {
    event.preventDefault();
    await runAction(async () => {
      await api(`/courses/${courseId}/attendance`, {
        method: "POST",
        body: { classDate: attendanceDate, attended },
      });
    }, "Attendance recorded.");
  }

  async function saveAttendance(recordId, body) {
    await runAction(async () => {
      await api(`/attendance/${recordId}`, { method: "PATCH", body });
    }, "Attendance updated.");
  }

  async function deleteAttendance(recordId) {
    if (!window.confirm("Delete this class record?")) return;
    await runAction(async () => {
      await api(`/attendance/${recordId}`, { method: "DELETE" });
    }, "Attendance record deleted.");
  }

  async function addAssessment(event) {
    event.preventDefault();
    await runAction(async () => {
      await api(`/courses/${courseId}/assessments`, {
        method: "POST",
        body: assessmentForm,
      });
      setAssessmentForm({ name: "", type: "assignment" });
    }, "Assessment added to Upcoming.");
  }

  async function saveAssessment(assessmentId, body) {
    await runAction(async () => {
      await api(`/assessments/${assessmentId}`, { method: "PATCH", body });
    }, "Assessment updated.");
  }

  async function deleteAssessment(assessmentId) {
    if (!window.confirm("Delete this assessment and its marks?")) return;
    await runAction(async () => {
      await api(`/assessments/${assessmentId}`, { method: "DELETE" });
    }, "Assessment deleted.");
  }

  async function addResource(event) {
    event.preventDefault();
    await runAction(async () => {
      await api(`/courses/${courseId}/resources`, {
        method: "POST",
        body: {
          ...resourceForm,
          author: resourceForm.author || null,
          url: resourceForm.url || null,
          description: resourceForm.description || null,
        },
      });
      setResourceForm({
        title: "",
        resourceType: "book",
        author: "",
        url: "",
        description: "",
      });
    }, "Resource added.");
  }

  async function saveResource(resourceId, body) {
    await runAction(async () => {
      await api(`/resources/${resourceId}`, { method: "PATCH", body });
    }, "Resource updated.");
  }

  async function deleteResource(resourceId) {
    if (!window.confirm("Delete this resource?")) return;
    await runAction(async () => {
      await api(`/resources/${resourceId}`, { method: "DELETE" });
    }, "Resource deleted.");
  }

  async function saveSyllabus(event) {
    event.preventDefault();
    await runAction(async () => {
      await api(`/courses/${courseId}/syllabus`, {
        method: "PUT",
        body: syllabusDraft,
      });
      setEditingSyllabus(false);
      setReviewingExtraction(false);
    }, "Syllabus saved.");
  }

  async function extractSyllabus(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const preview = await api(`/courses/${courseId}/syllabus/extract`, {
        method: "POST",
        body: formData,
      });
      setSyllabusDraft(syllabusDraftFrom(preview));
      setEditingSyllabus(true);
      setReviewingExtraction(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  if (!course) {
    return (
      <section className="course-page">
        <button className="text-button back-button" type="button" onClick={onBack}>
          ← All courses
        </button>
        {error ? <div className="notice notice-error">{error}</div> : <p className="muted">Loading course…</p>}
      </section>
    );
  }

  const completedAssessments = course.assessments.filter(({ status }) => status === "completed");
  const upcomingAssessments = course.assessments.filter(({ status }) => status === "upcoming");

  return (
    <section className="course-page">
      <button className="text-button back-button" type="button" onClick={onBack}>
        ← {course.semester.name}
      </button>
      <header className="course-heading">
        <div>
          <p className="eyebrow">COURSE DETAILS</p>
          <h1>{course.name}</h1>
          <p className="muted">
            {[course.code, course.credits != null ? `${course.credits} credits` : null]
              .filter(Boolean).join(" · ") || "Keep your course records in one place."}
          </p>
        </div>
      </header>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}

      <section className="panel content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ATTENDANCE</p>
            <h2>Every class counts</h2>
          </div>
          <div className="attendance-summary">
            <strong>{course.totalClasses ? `${course.attendancePercentage.toFixed(1)}%` : "—"}</strong>
            <span>{course.classesAttended} / {course.totalClasses} attended</span>
          </div>
        </div>
        <form className="attendance-form" onSubmit={addAttendance}>
          <label className="field">
            Class date
            <input
              type="date"
              required
              value={attendanceDate}
              onChange={(event) => setAttendanceDate(event.target.value)}
            />
          </label>
          <label className="check-field">
            <input
              type="checkbox"
              checked={attended}
              onChange={(event) => setAttended(event.target.checked)}
            />
            Attended
          </label>
          <button className="button" disabled={busy}>Record class</button>
        </form>
        {course.attendance.length ? (
          <div className="record-list">
            {course.attendance.map((record) => (
              <AttendanceRow
                key={record.id}
                record={record}
                disabled={busy}
                onSave={saveAttendance}
                onDelete={deleteAttendance}
              />
            ))}
          </div>
        ) : (
          <p className="muted">No classes recorded yet.</p>
        )}
      </section>

      <section className="panel content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ASSESSMENTS</p>
            <h2>Upcoming and completed</h2>
          </div>
        </div>
        <form className="form-grid three-columns" onSubmit={addAssessment}>
          <label className="field">
            Assessment name
            <input
              required
              value={assessmentForm.name}
              onChange={(event) => setAssessmentForm({
                ...assessmentForm,
                name: event.target.value,
              })}
              placeholder="e.g. Lab report"
            />
          </label>
          <label className="field">
            Type
            <input
              required
              value={assessmentForm.type}
              onChange={(event) => setAssessmentForm({
                ...assessmentForm,
                type: event.target.value,
              })}
              placeholder="quiz, assignment…"
            />
          </label>
          <div className="form-actions align-end">
            <button className="button" disabled={busy}>Add assessment</button>
          </div>
        </form>
        <div className="two-panels">
          <div>
            <h3 className="subheading">Upcoming <span>{upcomingAssessments.length}</span></h3>
            {upcomingAssessments.length ? (
              <div className="record-list">
                {upcomingAssessments.map((assessment) => (
                  <AssessmentCard
                    key={assessment.id}
                    assessment={assessment}
                    disabled={busy}
                    onSave={saveAssessment}
                    onDelete={deleteAssessment}
                  />
                ))}
              </div>
            ) : <p className="muted">Nothing upcoming.</p>}
          </div>
          <div>
            <h3 className="subheading">Completed <span>{completedAssessments.length}</span></h3>
            {completedAssessments.length ? (
              <div className="record-list">
                {completedAssessments.map((assessment) => (
                  <AssessmentCard
                    key={assessment.id}
                    assessment={assessment}
                    disabled={busy}
                    onSave={saveAssessment}
                    onDelete={deleteAssessment}
                  />
                ))}
              </div>
            ) : <p className="muted">Marks you enter will appear here.</p>}
          </div>
        </div>
      </section>

      <section className="panel content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">COURSE RESOURCES</p>
            <h2>Books and references</h2>
          </div>
        </div>
        <form className="stack-form resource-form" onSubmit={addResource}>
          <div className="form-grid two-columns">
            <label className="field">
              Title
              <input
                required
                maxLength="200"
                value={resourceForm.title}
                onChange={(event) => setResourceForm({
                  ...resourceForm,
                  title: event.target.value,
                })}
              />
            </label>
            <label className="field">
              Resource type
              <select
                value={resourceForm.resourceType}
                onChange={(event) => setResourceForm({
                  ...resourceForm,
                  resourceType: event.target.value,
                })}
              >
                <option value="book">Book</option>
                <option value="website">Website</option>
                <option value="reference">Reference</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>
          <div className="form-grid two-columns">
            <label className="field">
              Author / creator
              <input
                value={resourceForm.author}
                onChange={(event) => setResourceForm({
                  ...resourceForm,
                  author: event.target.value,
                })}
              />
            </label>
            <label className="field">
              URL
              <input
                type="url"
                value={resourceForm.url}
                onChange={(event) => setResourceForm({
                  ...resourceForm,
                  url: event.target.value,
                })}
              />
            </label>
          </div>
          <label className="field">
            Short description
            <textarea
              rows="2"
              value={resourceForm.description}
              onChange={(event) => setResourceForm({
                ...resourceForm,
                description: event.target.value,
              })}
            />
          </label>
          <div className="form-actions">
            <button className="button" disabled={busy}>Add resource</button>
          </div>
        </form>
        {course.resources.length ? (
          <div className="record-list resource-list">
            {course.resources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                disabled={busy}
                onSave={saveResource}
                onDelete={deleteResource}
              />
            ))}
          </div>
        ) : (
          <p className="muted">No course resources added yet.</p>
        )}
      </section>

      <section className="panel content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SYLLABUS</p>
            <h2>Course outline</h2>
          </div>
          {!editingSyllabus && (
            <div className="inline-actions">
              <label className={`button button-secondary file-button ${busy ? "disabled" : ""}`}>
                {busy ? "Working…" : "Extract from PDF"}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={busy}
                  onChange={extractSyllabus}
                />
              </label>
              <button
                className="button button-small"
                type="button"
                onClick={() => {
                  setSyllabusDraft(syllabusDraftFrom(course.syllabus));
                  setReviewingExtraction(false);
                  setEditingSyllabus(true);
                }}
              >
                Edit syllabus
              </button>
            </div>
          )}
        </div>

        {editingSyllabus ? (
          <form onSubmit={saveSyllabus}>
            {reviewingExtraction && (
              <div className="notice notice-info">
                Review and edit the extracted outline. Nothing is saved until you choose Save syllabus.
              </div>
            )}
            <SyllabusEditor
              value={syllabusDraft}
              onChange={setSyllabusDraft}
              disabled={busy}
            />
            <div className="form-actions">
              <button className="button" disabled={busy}>
                {reviewingExtraction ? "Save reviewed syllabus" : "Save syllabus"}
              </button>
              <button
                className="text-button"
                type="button"
                disabled={busy}
                onClick={() => {
                  setSyllabusDraft(syllabusDraftFrom(course.syllabus));
                  setEditingSyllabus(false);
                  setReviewingExtraction(false);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : course.syllabus ? (
          <div className="syllabus-display">
            {course.syllabus.courseDescription && (
              <p className="syllabus-description">{course.syllabus.courseDescription}</p>
            )}
            {course.syllabus.units.length ? course.syllabus.units.map((unit) => (
              <article className="syllabus-unit" key={unit.id}>
                <h3>{unit.title}</h3>
                <ul>
                  {unit.topics.map((topic) => (
                    <li key={topic.id}>
                      {topic.title}
                      {topic.subtopics.length > 0 && (
                        <ul>
                          {topic.subtopics.map((subtopic) => (
                            <li key={subtopic.id}>{subtopic.title}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </article>
            )) : <p className="muted">No units added yet.</p>}
          </div>
        ) : (
          <p className="muted">Add an outline manually or extract one from a PDF syllabus.</p>
        )}
        <p className="field-hint">PDFs are processed temporarily and are not retained.</p>
      </section>
    </section>
  );
}
