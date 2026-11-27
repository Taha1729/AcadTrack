import { useEffect, useState } from "react";
import { api, dateInputValue, formatDate } from "./api.js";

const emptySemester = { name: "", startDate: "", endDate: "" };
const emptyCourse = { name: "", code: "", credits: "" };

function attendanceLabel(course) {
  if (!course.totalClasses) return "No classes recorded";
  return `${course.classesAttended} of ${course.totalClasses} classes attended`;
}

export default function Dashboard({
  semesters,
  activeSemesterId,
  selectedSemesterId,
  onSelectSemester,
  onRefresh,
  onOpenCourse,
}) {
  const [courses, setCourses] = useState([]);
  const [semesterForm, setSemesterForm] = useState(emptySemester);
  const [semesterEditing, setSemesterEditing] = useState(false);
  const [makeActive, setMakeActive] = useState(!activeSemesterId);
  const [courseForm, setCourseForm] = useState(emptyCourse);
  const [editingCourse, setEditingCourse] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const selectedSemester = semesters.find(({ id }) => id === selectedSemesterId);
  const isActive = selectedSemester?.id === activeSemesterId;

  useEffect(() => {
    if (!selectedSemesterId) {
      setCourses([]);
      return;
    }
    let cancelled = false;
    api(`/semesters/${selectedSemesterId}/courses`)
      .then((result) => {
        if (!cancelled) setCourses(result);
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSemesterId, semesters]);

  useEffect(() => {
    setMakeActive(!activeSemesterId);
  }, [activeSemesterId]);

  async function submitSemester(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      let semester;
      if (semesterEditing && selectedSemester) {
        semester = await api(`/semesters/${selectedSemester.id}`, {
          method: "PATCH",
          body: semesterForm,
        });
      } else {
        semester = await api("/semesters", {
          method: "POST",
          body: semesterForm,
        });
        if (makeActive) {
          await api(`/semesters/${semester.id}/activate`, { method: "PATCH" });
        }
      }
      setSemesterForm(emptySemester);
      setSemesterEditing(false);
      await onRefresh(semester.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function beginSemesterEdit() {
    if (!selectedSemester) return;
    setSemesterForm({
      name: selectedSemester.name,
      startDate: dateInputValue(selectedSemester.startDate),
      endDate: dateInputValue(selectedSemester.endDate),
    });
    setSemesterEditing(true);
  }

  async function activateSemester() {
    if (!selectedSemester) return;
    setError("");
    setBusy(true);
    try {
      await api(`/semesters/${selectedSemester.id}/activate`, { method: "PATCH" });
      await onRefresh(selectedSemester.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitCourse(event) {
    event.preventDefault();
    if (!selectedSemester) return;
    setError("");
    setBusy(true);
    try {
      const body = {
        name: courseForm.name,
        code: courseForm.code || null,
        credits: courseForm.credits === "" ? null : Number(courseForm.credits),
      };
      if (editingCourse) {
        await api(`/courses/${editingCourse.id}`, { method: "PATCH", body });
      } else {
        await api(`/semesters/${selectedSemester.id}/courses`, {
          method: "POST",
          body,
        });
      }
      setCourseForm(emptyCourse);
      setEditingCourse(null);
      setCourses(await api(`/semesters/${selectedSemester.id}/courses`));
      await onRefresh(selectedSemester.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteCourse(course) {
    if (!window.confirm(`Delete ${course.name} and its attendance, marks, syllabus and resources?`)) {
      return;
    }
    setError("");
    setBusy(true);
    try {
      await api(`/courses/${course.id}`, { method: "DELETE" });
      setCourses(await api(`/semesters/${selectedSemester.id}/courses`));
      await onRefresh(selectedSemester.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function beginCourseEdit(course) {
    setEditingCourse(course);
    setCourseForm({
      name: course.name,
      code: course.code ?? "",
      credits: course.credits ?? "",
    });
  }

  return (
    <section className="dashboard">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR ACADEMIC OVERVIEW</p>
          <h1>One step at a time.</h1>
          <p className="muted">A simple view of the classes you are working through.</p>
        </div>
      </div>

      {error && <div className="notice notice-error" role="alert">{error}</div>}

      <div className="panel semester-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">SEMESTER</p>
            <h2>{selectedSemester?.name ?? "Create your first semester"}</h2>
          </div>
          {semesters.length > 0 && (
            <label className="field semester-select">
              View semester
              <select
                value={selectedSemesterId ?? ""}
                onChange={(event) => onSelectSemester(event.target.value)}
              >
                {semesters.map((semester) => (
                  <option value={semester.id} key={semester.id}>
                    {semester.name}{semester.isActive ? " · Active" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {selectedSemester && (
          <div className="semester-meta">
            <span>{formatDate(selectedSemester.startDate)} — {formatDate(selectedSemester.endDate)}</span>
            <span className={isActive ? "status-pill status-active" : "status-pill"}>
              {isActive ? "Active semester" : "Historical semester"}
            </span>
            <div className="inline-actions">
              {!isActive && (
                <button
                  className="button button-small button-secondary"
                  disabled={busy}
                  onClick={activateSemester}
                >
                  Make active
                </button>
              )}
              <button
                className="text-button"
                type="button"
                onClick={beginSemesterEdit}
              >
                Edit details
              </button>
            </div>
          </div>
        )}

        <form className="form-grid semester-form" onSubmit={submitSemester}>
          <label className="field">
            Semester name
            <input
              required
              maxLength="100"
              placeholder="e.g. Fall 2026"
              value={semesterForm.name}
              onChange={(event) => setSemesterForm({
                ...semesterForm,
                name: event.target.value,
              })}
            />
          </label>
          <label className="field">
            Start date
            <input
              required
              type="date"
              value={semesterForm.startDate}
              onChange={(event) => setSemesterForm({
                ...semesterForm,
                startDate: event.target.value,
              })}
            />
          </label>
          <label className="field">
            End date
            <input
              required
              type="date"
              value={semesterForm.endDate}
              onChange={(event) => setSemesterForm({
                ...semesterForm,
                endDate: event.target.value,
              })}
            />
          </label>
          {!semesterEditing && (
            <label className="check-field">
              <input
                type="checkbox"
                checked={makeActive}
                onChange={(event) => setMakeActive(event.target.checked)}
              />
              Make this the active semester
            </label>
          )}
          <div className="form-actions">
            <button className="button" type="submit" disabled={busy}>
              {semesterEditing ? "Save semester" : "Add semester"}
            </button>
            {semesterEditing && (
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setSemesterEditing(false);
                  setSemesterForm(emptySemester);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="section-heading">
        <div>
          <p className="eyebrow">COURSES</p>
          <h2>{selectedSemester ? `Courses in ${selectedSemester.name}` : "Your course list"}</h2>
        </div>
        {selectedSemester && (
          <span className="muted">{courses.length} {courses.length === 1 ? "course" : "courses"}</span>
        )}
      </div>

      {!selectedSemester ? (
        <div className="empty-state panel">
          <span className="empty-icon" aria-hidden="true">＋</span>
          <h2>Your semesters start here</h2>
          <p>Create a semester above, then add its courses.</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="empty-state panel">
          <span className="empty-icon" aria-hidden="true">✳</span>
          <h2>No courses in this semester yet</h2>
          <p>Add your first course using the form below.</p>
        </div>
      ) : (
        <div className="course-grid">
          {courses.map((course) => (
            <article className="course-card panel" key={course.id}>
              {editingCourse?.id === course.id ? (
                <form className="stack-form" onSubmit={submitCourse}>
                  <label className="field">
                    Course name
                    <input
                      required
                      value={courseForm.name}
                      onChange={(event) => setCourseForm({
                        ...courseForm,
                        name: event.target.value,
                      })}
                    />
                  </label>
                  <div className="form-grid two-columns">
                    <label className="field">
                      Course code
                      <input
                        value={courseForm.code}
                        onChange={(event) => setCourseForm({
                          ...courseForm,
                          code: event.target.value,
                        })}
                      />
                    </label>
                    <label className="field">
                      Credits
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={courseForm.credits}
                        onChange={(event) => setCourseForm({
                          ...courseForm,
                          credits: event.target.value,
                        })}
                      />
                    </label>
                  </div>
                  <div className="form-actions">
                    <button className="button button-small" disabled={busy}>Save course</button>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        setEditingCourse(null);
                        setCourseForm(emptyCourse);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <button
                    className="course-open"
                    type="button"
                    onClick={() => onOpenCourse(course.id)}
                  >
                    <span className="course-card-icon" aria-hidden="true">◈</span>
                    <span className="course-name">{course.name}</span>
                    {course.code && <span className="course-code">{course.code}</span>}
                    <span className="course-attendance">{attendanceLabel(course)}</span>
                    <span className="progress-track">
                      <span style={{
                        width: `${Math.min(course.attendancePercentage, 100)}%`,
                      }} />
                    </span>
                    <span className="attendance-number">
                      {course.totalClasses ? `${course.attendancePercentage.toFixed(1)}%` : "—"}
                      {course.credits != null && <span>{course.credits} credits</span>}
                    </span>
                  </button>
                  <div className="card-actions">
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => beginCourseEdit(course)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-button danger-text"
                      type="button"
                      disabled={busy}
                      onClick={() => deleteCourse(course)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}

      {selectedSemester && !editingCourse && (
        <details className="panel add-panel">
          <summary>Add a course</summary>
          <form className="stack-form" onSubmit={submitCourse}>
            <label className="field">
              Course name
              <input
                required
                maxLength="160"
                placeholder="e.g. Introduction to Biology"
                value={courseForm.name}
                onChange={(event) => setCourseForm({
                  ...courseForm,
                  name: event.target.value,
                })}
              />
            </label>
            <div className="form-grid two-columns">
              <label className="field">
                Course code (optional)
                <input
                  maxLength="40"
                  value={courseForm.code}
                  onChange={(event) => setCourseForm({
                    ...courseForm,
                    code: event.target.value,
                  })}
                />
              </label>
              <label className="field">
                Credits (optional)
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={courseForm.credits}
                  onChange={(event) => setCourseForm({
                    ...courseForm,
                    credits: event.target.value,
                  })}
                />
              </label>
            </div>
            <div className="form-actions">
              <button className="button" disabled={busy}>Add course</button>
            </div>
          </form>
        </details>
      )}
    </section>
  );
}
