const {
  SocialAuthError,
  verifyGoogleIdToken,
  verifyAppleIdToken,
} = require("./socialAuth");

describe("verifyGoogleIdToken", () => {
  const OLD = process.env.GOOGLE_CLIENT_ID;
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "google-client-id";
  });
  afterAll(() => {
    if (OLD === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = OLD;
  });

  it("returns identity from the verified payload", async () => {
    const fakeClient = {
      verifyIdToken: jest.fn(async () => ({
        getPayload: () => ({
          sub: "g-123",
          email: "Person@Example.com",
          email_verified: true,
          name: "Person Example",
        }),
      })),
    };
    const identity = await verifyGoogleIdToken("token", fakeClient);
    expect(identity).toEqual({
      providerId: "g-123",
      email: "person@example.com",
      name: "Person Example",
    });
    expect(fakeClient.verifyIdToken).toHaveBeenCalledWith({
      idToken: "token",
      audience: "google-client-id",
    });
  });

  it("rejects an invalid token with 401", async () => {
    const fakeClient = {
      verifyIdToken: jest.fn(async () => {
        throw new Error("bad token");
      }),
    };
    await expect(verifyGoogleIdToken("nope", fakeClient)).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it("rejects an unverified email", async () => {
    const fakeClient = {
      verifyIdToken: jest.fn(async () => ({
        getPayload: () => ({ sub: "g-1", email: "a@b.com", email_verified: false }),
      })),
    };
    await expect(verifyGoogleIdToken("t", fakeClient)).rejects.toBeInstanceOf(
      SocialAuthError
    );
  });

  it("returns 503 when not configured", async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    await expect(
      verifyGoogleIdToken("t", { verifyIdToken: jest.fn() })
    ).rejects.toMatchObject({ statusCode: 503 });
  });
});

describe("verifyAppleIdToken", () => {
  const OLD = process.env.APPLE_CLIENT_ID;
  beforeEach(() => {
    process.env.APPLE_CLIENT_ID = "com.example.service";
  });
  afterAll(() => {
    if (OLD === undefined) delete process.env.APPLE_CLIENT_ID;
    else process.env.APPLE_CLIENT_ID = OLD;
  });

  it("returns subject and email from the verified payload", async () => {
    const fakeVerify = jest.fn(async () => ({
      sub: "a-123",
      email: "Relay@Privaterelay.Appleid.com",
    }));
    const identity = await verifyAppleIdToken("token", fakeVerify);
    expect(identity.providerId).toBe("a-123");
    expect(identity.email).toBe("relay@privaterelay.appleid.com");
    expect(fakeVerify).toHaveBeenCalledWith(
      "token",
      expect.any(Function),
      expect.objectContaining({
        issuer: "https://appleid.apple.com",
        audience: "com.example.service",
      })
    );
  });

  it.each([false, "false"])("ignores an email Apple marks as unverified (%p)", async (flag) => {
    const fakeVerify = jest.fn(async () => ({
      sub: "a-5",
      email: "a@b.com",
      email_verified: flag,
    }));
    const identity = await verifyAppleIdToken("token", fakeVerify);
    expect(identity.email).toBeNull();
  });

  it("allows a missing email on repeat sign-in", async () => {
    const fakeVerify = jest.fn(async () => ({ sub: "a-9" }));
    const identity = await verifyAppleIdToken("token", fakeVerify);
    expect(identity.email).toBeNull();
  });

  it("rejects an invalid token with 401", async () => {
    const fakeVerify = jest.fn(async () => {
      throw new Error("expired");
    });
    await expect(verifyAppleIdToken("t", fakeVerify)).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it("returns 503 when not configured", async () => {
    delete process.env.APPLE_CLIENT_ID;
    await expect(
      verifyAppleIdToken("t", jest.fn())
    ).rejects.toMatchObject({ statusCode: 503 });
  });
});

// Real signatures, with a key pair made here in place of Apple's published key.
describe("the signature of an Apple token", () => {
  const crypto = require("crypto");
  const jwt = require("jsonwebtoken");
  const pair = () => crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const apple = pair();
  const saved = process.env.APPLE_CLIENT_ID;
  let verifyToken;

  beforeEach(() => {
    process.env.APPLE_CLIENT_ID = "com.example.service";
    jest.isolateModules(() => {
      jest.doMock("jwks-rsa", () => () => ({
        getSigningKey: (kid, callback) =>
          kid === "apple-key"
            ? callback(null, { getPublicKey: () => apple.publicKey.export({ type: "spki", format: "pem" }) })
            : callback(new Error("unknown key")),
      }));
      verifyToken = require("./socialAuth").verifyAppleIdToken;
    });
    jest.dontMock("jwks-rsa");
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.APPLE_CLIENT_ID;
    else process.env.APPLE_CLIENT_ID = saved;
  });

  const token = ({ key = apple.privateKey, keyid = "apple-key", ...options } = {}) =>
    jwt.sign({ sub: "a-1", email: "a@example.com" }, key, {
      algorithm: "RS256",
      issuer: "https://appleid.apple.com",
      audience: "com.example.service",
      expiresIn: 60,
      keyid,
      ...options,
    });

  it("accepts a token that Apple signed for this app", async () => {
    await expect(verifyToken(token())).resolves.toMatchObject({ providerId: "a-1", email: "a@example.com" });
  });

  it.each([
    ["signed by somebody else", () => token({ key: pair().privateKey })],
    ["signed with a key Apple does not publish", () => token({ keyid: "other" })],
    ["made for another app", () => token({ audience: "com.example.other" })],
    ["from another issuer", () => token({ issuer: "https://example.com" })],
    ["that has expired", () => token({ expiresIn: -60 })],
    ["that is not a token", () => "nonsense"],
  ])("refuses a token %s", async (_case, make) => {
    await expect(verifyToken(make())).rejects.toMatchObject({ statusCode: 401 });
  });

  it("refuses a token without a subject", async () => {
    await expect(verifyToken("t", async () => ({ email: "a@example.com" }))).rejects.toMatchObject({ statusCode: 401 });
  });
});

describe("a Google token", () => {
  const { OAuth2Client } = require("google-auth-library");
  const saved = process.env.GOOGLE_CLIENT_ID;
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "google-client-id";
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => {
    if (saved === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = saved;
  });

  it("is checked by Google's own library, for this app only", async () => {
    const check = jest.spyOn(OAuth2Client.prototype, "verifyIdToken").mockResolvedValue({
      getPayload: () => ({ sub: "g-1", email: "Sam@Example.com", email_verified: true }),
    });
    // Without a name, the first part of the address stands in
    await expect(verifyGoogleIdToken("token")).resolves.toEqual({
      providerId: "g-1",
      email: "sam@example.com",
      name: "Sam",
    });
    expect(check).toHaveBeenCalledWith({ idToken: "token", audience: "google-client-id" });
  });

  it.each([undefined, {}, { sub: "g-1" }, { email: "a@example.com", email_verified: true }])(
    "is refused when it holds only %j",
    async (payload) => {
      const client = { verifyIdToken: async () => ({ getPayload: () => payload }) };
      await expect(verifyGoogleIdToken("t", client)).rejects.toMatchObject({ statusCode: 401 });
    }
  );
});
