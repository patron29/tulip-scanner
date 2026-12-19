// Server-side verification of Google and Apple ID tokens.
//
// The client sends the provider's ID token; identity (subject id, email,
// name) is taken ONLY from the cryptographically verified payload. Client
// supplied ids or emails are never trusted — that was the spoofing hole in
// the original /auth/google and /auth/apple routes.

const { OAuth2Client } = require("google-auth-library");
const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");

class SocialAuthError extends Error {
  constructor(message, statusCode = 401) {
    super(message);
    this.name = "SocialAuthError";
    this.statusCode = statusCode;
  }
}

let googleClient = null;
function defaultGoogleClient() {
  if (!googleClient) {
    googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  }
  return googleClient;
}

async function verifyGoogleIdToken(idToken, client = defaultGoogleClient()) {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new SocialAuthError(
      "Google sign-in is not configured on the server.",
      503
    );
  }
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new SocialAuthError("Invalid Google token.");
  }
  if (!payload?.sub || !payload?.email || payload.email_verified !== true) {
    throw new SocialAuthError("Google token is missing a verified email.");
  }
  return {
    providerId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split("@")[0],
  };
}

const appleJwks = jwksClient({
  jwksUri: "https://appleid.apple.com/auth/keys",
  cache: true,
  cacheMaxAge: 24 * 60 * 60 * 1000,
});

function appleKeyResolver(header, callback) {
  appleJwks.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key.getPublicKey());
  });
}

async function verifyAppleIdToken(
  idToken,
  verify = (token, resolver, options) =>
    new Promise((resolve, reject) => {
      jwt.verify(token, resolver, options, (err, decoded) =>
        err ? reject(err) : resolve(decoded)
      );
    })
) {
  if (!process.env.APPLE_CLIENT_ID) {
    throw new SocialAuthError(
      "Apple sign-in is not configured on the server.",
      503
    );
  }
  let payload;
  try {
    payload = await verify(idToken, appleKeyResolver, {
      issuer: "https://appleid.apple.com",
      audience: process.env.APPLE_CLIENT_ID,
      algorithms: ["RS256"],
    });
  } catch {
    throw new SocialAuthError("Invalid Apple token.");
  }
  if (!payload?.sub) {
    throw new SocialAuthError("Apple token is missing a subject.");
  }
  // Apple only returns the email when present on the token; it may be a
  // private relay address. It can be absent on repeat sign-ins, in which
  // case the existing account is found by provider id alone.
  // Apple marks some managed (work or school) addresses as not verified.
  const unverified = String(payload.email_verified) === "false";
  return {
    providerId: payload.sub,
    email: payload.email && !unverified ? payload.email.toLowerCase() : null,
    name: null,
  };
}

module.exports = {
  SocialAuthError,
  verifyGoogleIdToken,
  verifyAppleIdToken,
};
