const User = require('../models/User');
const { SocialAuthError } = require('./socialAuth');

// Find or create the account for an identity that Google or Apple verified.
// `idField` is "googleId" or "appleId".
async function accountForIdentity(idField, { providerId, email, name }) {
  const known = await User.findOne({ [idField]: providerId });
  if (known) return known;

  if (!email) {
    throw new SocialAuthError(
      'No email address came with this sign-in. Try again and choose to share your email.',
      400
    );
  }

  const existing = await User.findOne({ email });
  if (!existing) {
    return User.create({ email, name, [idField]: providerId, tier: 'free' });
  }

  // Sign-up with a password does not prove that the address belongs to that
  // person, so such an account is never joined to a verified identity.
  // Accounts without a password came from a provider that checked the address.
  if (existing.password) {
    throw new SocialAuthError(
      'This email already has an account with a password. Please sign in with your password.',
      409
    );
  }

  existing[idField] = providerId;
  return existing.save();
}

module.exports = { accountForIdentity };
