import { createHash, createHmac } from "node:crypto";

const endpoint = () => (process.env.FILEBASE_ENDPOINT || "https://s3.filebase.io").replace(/\/+$/, "");
const bucket = () => process.env.FILEBASE_BUCKET;
const credentials = () => ({
  accessKey: process.env.FILEBASE_ACCESS_KEY,
  secretKey: process.env.FILEBASE_SECRET_KEY,
  region: process.env.FILEBASE_REGION || "us-east-1"
});

export function isFilebaseConfigured() {
  const c = credentials();
  return Boolean(bucket() && c.accessKey && c.secretKey);
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function hmac(key, value, encoding) {
  return createHmac("sha256", key).update(value).digest(encoding);
}
function encodePath(value) {
  return value.split("/").map(part => encodeURIComponent(part).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
}

async function filebaseRequest(method, key, options = {}) {
  if (!isFilebaseConfigured()) throw new Error("Filebase S3 storage is not configured.");
  const c = credentials();
  const body = options.body || Buffer.alloc(0);
  const payloadHash = sha256(body);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const url = new URL(`${endpoint()}/${encodeURIComponent(bucket())}/${encodePath(key)}`);
  const headers = {
    host: url.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate
  };
  if (options.contentType) headers["content-type"] = options.contentType;
  const signedHeaders = Object.keys(headers).sort().join(";");
  const canonicalHeaders = Object.keys(headers).sort().map(name => `${name}:${String(headers[name]).trim()}`).join("\n");
  const canonicalRequest = [
    method, url.pathname, url.searchParams.toString(), canonicalHeaders,
    signedHeaders, payloadHash
  ].join("\n");
  const scope = `${dateStamp}/${c.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)
  ].join("\n");
  const kDate = hmac("AWS4" + c.secretKey, dateStamp);
  const kRegion = hmac(kDate, c.region);
  const kService = hmac(kRegion, "s3");
  const kSigning = hmac(kService, "aws4_request");
  const signature = hmac(kSigning, stringToSign, "hex");
  const authorization = `AWS4-HMAC-SHA256 Credential=${c.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const requestHeaders = { ...headers, Authorization: authorization };
  if (options.range) requestHeaders.Range = options.range;
  const response = await fetch(url, {
    method, headers: requestHeaders,
    ...(method === "PUT" ? { body } : {})
  });
  if (!response.ok && !(method === "GET" && response.status === 206)) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Filebase S3 request failed (${response.status}): ${detail.slice(0, 250)}`);
  }
  return response;
}

export function putFilebaseObject(key, body, contentType) {
  return filebaseRequest("PUT", key, { body, contentType });
}
export function getFilebaseObject(key, range) {
  return filebaseRequest("GET", key, { range });
}
export async function deleteFilebaseObjects(keys) {
  if (!isFilebaseConfigured()) return;
  await Promise.all(keys.filter(Boolean).map(key => filebaseRequest("DELETE", key)));
}
