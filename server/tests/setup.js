// Set the test environment before server.js is loaded. MONGODB_TEST_URI comes
// from startDatabase.js.
process.env.NODE_ENV = 'test';
// server.js and the scripts read .env, which can name a real database. dotenv
// never replaces a value that is already set, so this keeps them away from it.
if (!process.env.MONGODB_TEST_URI) throw new Error('The in-memory database did not start.');
process.env.MONGODB_URI = process.env.MONGODB_TEST_URI;
process.env.JWT_SECRET = 'test_secret_key_for_testing_only';

// Increase timeout for database operations
jest.setTimeout(10000);
