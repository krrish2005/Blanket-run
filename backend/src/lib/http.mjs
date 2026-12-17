export class HttpError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function getCorsHeaders() {
  return {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS"
  };
}

export function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: getCorsHeaders(),
    body: JSON.stringify(payload)
  };
}

export function parseJsonBody(event) {
  if (!event || event.body === undefined || event.body === null || event.body === "") {
    return {};
  }

  if (typeof event.body === "object") {
    return event.body;
  }

  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, "base64").toString("utf8")
      : event.body;
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
}

export function handleError(err) {
  if (err instanceof HttpError) {
    return jsonResponse(err.statusCode, {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {})
      }
    });
  }

  if (err?.name === "ConditionalCheckFailedException" || err?.name === "TransactionCanceledException") {
    return jsonResponse(409, {
      error: {
        code: "CONFLICT",
        message: err.message || "The operation conflicted with the current record state."
      }
    });
  }

  console.error("Unhandled Lambda error:", err);
  return jsonResponse(500, {
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected server error occurred."
    }
  });
}

export function withHandler(fn) {
  return async (event = {}) => {
    if (event.httpMethod === "OPTIONS" || event?.requestContext?.http?.method === "OPTIONS") {
      return jsonResponse(204, null);
    }

    try {
      return await fn(event);
    } catch (err) {
      return handleError(err);
    }
  };
}
