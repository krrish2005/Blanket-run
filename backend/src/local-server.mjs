import http from "node:http";
import { URL } from "node:url";
import { getDashboardStats } from "./handlers/dashboard.mjs";
import { claimDelivery, listDeliveries, updateDeliveryStatus } from "./handlers/deliveries.mjs";
import { handler as healthHandler } from "./handlers/health.mjs";
import { addInventory, getInventory } from "./handlers/inventory.mjs";
import { createRequest, listRequests, reviewRequest } from "./handlers/requests.mjs";
import { getStorageMode } from "./lib/dynamo-client.mjs";
import { getCorsHeaders } from "./lib/http.mjs";

const PORT = Number(process.env.PORT || 4000);

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function matchRoute(method, pathname) {
  if (method === "GET" && pathname === "/health") {
    return { handler: healthHandler, pathParameters: {} };
  }
  if (method === "GET" && pathname === "/dashboard/stats") {
    return { handler: getDashboardStats, pathParameters: {} };
  }
  if (method === "GET" && pathname === "/inventory") {
    return { handler: getInventory, pathParameters: {} };
  }
  if (method === "POST" && pathname === "/inventory") {
    return { handler: addInventory, pathParameters: {} };
  }
  if (method === "GET" && pathname === "/requests") {
    return { handler: listRequests, pathParameters: {} };
  }
  if (method === "POST" && pathname === "/requests") {
    return { handler: createRequest, pathParameters: {} };
  }

  const reviewMatch = pathname.match(/^\/requests\/([^/]+)\/review$/);
  if (method === "POST" && reviewMatch) {
    return {
      handler: reviewRequest,
      pathParameters: { requestId: decodeURIComponent(reviewMatch[1]) }
    };
  }

  if (method === "GET" && pathname === "/deliveries") {
    return { handler: listDeliveries, pathParameters: {} };
  }

  const claimMatch = pathname.match(/^\/deliveries\/([^/]+)\/claim$/);
  if (method === "POST" && claimMatch) {
    return {
      handler: claimDelivery,
      pathParameters: { deliveryId: decodeURIComponent(claimMatch[1]) }
    };
  }

  const statusMatch = pathname.match(/^\/deliveries\/([^/]+)\/status$/);
  if (method === "PATCH" && statusMatch) {
    return {
      handler: updateDeliveryStatus,
      pathParameters: { deliveryId: decodeURIComponent(statusMatch[1]) }
    };
  }

  return null;
}

const server = http.createServer(async (req, res) => {
  const method = req.method || "GET";
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  if (method === "OPTIONS") {
    res.writeHead(204, getCorsHeaders());
    res.end();
    return;
  }

  const matched = matchRoute(method, pathname);
  if (!matched) {
    res.writeHead(404, getCorsHeaders());
    res.end(
      JSON.stringify({
        error: {
          code: "ROUTE_NOT_FOUND",
          message: `No route matched ${method} ${pathname}`
        }
      })
    );
    return;
  }

  try {
    const rawBody = await readBody(req);
    const queryStringParameters = {};
    for (const [key, value] of url.searchParams.entries()) {
      queryStringParameters[key] = value;
    }

    const event = {
      httpMethod: method,
      path: pathname,
      pathParameters: matched.pathParameters,
      queryStringParameters: Object.keys(queryStringParameters).length ? queryStringParameters : null,
      headers: req.headers,
      body: rawBody || null,
      isBase64Encoded: false
    };

    const result = await matched.handler(event);
    res.writeHead(result.statusCode || 200, result.headers || getCorsHeaders());
    res.end(result.body || "");
  } catch (err) {
    console.error("Local dev server error:", err);
    res.writeHead(500, getCorsHeaders());
    res.end(
      JSON.stringify({
        error: {
          code: "INTERNAL_ERROR",
          message: "Unexpected local server error."
        }
      })
    );
  }
});

server.listen(PORT, () => {
  const mode = getStorageMode();
  console.log("==========================================================");
  console.log(` Blanket Run Local API Server listening on http://localhost:${PORT}`);
  console.log(
    ` Storage Mode: ${
      mode === "dynamodb"
        ? "DYNAMODB (AWS SDK v3)"
        : "LOCAL IN-MEMORY DEMO STORE (NOT connected to AWS)"
    }`
  );
  console.log("==========================================================");
});
