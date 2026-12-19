// Set the test environment before server.js is loaded. MONGODB_TEST_URI comes
// from startDatabase.js.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_testing_only';

// Increase timeout for database operations
jest.setTimeout(10000);
