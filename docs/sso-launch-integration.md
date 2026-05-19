# LearnHub SSO Launch — Integration Guide

How an external trusted application (the **WealthForce RM Portal**) launches
LearnHub so a Relationship Manager lands logged in, with no login screen.

## Flow

```
RM clicks "Launch Learning Hub"
  → RM Portal backend mints a short-lived signed token (HS256 JWT)
  → browser is redirected to:
       https://learnhub.35.200.228.50.sslip.io/api/auth/sso/launch?token=<JWT>
  → LearnHub verifies the token, creates a session, redirects to /learn/dashboard
  → RM is on the dashboard, authenticated
```

LearnHub trusts the token because it is signed with a secret only the two
servers know. No password is exchanged.

## 1. Shared secret

Both systems must hold the **same** secret value, configured as an environment
variable named `SSO_SHARED_SECRET`.

- LearnHub side: set as a deployment env var (GitHub Actions secret).
- RM Portal side: set in the Replit project's Secrets.

Keep it server-side only. Never expose it to the browser.

## 2. Token format (HS256 JWT)

A standard JWT signed with HMAC-SHA256 using `SSO_SHARED_SECRET`.

**Header**
```json
{ "alg": "HS256", "typ": "JWT" }
```

**Payload (claims)**

| Claim | Required | Value |
|-------|----------|-------|
| `sub` | yes | The LearnHub **username** of the user, e.g. `"john.doe"` |
| `iat` | yes | Issued-at, epoch **seconds** |
| `exp` | yes | Expiry, epoch **seconds** — keep short (e.g. `iat + 120`) |
| `jti` | yes | A unique random id — the token is single-use |

The RM Portal maps its logged-in user to the matching LearnHub username and
puts it in `sub`. For this demo, `sub` is `john.doe`.

## 3. Reference implementation (Node.js)

Any JWT library in any language works. Minimal dependency-free version:

```js
const crypto = require("crypto");

function base64url(input) {
  return Buffer.from(input).toString("base64")
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function mintLaunchToken(username, secret) {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: username, iat: now, exp: now + 120, jti: crypto.randomUUID() };
  const h = base64url(JSON.stringify(header));
  const p = base64url(JSON.stringify(payload));
  const sig = base64url(crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest());
  return `${h}.${p}.${sig}`;
}
```

Equivalent with the `jsonwebtoken` library:
```js
const jwt = require("jsonwebtoken");
const token = jwt.sign({ sub: "john.doe" }, process.env.SSO_SHARED_SECRET,
  { algorithm: "HS256", expiresIn: "120s", jwtid: crypto.randomUUID() });
```

## 4. Wiring the "Launch Learning Hub" button

The token must be minted **server-side** (the secret cannot be in browser code).

1. The button calls an RM Portal backend route, e.g. `GET /launch-lms`.
2. That route mints the token and responds with an HTTP redirect:

```js
app.get("/launch-lms", (req, res) => {
  const token = mintLaunchToken("john.doe", process.env.SSO_SHARED_SECRET);
  const base = "https://learnhub.35.200.228.50.sslip.io";
  res.redirect(`${base}/api/auth/sso/launch?token=${encodeURIComponent(token)}`);
});
```

3. Point the button at that route:
```html
<a href="/launch-lms" target="_blank" rel="noopener">Launch Learning Hub</a>
```

## 5. Constraints

- **Full-page navigation or a new tab** — do **not** load the launch URL inside
  an `<iframe>`. The session cookie is `SameSite=Lax` and will not be set in a
  cross-site framed context.
- **Single-use** — each token works once. Mint a fresh token per click; never
  cache or reuse one.
- **Short-lived** — tokens expire ~2 minutes after `iat`. Mint at click time.
- The user in `sub` must already exist as an active LearnHub user.

## 6. Failure handling

If verification fails, LearnHub redirects to its login page with a reason:
`/login?sso_error=<reason>`. The login page shows a friendly message and the
RM can sign in manually. Reasons: `invalid_token`, `token_already_used`,
`missing_token`, `user_not_found`, `account_inactive`, `sso_not_configured`.

## 7. Integration checklist

- [ ] `SSO_SHARED_SECRET` set on LearnHub (deployment env) and the RM Portal (Replit Secrets) — identical value.
- [ ] RM Portal backend route mints the HS256 token server-side.
- [ ] "Launch Learning Hub" button points at that route.
- [ ] Launch opens as a full navigation / new tab (not an iframe).
- [ ] Test: clicking the button lands on the LearnHub dashboard, logged in as the RM.
