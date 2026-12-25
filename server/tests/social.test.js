const request = require('supertest');

// The token checks are tested in utils/socialAuth.test.js. These routes only
// see what the check answers.
const mockGoogle = jest.fn();
const mockApple = jest.fn();
jest.mock('../utils/socialAuth', () => ({
  ...jest.requireActual('../utils/socialAuth'),
  verifyGoogleIdToken: (...args) => mockGoogle(...args),
  verifyAppleIdToken: (...args) => mockApple(...args),
}));

const { app, connect, empty, disconnect, muteErrors } = require('./helpers');
const { SocialAuthError } = require('../utils/socialAuth');
const User = require('../models/User');

beforeAll(connect);
beforeEach(empty);
afterAll(disconnect);
afterEach(() => jest.restoreAllMocks());

const post = (provider, body) => request(app).post(`/api/auth/${provider}`).send(body);
const verify = { google: mockGoogle, apple: mockApple };

describe.each(['google', 'apple'])('POST /api/auth/%s', (provider) => {
  test.each([undefined, '', 42, { $ne: null }])('refuses the token %p without checking it', async (idToken) => {
    verify[provider].mockClear();
    const res = await post(provider, { idToken });
    expect(res.statusCode).toBe(400);
    expect(verify[provider]).not.toHaveBeenCalled();
  });

  test('a refused token makes no account', async () => {
    verify[provider].mockRejectedValueOnce(new SocialAuthError('Invalid token.'));
    const res = await post(provider, { idToken: 'forged', email: 'victim@example.com' });
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ success: false, message: 'Invalid token.' });
    expect(await User.countDocuments()).toBe(0);
  });

  test('hides the reason of an unexpected failure', async () => {
    muteErrors();
    verify[provider].mockRejectedValueOnce(new Error('internal detail'));
    const res = await post(provider, { idToken: 'x' });
    expect(res.statusCode).toBe(500);
    expect(res.body.message).toMatch(/^Server error during/);
    expect(res.body.message).not.toMatch(/detail/);
  });

  test('uses the address in the token, not one in the request', async () => {
    verify[provider].mockResolvedValueOnce({ providerId: 'id-1', email: 'real@example.com', name: 'Real' });
    const res = await post(provider, { idToken: 'good', email: 'victim@example.com', tier: 'premium' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.user).toMatchObject({ email: 'real@example.com', authProvider: provider, tier: 'free' });
  });
});

describe('the name Apple sends', () => {
  const signUp = async (name) => {
    mockApple.mockResolvedValueOnce({ providerId: 'a-1', email: 'a@example.com', name: null });
    return (await post('apple', { idToken: 'good', name })).body.data.user.name;
  };

  test('is trimmed and cut at 100 characters', async () => {
    expect(await signUp(`  ${'x'.repeat(150)}  `)).toBe('x'.repeat(100));
  });

  test.each([undefined, '   ', 7])('%p becomes a stand-in', async (name) => {
    expect(await signUp(name)).toBe('Apple User');
  });
});
