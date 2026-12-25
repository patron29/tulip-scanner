import React, { useState, useCallback, useEffect, lazy, Suspense, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchProductFromAPI } from '../services/productService';
import { fetchPriceComparison, fetchCoupons } from '../services/priceService';
import { REAL_BARCODES } from '../utils/constants';
import { checkFeatureAccess, getRemainingScans, TIER_FEATURES } from '../utils/tierConfig';
import { ValidationRules } from '../utils/validation';
import { normalizeDisplayText } from '../utils/sanitize';
import { loadSettings, saveSettings } from '../utils/settings';
import { Loader } from 'lucide-react';
import AppHeader from './AppHeader';
import PullToRefresh from './PullToRefresh';
import TabBar from './TabBar';
import { Toast } from './ui';
import { logger } from '../utils/logger';

// Lazy load screens
const HomeScreen = lazy(() => import('./HomeScreen'));
const SavedScreen = lazy(() => import('./SavedScreen'));
const ScannerScreen = lazy(() => import('./ScannerScreen'));
const ProductDetailScreen = lazy(() => import('./ProductDetailScreen'));
const ProfileScreen = lazy(() => import('./ProfileScreen'));
const SettingsScreen = lazy(() => import('./SettingsScreen'));
const SubscriptionScreen = lazy(() => import('./SubscriptionScreen'));
const UpgradeModal = lazy(() => import('./UpgradeModal'));
const TermsOfService = lazy(() => import('./TermsOfService'));
const PrivacyPolicy = lazy(() => import('./PrivacyPolicy'));

// Loading component for lazy loaded screens
const ScreenLoader = () => (
  <div className="flex h-full items-center justify-center py-24">
    <Loader className="animate-spin text-leaf-ink" size={32} aria-hidden="true" />
    <span className="sr-only" role="status">Loading</span>
  </div>
);

const SCREEN_TITLES = {
  home: 'Home',
  saved: 'Saved',
  scanner: 'Scan a Product',
  'product-detail': 'Product Details',
  profile: 'Account',
  settings: 'Settings',
  subscription: 'Plans',
};

// Entries that are no product, left by an older version, would break every list
const readSavedProducts = () => {
  const parsed = JSON.parse(localStorage.getItem('tulip_saved_products') || '[]');
  return Array.isArray(parsed) ? parsed.filter((product) => product?.barcode) : [];
};

