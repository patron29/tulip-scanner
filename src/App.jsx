import React, { useState, lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import TulipMark from './components/TulipMark';

// Lazy load components for better performance
const LoginScreen = lazy(() => import('./components/LoginScreen'));
const AppContent = lazy(() => import('./components/AppContent'));

const LoadingFallback = () => (
  <div className="flex h-dvh flex-col items-center justify-center bg-butter">
    <TulipMark className="h-28 w-24" />
    <span role="status" className="sr-only">Loading Tulip</span>
  </div>
);

function MainApp() {
  const { user } = useAuth();
  // false, 'login' or 'register'
  const [loginMode, setLoginMode] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('home');
  const [showUpgrade, setShowUpgrade] = useState(false);

  // Signing out on a screen that needs an account goes back to home.
  const needsAccount = !['home', 'subscription', 'settings'].includes(currentScreen);
  const screen = !user && needsAccount ? 'home' : currentScreen;

  return (
    <Suspense fallback={<LoadingFallback />}>
      {/* true is what older callers pass for "open it" */}
      <AppContent
        onShowLogin={(mode) => setLoginMode(mode === true ? 'login' : mode)}
        currentScreen={screen}
        setCurrentScreen={setCurrentScreen}
        showUpgrade={showUpgrade}
        setShowUpgrade={setShowUpgrade}
      />
      {loginMode && (
        <Suspense fallback={null}>
          <LoginScreen initialMode={loginMode} onClose={() => setLoginMode(false)} />
        </Suspense>
      )}
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
