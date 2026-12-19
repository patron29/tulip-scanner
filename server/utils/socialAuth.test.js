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
