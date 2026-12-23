// In production, use Vercel's same-origin proxy first so authenticated cookies remain first-party.
// Public catalogue reads can fall back to the Render API if the proxy is unavailable.
const API_BASE_URL = (import.meta.env.DEV
  ? (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api")
  : "/api").replace(/\/+$/, "");
const PUBLIC_API_ORIGIN = "https://amg-library-api.onrender.com/api";

export const apiUrl = path => API_BASE_URL + (path.startsWith("/") ? path : "/" + path);

function notifyInvalidSession(token, status, message, suppressSessionNotice = false) {
  const accountInactive = status === 403 && message === "This account is not active.";
  if (suppressSessionNotice || (status !== 401 && !accountInactive) || typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("amg:session-invalid", { detail: { token, status, message } }));
}

function requestError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isPublicCatalogueRead(path, method) {
  return method === "GET" && /^\/(?:books(?:[/?]|$)|ebooks(?:[/?]|$)|content(?:[/?]|$))/.test(path);
}

function expectedCatalogueKey(path) {
  if (/^\/books(?:[/?]|$)/.test(path)) return "books";
  if (/^\/ebooks(?:[/?]|$)/.test(path)) return "ebooks";
  if (/^\/content(?:[/?]|$)/.test(path)) return "posts";
  return "";
}

async function hasExpectedCataloguePayload(response, path) {
  const key = expectedCatalogueKey(path);
  if (!key) return true;
  try {
    const data = await response.clone().json();
    return data?.success !== false && Array.isArray(data?.[key]);
  } catch {
    return false;
  }
}

async function fetchApi(path, options, method = "GET") {
  let proxyResponse;
  let proxyError;
  const publicRead = import.meta.env.PROD && isPublicCatalogueRead(path, method);
  try {
    proxyResponse = await fetch(apiUrl(path), { ...options, cache: "no-store" });
    // A proxy can occasionally return an HTML fallback with HTTP 200. Treat that as
    // a failed catalogue response rather than silently rendering an empty catalogue.
    if (publicRead && proxyResponse.ok && !await hasExpectedCataloguePayload(proxyResponse, path)) {
      proxyError = new Error("The catalogue proxy returned an invalid response.");
      proxyResponse = undefined;
    } else if (proxyResponse.ok || !publicRead || proxyResponse.status < 500) {
      return proxyResponse;
    }
  } catch (error) {
    proxyError = error;
  }

  if (publicRead) {
    try {
      const directResponse = await fetch(PUBLIC_API_ORIGIN + (path.startsWith("/") ? path : "/" + path), {
        method,
        headers: { Accept: "application/json" },
        credentials: "omit",
        cache: "no-store"
      });
      if (directResponse.ok && await hasExpectedCataloguePayload(directResponse, path)) return directResponse;
      if (!directResponse.ok) return directResponse;
      throw new Error("The catalogue API returned an invalid response.");
    } catch (error) {
      proxyError = error || proxyError;
    }
  }
  if (proxyResponse) return proxyResponse;
  throw proxyError || new Error("Network request failed.");
}

export async function apiRequest(path, { token, method = "GET", body, headers = {}, suppressSessionNotice = false } = {}) {
  let response;
  try {
    response = await fetchApi(path, {
      method,
      headers: {
        Accept: "application/json",
        "X-AMG-Request": "1",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers
      },
      credentials: "include",
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    }, method);
  } catch {
    throw requestError("Cannot reach the AMG Library server. Check your connection and try again.", 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    notifyInvalidSession(token, response.status, data.message, suppressSessionNotice);
    throw requestError(data.message || ("Request failed with status " + response.status + "."), response.status);
  }
  return data;
}

export async function apiFileRequest(path, { token } = {}) {
  let response;
  try {
    response = await fetch(apiUrl(path), {
      headers: {
        Accept: "application/pdf, application/epub+zip, application/octet-stream",
        "X-AMG-Request": "1"
      },
      credentials: "include",
      cache: "no-store"
    });
  } catch {
    throw requestError("Cannot reach the AMG Library server.", 0);
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    notifyInvalidSession(token, response.status, data.message);
    throw requestError(data.message || ("File request failed with status " + response.status + "."), response.status);
  }

  const blob = await response.blob();
  if (!blob.size) {
    throw requestError("The library returned an empty e-book file. Please contact the librarian.", 502);
  }
  const contentType = String(response.headers.get("content-type") || blob.type || "").toLowerCase();
  if (contentType && !contentType.includes("application/pdf") &&
      !contentType.includes("application/epub+zip") &&
      !contentType.includes("application/octet-stream")) {
    throw requestError("The library returned an unreadable file instead of the e-book. Please try again or contact the librarian.", 502);
  }
  return blob;
}
