// Small helpers for answering Twilio voice webhooks: building TwiML (the XML that tells
// Twilio what to say and which keys to listen for) and checking requests really come from
// Twilio. Written by hand so the app doesn't need the full Twilio SDK.
import crypto from "node:crypto";

const escapeXml = (text) =>
  String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const attrs = (obj) =>
  Object.entries(obj)
    .filter(([, v]) => v != null)
    .map(([k, v]) => ` ${k}="${escapeXml(v)}"`)
    .join("");

export const say = (text) => `<Say>${escapeXml(text)}</Say>`;
export const pause = (seconds = 1) => `<Pause length="${seconds}"/>`;
export const redirect = (url) => `<Redirect method="POST">${escapeXml(url)}</Redirect>`;
export const hangup = () => "<Hangup/>";

// Listen for keypresses while `inner` plays. Twilio POSTs the keys to `action`.
export const gather = (options, ...inner) =>
  `<Gather${attrs({ input: "dtmf", method: "POST", ...options })}>${inner.join("")}</Gather>`;

export function twiml(...verbs) {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${verbs.join("")}</Response>`, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

// The URL Twilio called, as Twilio saw it. Behind Vercel or a tunnel the request's own URL
// can differ (http vs https, internal host), so use the forwarded headers, or
// PHONE_PUBLIC_BASE_URL when set (e.g. https://artline.example.com).
export function publicUrl(request) {
  const url = new URL(request.url);
  const base = process.env.PHONE_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (base) return `${base}${url.pathname}${url.search}`;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0] ?? url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  return `${proto}://${host}${url.pathname}${url.search}`;
}

// Twilio signs each request: HMAC-SHA1 of the full URL plus every POST field (sorted by
// name, name then value), keyed with the account's auth token, sent as X-Twilio-Signature.
export function twilioSignature(authToken, url, params) {
  const data = Object.keys(params)
    .sort()
    .reduce((acc, key) => acc + key + params[key], url);
  return crypto.createHmac("sha1", authToken).update(Buffer.from(data, "utf-8")).digest("base64");
}

export function isFromTwilio(request, params, authToken) {
  const given = request.headers.get("x-twilio-signature");
  if (!given || !authToken) return false;
  const expected = twilioSignature(authToken, publicUrl(request), params);
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
