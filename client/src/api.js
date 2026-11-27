const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export async function api(path, options = {}) {
  const headers = new Headers(options.headers ?? {});
  const isFormData = options.body instanceof FormData;
  if (options.body !== undefined && !isFormData) {
    headers.set("content-type", "application/json");
  }

  const response = await fetch(`${apiBaseUrl}/api${path}`, {
    ...options,
    headers,
    body: options.body === undefined || isFormData
      ? options.body
      : JSON.stringify(options.body),
  });
  if (response.status === 204) return null;

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? `Request failed (${response.status}).`);
  }
  return body;
}

export function dateInputValue(value) {
  return value ? String(value).slice(0, 10) : "";
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${dateInputValue(value)}T12:00:00`);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function syllabusDraftFrom(value) {
  return {
    courseDescription: value?.courseDescription ?? null,
    units: (value?.units ?? []).map((unit) => ({
      title: unit.title,
      topics: (unit.topics ?? []).map((topic) => ({
        title: topic.title,
        subtopics: (topic.subtopics ?? []).map((subtopic) => ({
          title: subtopic.title,
        })),
      })),
    })),
  };
}
