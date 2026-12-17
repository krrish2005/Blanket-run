import { demoClient } from "./demoClient.js";

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

export function isBrowserDemoMode() {
  return RAW_BASE_URL.length === 0;
}

export function getConfiguredApiUrl() {
  return RAW_BASE_URL;
}

async function requestJson(path, options = {}) {
  const url = `${RAW_BASE_URL}${path}`;
  let response;
  try {
    response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      ...options
    });
  } catch (networkError) {
    throw new Error(
      `Unable to reach API at ${RAW_BASE_URL}. Ensure the backend server or AWS API Gateway is reachable. (${networkError.message})`
    );
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data?.error?.message ||
      data?.message ||
      `API request failed with HTTP ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    err.code = data?.error?.code;
    throw err;
  }

  return data;
}

// IMPORTANT: Never silently fall back to demoClient when VITE_API_BASE_URL is configured.
export const apiClient = isBrowserDemoMode()
  ? demoClient
  : {
      reset: null,
      getHealth: () => requestJson("/health"),
      getDashboardStats: () => requestJson("/dashboard/stats"),
      getInventory: () => requestJson("/inventory"),
      addInventory: (payload) =>
        requestJson("/inventory", {
          method: "POST",
          body: JSON.stringify(payload)
        }),
      listRequests: (status) =>
        requestJson(status ? `/requests?status=${encodeURIComponent(status)}` : "/requests"),
      createRequest: (payload) =>
        requestJson("/requests", {
          method: "POST",
          body: JSON.stringify(payload)
        }),
      reviewRequest: (requestId, payload) =>
        requestJson(`/requests/${encodeURIComponent(requestId)}/review`, {
          method: "POST",
          body: JSON.stringify(payload)
        }),
      listDeliveries: (status) =>
        requestJson(status ? `/deliveries?status=${encodeURIComponent(status)}` : "/deliveries"),
      claimDelivery: (deliveryId, payload) =>
        requestJson(`/deliveries/${encodeURIComponent(deliveryId)}/claim`, {
          method: "POST",
          body: JSON.stringify(payload)
        }),
      updateDeliveryStatus: (deliveryId, payload) =>
        requestJson(`/deliveries/${encodeURIComponent(deliveryId)}/status`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        })
    };
