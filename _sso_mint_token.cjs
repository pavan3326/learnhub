/*
 * Mints a LearnHub SSO launch token (HS256 JWT) and prints the launch URL.
 * Doubles as the reference implementation for the external app's backend.
 *
 *   SSO_SHARED_SECRET=<secret> node _sso_mint_token.cjs [username] [baseUrl]
 *
 * Examples:
 *   SSO_SHARED_SECRET=abc123 node _sso_mint_token.cjs
 *   SSO_SHARED_SECRET=abc123 node _sso_mint_token.cjs john.doe https://lms.example.com
 */
const crypto = require("crypto");

function base64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Mint a short-lived HS256 JWT carrying the user's username in `sub`.
function mintLaunchToken(username, secret, ttlSeconds) {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: username,
    iat: now,
    exp: now + ttlSeconds,
    jti: crypto.randomUUID(),
  };
  const h = base64url(JSON.stringify(header));
  const p = base64url(JSON.stringify(payload));
  const sig = base64url(
    crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest()
  );
  return `${h}.${p}.${sig}`;
}

const username = process.argv[2] || "john.doe";
const baseUrl = (process.argv[3] || "http://localhost:5000").replace(/\/$/, "");
const secret = process.env.SSO_SHARED_SECRET;

if (!secret) {
  console.error("ERROR: set the SSO_SHARED_SECRET environment variable first.");
  process.exit(1);
}

const TTL_SECONDS = 120; // token valid for 2 minutes
const token = mintLaunchToken(username, secret, TTL_SECONDS);

console.log(`username:  ${username}`);
console.log(`expires:   ${TTL_SECONDS}s from now`);
console.log(`\ntoken:\n${token}`);
console.log(`\nlaunch URL:\n${baseUrl}/api/auth/sso/launch?token=${encodeURIComponent(token)}`);
