import React, { useState, useCallback } from 'react';
import { Loader, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ValidationRules } from '../utils/validation';
import { providerAvailable } from '../services/socialProviders';
import TulipMark from './TulipMark';
import TermsOfService from './TermsOfService';
import PrivacyPolicy from './PrivacyPolicy';
import { Sheet } from './ui';

const Field = ({ id, label, error, hint, children, ...input }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
    <div className="relative">
      <input
        id={id}
        className={`field ${children ? 'pr-14' : ''} ${error ? 'border-danger' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...input}
      />
      {children}
    </div>
    {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">{error}</p>}
    {hint}
  </div>
);

const STRENGTH = {
  strong: ['Strong', 'w-full bg-leaf'],
  medium: ['Medium', 'w-2/3 bg-amber-500'],
};

const LoginScreen = ({ onClose, initialMode = 'login' }) => {
  const { login, register, socialLogin, error: authError, clearError } = useAuth();
  const [isLogin, setIsLogin] = useState(initialMode !== 'register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [infoMessage, setInfoMessage] = useState('');

  // Clear errors when switching between login/register
  const handleModeSwitch = useCallback(() => {
    setIsLogin(!isLogin);
    setErrors({});
    setInfoMessage('');
    clearError();
    setPassword('');
    setConfirmPassword('');
  }, [isLogin, clearError]);

  // Validate form
  const validateForm = useCallback(() => {
    const newErrors = {};
    
    // Validate email
    const emailValidation = ValidationRules.validateEmail(email);
    if (!emailValidation.isValid) {
      newErrors.email = emailValidation.errors[0];
    }
    
    // Sign-in only requires a non-empty password: the strength policy applies
    // to NEW passwords. Enforcing it at sign-in locks out existing accounts
    // created under a different policy.
    if (isLogin) {
      if (!password) {
        newErrors.password = 'Password is required';
      }
    } else {
      const passwordValidation = ValidationRules.validatePassword(password);
      if (!passwordValidation.isValid) {
        newErrors.password = passwordValidation.errors[0];
      }
    }

    // Additional validation for registration
    if (!isLogin) {
      if (!name.trim()) {
        newErrors.name = 'Name is required';
      }
      
      if (password !== confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
      
      if (!agreedToTerms) {
        newErrors.terms = 'You must agree to the Terms of Service and Privacy Policy';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email, password, confirmPassword, name, isLogin, agreedToTerms]);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent double submission
    if (loading || socialLoading) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    clearError();
    
    try {
      let result;
      if (isLogin) {
        result = await login(email, password);
      } else {
        result = await register(email, password, name);
      }
      
      if (result.success) {
        onClose();
      } else {
        setErrors({ submit: result.error });
      }
    } catch (err) {
      // Preserve error context when possible
      const errorMessage = err.message || 'An unexpected error occurred. Please try again.';
      // Map common error patterns to user-friendly messages
      if (errorMessage.includes('network') || errorMessage.includes('Network') || errorMessage === 'Failed to fetch') {
        setErrors({ submit: 'Network error. Please check your internet connection.' });
      } else if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
        setErrors({ submit: 'Request timed out. Please try again.' });
      } else {
        setErrors({ submit: errorMessage });
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle social sign in
  const handleSocialSignIn = async (provider) => {
    // Prevent double submission
    if (loading || socialLoading) {
      return;
    }

    setSocialLoading(true);
    clearError();

    try {
      const result = await socialLogin(provider);
      if (result.success) {
        onClose();
      } else {
        setErrors({ submit: result.error });
      }
    } catch (err) {
      // Preserve error context when possible
      const errorMessage = err.message || 'Social login failed. Please try again.';
      if (errorMessage.includes('network') || errorMessage.includes('Network') || errorMessage === 'Failed to fetch') {
        setErrors({ submit: 'Network error. Please check your internet connection.' });
      } else {
        setErrors({ submit: errorMessage });
      }
    } finally {
      setSocialLoading(false);
    }
  };

  // Password strength indicator
  const getPasswordStrength = () => {
    if (!password) return null;
    const validation = ValidationRules.validatePassword(password);
    return validation.strength;
  };

  const passwordStrength = getPasswordStrength();

  const [strengthWord, strengthBar] = STRENGTH[passwordStrength] || ['Weak', 'w-1/3 bg-danger'];
  const busy = loading || socialLoading;

  const providers = [
    ['google', 'Google', (
      <React.Fragment key="google">
        <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
      </React.Fragment>
    )],
    ['apple', 'Apple', (
      <React.Fragment key="apple">
        <svg aria-hidden="true" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
          </svg>
      </React.Fragment>
    )],
  ].filter(([key]) => providerAvailable(key));

  return (
    <>
      <Sheet titleId="login-dialog-title" onClose={onClose} closeLabel="Close dialog" active={!showTerms && !showPrivacy}>
        <TulipMark className="h-14 w-12" />
        <h2 id="login-dialog-title" className="mt-3 text-2xl font-extrabold tracking-tight">
          {isLogin ? 'Sign in to Tulip' : 'Create your account'}
        </h2>
        <p className="mt-1 text-muted">
          {isLogin ? 'Good to see you again.' : 'Free, with 5 scans every month.'}
        </p>

        {(errors.submit || authError) && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-soft p-3 font-medium text-danger">
            {errors.submit || authError}
          </p>
        )}

        {infoMessage && (
          <p role="status" className="mt-4 rounded-xl bg-butter p-3 text-butter-ink">{infoMessage}</p>
        )}

        {providers.length > 0 && (
          <div className="mt-6 space-y-3">
            {providers.map(([key, name, logo]) => (
              <button key={key} type="button" onClick={() => handleSocialSignIn(key)} disabled={busy} className="btn-quiet w-full">
                {logo}
                Continue with {name}
              </button>
            ))}
            <p className="pt-2 text-center text-sm text-muted">or use your email</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {!isLogin && (
            <Field id="login-name" label="Name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          )}
          <Field id="login-email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          <Field
            id="login-password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            hint={!isLogin && password && (
              <div className="mt-2 flex items-center gap-3 text-sm">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sunken">
                  <span className={`block h-full rounded-full transition-colors ${strengthBar}`} />
                </span>
                <span><span className="sr-only">Password strength: </span>{strengthWord}</span>
              </div>
            )}
          >
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="icon-btn absolute right-0.5 top-0.5 text-muted"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
          </Field>

          {!isLogin && (
            <>
              <Field id="login-confirm-password" label="Password again" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} error={errors.confirmPassword} />
              <div>
                <div className="flex items-start gap-3">
                  <input
                    id="login-terms"
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="mt-0.5 h-6 w-6 flex-shrink-0 accent-leaf"
                    aria-describedby={errors.terms ? 'login-terms-error' : undefined}
                  />
                  <p>
                    <label htmlFor="login-terms">I agree to the</label>{' '}
                    <button type="button" onClick={() => setShowTerms(true)} className="font-semibold underline underline-offset-4">Terms of Service</button>
                    {' '}and{' '}
                    <button type="button" onClick={() => setShowPrivacy(true)} className="font-semibold underline underline-offset-4">Privacy Policy</button>
                  </p>
                </div>
                {errors.terms && <p id="login-terms-error" className="mt-1.5 text-sm font-medium text-danger">{errors.terms}</p>}
              </div>
            </>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {loading && <Loader className="animate-spin" size={20} aria-hidden="true" />}
            {loading ? 'One moment…' : isLogin ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4">
          <button type="button" onClick={handleModeSwitch} className="link">
            {isLogin ? 'Create an account' : 'I already have an account'}
          </button>
          {isLogin && (
            <button
              type="button"
              onClick={() =>
                setInfoMessage(
                  'Password reset is not available yet. Please contact support@tulipapp.com for help with your account.'
                )
              }
              className="link"
            >
              Forgot password?
            </button>
          )}
        </div>

        {isLogin && (
          <p className="mt-2 text-sm text-muted">
            By signing in you agree to our{' '}
            <button type="button" onClick={() => setShowTerms(true)} className="underline underline-offset-4">Terms</button>
            {' '}and{' '}
            <button type="button" onClick={() => setShowPrivacy(true)} className="underline underline-offset-4">Privacy Policy</button>.
          </p>
        )}
      </Sheet>

      {showTerms && <TermsOfService onClose={() => setShowTerms(false)} />}
      {showPrivacy && <PrivacyPolicy onClose={() => setShowPrivacy(false)} />}
    </>
  );
};

export default LoginScreen;
