// Shared API base URL + fetch wrapper for the backend services.
//
// REACT_APP_API_URL must include the /api suffix, e.g.
// https://tulip-backend.onrender.com/api
// A trailing slash pasted from a dashboard is stripped so requests
// never become //auth/login.
const rawApiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

export const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');

// fetch() rejects with a bare TypeError ("Failed to fetch") when the
// backend is unreachable (down, cold-starting, wrong URL, CORS).
// Convert that into a message a user can act on; HTTP error responses
// still resolve normally and are handled by each service.
export const apiFetch = async (url, options) => {
  try {
    return await fetch(url, options);
  } catch (error) {
    throw new Error(
      'Cannot reach the Tulip server. It may be waking up (free hosting ' +
      'sleeps when idle) — wait about a minute and try again.'
    );
  }
};
