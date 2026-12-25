const mongoose = require('mongoose');
const { connect, empty, disconnect, createUser, as, muteErrors } = require('./helpers');
const User = require('../models/User');
const Scan = require('../models/Scan');

let user;
let other;

beforeAll(connect);
beforeEach(async () => {
  await empty();
  [user, other] = [await createUser(), await createUser()];
});
afterAll(disconnect);
afterEach(() => jest.restoreAllMocks());

const record = (who, body) => as(who).post('/scans').send({ barcode: '12345678', productName: 'Tea', ...body });
const stored = (who, fields) => Scan.create({ userId: who._id, barcode: '12345678', productName: 'Tea', ...fields });

describe('POST /api/scans', () => {
  test('records the scan for the person with the token, whoever the body names', async () => {
    const res = await record(user, { userId: other._id });
    expect(res.body.data.scansRemaining).toBe(4);
    expect(await Scan.countDocuments({ userId: user._id })).toBe(1);
    expect(await Scan.countDocuments({ userId: other._id })).toBe(0);
  });

  test('takes the last scan of the month and refuses the next', async () => {
    await User.updateOne({ _id: user._id }, { scansThisMonth: 4 });
    expect((await record(user)).body.data.scansRemaining).toBe(0);
    const res = await record(user);
    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({ success: false, scansRemaining: 0 });
    expect(await Scan.countDocuments()).toBe(1);
  });

  test.each(['barcode', 'productName'])('a scan without %s is refused and not counted', async (field) => {
    muteErrors();
    const res = await record(user, { [field]: undefined });
    expect(res.statusCode).toBeGreaterThanOrEqual(400);
    expect(await Scan.countDocuments()).toBe(0);
    expect((await User.findById(user._id)).scansThisMonth).toBe(0);
  });

  test('says so when the account disappears during the request', async () => {
    jest.spyOn(User, 'findById').mockResolvedValueOnce(user).mockResolvedValueOnce(null);
    expect((await record(user)).statusCode).toBe(404);
    expect(await Scan.countDocuments()).toBe(0);
  });
});

describe('GET /api/scans/history', () => {
  test('gives only your own scans, newest first', async () => {
    await stored(user, { productName: 'Old', scannedAt: new Date('2026-01-01') });
    await stored(user, { productName: 'New', scannedAt: new Date('2026-02-01') });
    await stored(other, { productName: 'Not yours' });
    const res = await as(user).get('/scans/history');
    expect(res.body.data.map(({ productName }) => productName)).toEqual(['New', 'Old']);
    expect(res.body.count).toBe(2);
  });

  test('stops at 50', async () => {
    await Scan.insertMany(Array.from({ length: 55 }, () => ({ userId: user._id, barcode: '1', productName: 'x' })));
    expect((await as(user).get('/scans/history')).body.data).toHaveLength(50);
  });

  test('hides the reason when the database fails', async () => {
    muteErrors();
    jest.spyOn(Scan, 'find').mockImplementation(() => { throw new Error('detail'); });
    const res = await as(user).get('/scans/history');
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Server error fetching scan history' });
  });
});

describe('one scan', () => {
  test('can be read and deleted by its owner', async () => {
    const scan = await stored(user);
    expect((await as(user).get(`/scans/${scan._id}`)).body.data.scan.productName).toBe('Tea');
    expect((await as(user).delete(`/scans/${scan._id}`)).statusCode).toBe(200);
    expect((await as(user).get(`/scans/${scan._id}`)).statusCode).toBe(404);
  });

  test('looks missing to anyone else, and stays', async () => {
    const scan = await stored(user);
    expect((await as(other).get(`/scans/${scan._id}`)).statusCode).toBe(404);
    expect((await as(other).delete(`/scans/${scan._id}`)).statusCode).toBe(404);
    expect(await Scan.countDocuments()).toBe(1);
  });

  test.each(['get', 'delete'])('%s answers 404 for one that never existed', async (method) => {
    expect((await as(user)[method](`/scans/${new mongoose.Types.ObjectId()}`)).statusCode).toBe(404);
  });

  test.each(['get', 'delete'])('%s with an id that cannot exist hides the reason', async (method) => {
    muteErrors();
    const res = await as(user)[method]('/scans/not-an-id');
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Server error' });
  });
});
