import { createHmac, timingSafeEqual } from "node:crypto";

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("Membership verification is not configured.");
  return value;
}

export function signMembershipNumber(number) {
  return createHmac("sha256", secret()).update(String(number)).digest("hex");
}

export function isValidMembershipSignature(number, signature) {
  if (!number || !/^[a-f0-9]{64}$/i.test(String(signature || ""))) return false;
  const expected = Buffer.from(signMembershipNumber(number), "hex");
  const supplied = Buffer.from(String(signature), "hex");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export function membershipVerificationUrl(number) {
  if (!number) return "";
  const frontend = (process.env.FRONTEND_URL || "https://amg-library-frontend.vercel.app").split(",")[0].trim().replace(/\\/+$/, "");
  const params = new URLSearchParams({ membership: String(number), signature: signMembershipNumber(number) });
  return frontend + "/verify-membership?" + params.toString();
}
