// Real provider sign-in flows for the web build.
//
// Google: Google Identity Services issues an ID token (credential) via
// One Tap / prompt. Apple: Sign in with Apple JS issues an identity token
// via popup. Both tokens are sent to our backend, which verifies them
// server-side (see server/utils/socialAuth.js) — the client never asserts
// an identity itself.
//
// Each provider needs its client id in env (VITE_GOOGLE_CLIENT_ID /
// VITE_APPLE_CLIENT_ID). When unset, callers get a clear "not configured"
// error instead of a fake flow.

// Whether a provider has its client id, so the sign-in screen can leave out a
// button that could only fail.
export const providerAvailable = (provider) =>
  Boolean(
    provider === "google"
      ? import.meta.env.VITE_GOOGLE_CLIENT_ID
      : import.meta.env.VITE_APPLE_CLIENT_ID
  );

function loadScript(src, id) {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.id = id;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

export async function signInWithGoogle() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error("Google sign-in is not available yet.");
  }
  await loadScript("https://accounts.google.com/gsi/client", "gis-client");
  const google = window.google;
  if (!google?.accounts?.id) {
    throw new Error("Google sign-in failed to load. Try again.");
  }
  return new Promise((resolve, reject) => {
    google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response?.credential) resolve(response.credential);
        else reject(new Error("Google sign-in was cancelled."));
      },
    });
    google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        reject(
          new Error(
            "Google sign-in prompt was blocked. Allow popups/cookies for this site and try again."
          )
        );
      }
    });
  });
}

export async function signInWithApple() {
  const clientId = import.meta.env.VITE_APPLE_CLIENT_ID;
  if (!clientId) {
    throw new Error("Apple sign-in is not available yet.");
  }
  await loadScript(
    "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js",
    "appleid-auth"
  );
  const AppleID = window.AppleID;
  if (!AppleID?.auth) {
    throw new Error("Apple sign-in failed to load. Try again.");
  }
  AppleID.auth.init({
    clientId,
    scope: "name email",
    redirectURI: window.location.origin,
    usePopup: true,
  });
  const response = await AppleID.auth.signIn();
  const idToken = response?.authorization?.id_token;
  if (!idToken) {
    throw new Error("Apple sign-in was cancelled.");
  }
  // Apple sends the name only on the first authorization, as a JSON string.
  let name;
  try {
    const user = response.user ? JSON.parse(response.user) : null;
    const parts = [user?.name?.firstName, user?.name?.lastName].filter(Boolean);
    if (parts.length) name = parts.join(" ");
  } catch {
    name = undefined;
  }
  return { idToken, name };
}
