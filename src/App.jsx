import React, { useState, useEffect, lazy, Suspense } from 'react';
import './App.css';
import { AuthProvider } from './contexts/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import TulipLogo from './components/TulipLogo';
import { Loader } from 'lucide-react';

// Lazy load components for better performance
const SplashScreen = lazy(() => import('./components/SplashScreen'));
const LoginScreen = lazy(() => import('./components/LoginScreen'));
const AppHeader = lazy(() => import('./components/AppHeader'));
const AppContent = lazy(() => import('./components/AppContent'));

// Loading component
const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-purple-50">
    <div className="text-center">
      <TulipLogo size="large" className="animate-pulse mx-auto mb-4" />
      <Loader className="animate-spin text-purple-600 mx-auto" size={32} />
    </div>
  </div>
);

function MainApp() {
  const [showSplash, setShowSplash] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('home');
  const [showUpgrade, setShowUpgrade] = useState(false);

  // Hide splash screen after delay
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Warm the main app chunks while the splash screen is showing so the
  // shell doesn't serialize chunk downloads behind the splash delay.
  useEffect(() => {
    import('./components/AppHeader');
    import('./components/AppContent');
  }, []);

  // Note: the window.tulipNavigate / window.tulipShowUpgrade globals are
  // registered by AppContent (the component that owns these setters). They are
  // intentionally NOT duplicated here to avoid double registration and to keep
  // a single owner for cleanup.

  const handleShowLogin = (show) => {
    setShowLogin(show);
  };

  if (showSplash) {
    return (
      <Suspense fallback={<LoadingFallback />}>
        <SplashScreen onComplete={() => setShowSplash(false)} />
      </Suspense>
    );
  }

  return (
    <ErrorBoundary>
      <div className="App max-w-md mx-auto bg-white min-h-screen relative">
        <Suspense fallback={<LoadingFallback />}>
          <AppHeader onShowLogin={handleShowLogin} />
          <AppContent 
            onShowLogin={handleShowLogin} 
            currentScreen={currentScreen}
            setCurrentScreen={setCurrentScreen}
            showUpgrade={showUpgrade}
            setShowUpgrade={setShowUpgrade}
          />
          
          {/* Login Modal */}
          {showLogin && (
            <LoginScreen onClose={() => setShowLogin(false)} />
          )}
        </Suspense>
      </div>
    </ErrorBoundary>
  );
}

function App() {
  // Tailwind is now compiled at build time (see src/index.css + tailwind.config.js),
  // so there is no longer a runtime CDN stylesheet to inject.
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;