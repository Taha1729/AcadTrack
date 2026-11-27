export function notFound(message = "The requested resource was not found.") {
  const error = new Error(message);
  error.status = 404;
  return error;
}

export function asyncRoute(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

export function errorHandler(error, _request, response, _next) {
  if (error?.type === "entity.too.large") {
    response.status(413).json({ error: "Request body is too large." });
    return;
  }
  if (error?.code === "LIMIT_FILE_SIZE") {
    response.status(413).json({ error: "PDF files must be 10 MB or smaller." });
    return;
  }
  const prismaStatus = {
    P2002: 409,
    P2003: 400,
    P2025: 404,
  }[error?.code];
  const status = Number.isInteger(error?.status)
    ? error.status
    : (prismaStatus ?? (error?.name === "MulterError" ? 400 : 500));
  if (status >= 500) {
    console.error("API request failed:", error.message);
  }
  response.status(status).json({
    error: status >= 500
      ? "An unexpected server error occurred."
      : (error?.code === "P2025" ? "The requested resource was not found." : error.message),
    ...(error.details ? { details: error.details } : {}),
  });
}