const AppContent = ({ onShowLogin, currentScreen, setCurrentScreen, showUpgrade, setShowUpgrade }) => {
  const { user, decrementScans, syncScans, upgradeTier } = useAuth();
  
  // Remove local currentScreen state since we're getting it from props
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [scannedProduct, setScannedProduct] = useState(null);
  // Lazy-load from localStorage so the persist effect below can safely write
  // on every change (including back to empty) without racing an async load.
  const [savedProducts, setSavedProducts] = useState(() => {
    try {
      return readSavedProducts();
    } catch (err) {
      logger.error('Failed to load saved products:', err);
      return [];
    }
  });
  // Where the product screen was opened from, so Back returns there
  const [productOrigin, setProductOrigin] = useState('home');
  const [isScanning, setIsScanning] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [priceComparison, setPriceComparison] = useState(null);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  
  // Short messages at the bottom of the screen: { text, action } or null
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Use ref to track if component is mounted
  const isMounted = useRef(true);
  
  // Load settings from localStorage (merged over defaults, crash-safe)
  const [appSettings, setAppSettings] = useState(loadSettings);

  // Set mounted flag on mount and cleanup on unmount
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Persist saved products on every change. Removing the last product must
  // also persist, otherwise it reappears on reload.
  useEffect(() => {
    try {
      if (savedProducts.length > 0) {
        localStorage.setItem('tulip_saved_products', JSON.stringify(savedProducts));
      } else {
        localStorage.removeItem('tulip_saved_products');
      }
    } catch (err) {
      logger.error('Failed to save products to localStorage:', err);
    }
  }, [savedProducts]);

  // Clear per-user state when the user logs out (or the account changes), so
  // the next login doesn't inherit (and re-persist) the previous user's
  // products and scan results.
  const prevUserIdRef = useRef(user?.id ?? null);
  useEffect(() => {
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = user?.id ?? null;

    if (prevUserId && (!user || user.id !== prevUserId)) {
      setSavedProducts([]);
      setScannedProduct(null);
      setPriceComparison(null);
      setAvailableCoupons([]);
      setAppliedCoupon(null);
      setError('');
    }
  }, [user]);

  // Create a global navigation function that can be called from anywhere
  useEffect(() => {
    // Make navigation functions globally available
    window.tulipNavigate = (screen) => {
      setCurrentScreen(screen);
    };
    
    window.tulipShowUpgrade = () => {
      setShowUpgrade(true);
    };
    
    // Cleanup
    return () => {
      delete window.tulipNavigate;
      delete window.tulipShowUpgrade;
    };
  }, [setCurrentScreen, setShowUpgrade]);

  // Reflect the active screen in the document title and move focus to the
  // content region so SPA navigation is perceivable by assistive tech.
  const mainRef = useRef(null);
  const isFirstScreenRender = useRef(true);
  useEffect(() => {
    document.title = `${SCREEN_TITLES[currentScreen] || 'Home'} · Tulip`;

    // Don't steal focus on initial load, only on actual navigation
    if (isFirstScreenRender.current) {
      isFirstScreenRender.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [currentScreen]);

  // Apply dark mode with proper cleanup
  useEffect(() => {
    const body = document.body;
    if (appSettings.display.darkMode) {
      body.classList.add('dark-mode');
    } else {
      body.classList.remove('dark-mode');
    }

    // Cleanup function
    return () => {
      body.classList.remove('dark-mode');
    };
  }, [appSettings.display.darkMode]);

  // Pull to refresh handler
  const handleRefresh = useCallback(async () => {
    if (!isMounted.current) return;

    try {
      // Reload user data
      if (user) {
        // In a real app, this would fetch from server
        try {
          const savedUser = localStorage.getItem('user');
          if (savedUser) {
            // Simulate network delay
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } catch (storageErr) {
          logger.warn('Error reading user from localStorage:', storageErr);
        }
      }

      // Reload saved products
      try {
        if (localStorage.getItem('tulip_saved_products') && isMounted.current) {
          setSavedProducts(readSavedProducts());
        }
      } catch (storageErr) {
        logger.warn('Error reading saved products:', storageErr);
      }

      // Clear any errors
      if (isMounted.current) {
        setError('');
      }
    } catch (err) {
      logger.error('Refresh failed:', err);
    }
  }, [user]);

  // Check if user can scan
  const canScan = useCallback(() => {
    // Check rate limiting
    const rateLimit = ValidationRules.checkRateLimit('scan', 10, 60000);
    if (!rateLimit.allowed) {
      setError(`Too many scan attempts. Please try again at ${rateLimit.resetTime.toLocaleTimeString()}`);
      return false;
    }
    
    // Plans count scans per account. Without one there is nothing to count.
    if (user && getRemainingScans(user) === 0) {
      // The camera stops after each barcode; the message brings its retry button.
      setError('You have no scans left this month.');
      setShowUpgrade(true);
      return false;
    }
    
    return true;
  }, [user, setShowUpgrade]);

  // Save a product, or remove it when it is already saved
  const saveProduct = useCallback((product) => {
    if (savedProducts.some((p) => p.barcode === product.barcode)) {
      const before = savedProducts;
      setSavedProducts((prev) => prev.filter((p) => p.barcode !== product.barcode));
      setToast({
        text: 'Removed from saved products.',
        action: { label: 'Undo', run: () => setSavedProducts(before) },
      });
      return;
    }

    const maxSaved = TIER_FEATURES[user?.tier || 'free'].limitations.maxSavedProducts;
    if (savedProducts.length >= maxSaved) {
      setToast({
        text: user ? `Your plan saves up to ${maxSaved} products.` : `You can save up to ${maxSaved} products without an account.`,
        action: user && { label: 'See plans', run: () => setShowUpgrade(true) },
      });
      return;
    }
    setSavedProducts((prev) => [...prev, product]);
    setToast({ text: 'Saved.' });
  }, [user, savedProducts, setShowUpgrade]);

  // Fetch price comparison
  const handleFetchPriceComparison = useCallback(async (productName, brand) => {
    if (!isMounted.current) return;

    const userTier = user?.tier || 'free';
    const maxRetailers = TIER_FEATURES[userTier].limitations.maxRetailers;

    setLoadingPrices(true);
    try {
      const data = await fetchPriceComparison(productName, brand);

      if (maxRetailers !== Infinity) {
        data.retailers = data.retailers.slice(0, maxRetailers);
      }

      if (isMounted.current) {
        setPriceComparison(data);
      }
    } catch (err) {
      logger.error('Failed to fetch prices:', err);
    } finally {
      if (isMounted.current) {
        setLoadingPrices(false);
      }
    }
  }, [user]);

  // Track active timeout for cleanup
  const scanTimeoutRef = useRef(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
      }
    };
  }, []);

  // Shared scan pipeline used by the camera scanner, manual entry, and the
  // demo scan: validate -> fetch -> sync scan counts -> show product detail.
  const processBarcode = useCallback(async (rawBarcode) => {
    if (!canScan()) return;

    const validation = ValidationRules.validateBarcode(rawBarcode);
    if (!validation.isValid) {
      setError(validation.errors[0]);
      return;
    }

    setIsLoading(true);
    setIsScanning(true);
    setError('');

    try {
      const product = await fetchProductFromAPI(validation.cleanValue);

      // Normalize product text for display (React escapes at render time)
      product.name = normalizeDisplayText(product.name, 200);
      product.brand = normalizeDisplayText(product.brand, 100);

      // Sync scan count from backend response (keeps frontend in sync)
      if (product._scanInfo) {
        syncScans(product._scanInfo.scansRemaining, product._scanInfo.scansThisMonth);
      } else {
        // Fallback to local decrement if backend didn't send scan info
        decrementScans();
      }

      // Drop results that belong to the previously scanned product so the
      // detail screen never shows stale prices/coupons for the new one.
      setPriceComparison(null);
      setAvailableCoupons([]);
      setAppliedCoupon(null);

      setScannedProduct(product);
      setProductOrigin('home');
      setCurrentScreen('product-detail');
      setManualBarcode('');

      if (user && checkFeatureAccess(user.tier, 'maxRetailers') > 3) {
        handleFetchPriceComparison(product.name, product.brand);
      }
    } catch (err) {
      logger.error('Scan error:', err);
      // Show the actual error message from the API
      setError(err.message || 'Product not found. Please check the barcode and try again.');

      // If the error is about no scans remaining, sync the scan count to 0
      if (err.message?.toLowerCase().includes('no scans remaining')) {
        syncScans(0, user?.scansThisMonth || 0);
      }
    } finally {
      setIsLoading(false);
      setIsScanning(false);
    }
  }, [canScan, user, decrementScans, syncScans, handleFetchPriceComparison, setCurrentScreen]);

  // Simulated scan for demo mode: short delay, then a random known barcode
  const simulateScan = useCallback(() => {
    if (!canScan()) return;

    // Clear any existing timeout
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
    }

    setIsScanning(true);
    setError('');

    scanTimeoutRef.current = setTimeout(() => {
      scanTimeoutRef.current = null;
      if (!isMounted.current) return;

      const randomBarcode = REAL_BARCODES[Math.floor(Math.random() * REAL_BARCODES.length)];
      processBarcode(randomBarcode);
    }, 2000);
  }, [canScan, processBarcode]);

  // Manual barcode search from the home screen input
  const searchByBarcode = useCallback(() => processBarcode(manualBarcode), [processBarcode, manualBarcode]);

  // Fetch coupons
  const handleFetchCoupons = useCallback(async (productName, brand, retailer = null) => {
    if (!checkFeatureAccess(user?.tier || 'free', 'hasCoupons')) {
      setShowUpgrade(true);
      return;
    }

    try {
      const coupons = await fetchCoupons(productName, brand, retailer);
      if (isMounted.current) {
        setAvailableCoupons(coupons);
      }
    } catch (err) {
      logger.error('Failed to fetch coupons:', err);
    }
  }, [user, setShowUpgrade]);

  // Handle upgrade
  const handleUpgrade = useCallback(async (tier) => {
    const result = await upgradeTier(tier);
    if (result.success) {
      setShowUpgrade(false);
      setToast({ text: `You are now on the ${TIER_FEATURES[tier].name} plan.` });
    } else {
      setShowUpgrade(false);
      setToast({ text: `Your plan was not changed. ${result.error}` });
    }
  }, [upgradeTier, setShowUpgrade]);

  // Update app settings
  const updateAppSettings = useCallback((newSettings) => {
    setAppSettings(newSettings);
    saveSettings(newSettings);
  }, []);

  // Close all modals helper
  const closeAllModals = useCallback(() => {
    setShowUpgrade(false);
    setShowTerms(false);
    setShowPrivacy(false);
  }, [setShowUpgrade]);

  const openProduct = useCallback((product) => {
    setScannedProduct((current) => {
      if (current?.barcode !== product.barcode) {
        setPriceComparison(null);
        setAvailableCoupons([]);
        setAppliedCoupon(null);
      }
      return product;
    });
    setProductOrigin(currentScreen);
    setCurrentScreen('product-detail');
  }, [currentScreen, setCurrentScreen]);

  // Tabs that need an account ask for it instead of opening empty.
  const selectTab = useCallback((screen) => {
    if (!user && screen === 'profile') {
      onShowLogin('login');
      return;
    }
    setError('');
    setCurrentScreen(screen);
  }, [user, onShowLogin, setCurrentScreen]);

  // Render content based on current route
  const renderContent = () => {
    // Use currentScreen as the source of truth
    const activeRoute = currentScreen;
    
    switch (activeRoute) {
      case 'scanner':
        return (
          <ScannerScreen
            setCurrentScreen={setCurrentScreen}
            isScanning={isScanning}
            simulateScan={simulateScan}
            onBarcodeDetected={processBarcode}
            scanError={error}
            onClearScanError={() => setError('')}
          />
        );
        
      case 'saved':
        return (
          <SavedScreen
            savedProducts={savedProducts}
            onOpen={openProduct}
            onScan={() => setCurrentScreen('scanner')}
            user={user}
            compactView={appSettings.display.compactView}
          />
        );

      case 'product-detail':
        return (
          <ProductDetailScreen 
            scannedProduct={scannedProduct}
            setCurrentScreen={setCurrentScreen}
            saveProduct={saveProduct}
            savedProducts={savedProducts}
            priceComparison={priceComparison}
            loadingPrices={loadingPrices}
            fetchPriceComparison={handleFetchPriceComparison}
            fetchCoupons={handleFetchCoupons}
            availableCoupons={availableCoupons}
            appliedCoupon={appliedCoupon}
            setAppliedCoupon={setAppliedCoupon}
            setAvailableCoupons={setAvailableCoupons}
            userTier={user?.tier || 'free'}
            hasAccount={Boolean(user)}
            setShowUpgrade={setShowUpgrade}
            showPrices={appSettings.display.showPrices}
            onBack={() => setCurrentScreen(productOrigin)}
          />
        );
        
      case 'profile':
        return (
          <ProfileScreen 
            user={user}
            setCurrentScreen={setCurrentScreen}
            savedProducts={savedProducts}
          />
        );
        
      case 'settings':
        return (
          <SettingsScreen 
            user={user}
            setCurrentScreen={setCurrentScreen}
            onShowTerms={() => {
              closeAllModals();
              setShowTerms(true);
            }}
            onShowPrivacy={() => {
              closeAllModals();
              setShowPrivacy(true);
            }}
            settings={appSettings}
            updateSettings={updateAppSettings}
          />
        );
        
      case 'subscription':
        return (
          <SubscriptionScreen 
            onUpgrade={handleUpgrade}
            onShowLogin={onShowLogin}
          />
        );
        
      case 'home':
      default:
        return (
          <HomeScreen 
            setCurrentScreen={setCurrentScreen}
            manualBarcode={manualBarcode}
            setManualBarcode={setManualBarcode}
            searchByBarcode={searchByBarcode}
            isLoading={isLoading}
            error={error}
            savedProducts={savedProducts}
            setScannedProduct={openProduct}
            user={user}
            remainingScans={getRemainingScans(user)}
            setShowLogin={onShowLogin}
            compactView={appSettings.display.compactView}
          />
        );
    }
  };

  return (
    <>
      <div className="flex h-dvh flex-col md:flex-row">
        {currentScreen === 'home' && <AppHeader onShowLogin={onShowLogin} />}
        <main ref={mainRef} tabIndex={-1} className="min-h-0 min-w-0 flex-1 focus:outline-none">
          <PullToRefresh key={currentScreen} onRefresh={handleRefresh} threshold={80}>
            <Suspense fallback={<ScreenLoader />}>
              {renderContent()}
            </Suspense>
          </PullToRefresh>
        </main>
        {currentScreen !== 'scanner' && <TabBar currentScreen={currentScreen} onSelect={selectTab} />}
      </div>

      <Toast toast={toast} onClose={closeToast} />

      {/* Modals */}
      <Suspense fallback={null}>
        {showUpgrade && (
          <UpgradeModal 
            onClose={() => setShowUpgrade(false)} 
            onUpgrade={handleUpgrade} 
          />
        )}
        
        {showTerms && (
          <TermsOfService 
            onClose={() => setShowTerms(false)} 
          />
        )}
        
        {showPrivacy && (
          <PrivacyPolicy 
            onClose={() => setShowPrivacy(false)} 
          />
        )}
      </Suspense>
    </>
  );
};

export default AppContent;
