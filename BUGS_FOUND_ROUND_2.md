# Additional Bugs Found - Round 2

## Date: 2025-12-04

---

## Critical Bugs

### 1. **localStorage Key Mismatch** ⚠️ CRITICAL
**Location:** [AuthContext.js](src/contexts/AuthContext.js) vs [authService.js](src/services/authService.js)

**Issue:**
- AuthContext uses `'tulip_user'` and `'tulip_token'`
- authService uses `'user'` and `'token'`
- This causes data to be stored in two different places
- Login/registration won't persist correctly

**Impact:** Users cannot stay logged in, authentication completely broken

**Lines:**
- AuthContext.js:44, 72, 78, 79, 108, 109, 134, 135, 167, 168, 185, 186
- authService.js: Uses different keys throughout

---

### 2. **validateToken() Called Incorrectly** ⚠️ CRITICAL
**Location:** [AuthContext.js:52](src/contexts/AuthContext.js#L52)

**Issue:**
```javascript
if (authService.validateToken(savedToken)) {
```

But authService.validateToken() doesn't accept parameters:
```javascript
validateToken: () => {
  const token = localStorage.getItem('token');
  return !!token;
}
```

**Impact:** Token validation always fails, users logged out on refresh

---

### 3. **Barcode Detection Callback Bug** ⚠️ HIGH
**Location:** [AppContent.js:360-366](src/components/AppContent.js#L360-L366)

**Issue:**
```javascript
onBarcodeDetected={async (barcode) => {
  if (barcode) {
    setManualBarcode(barcode);  // setState is async!
    await searchByBarcode();    // Uses manualBarcode from state
  }
}}
```

setState doesn't update immediately, so `searchByBarcode()` uses old `manualBarcode` value

**Impact:** Scanned barcodes won't be searched correctly

---

### 4. **console.log Not Using Logger** ⚠️ MEDIUM
**Location:** Multiple files

**Issue:** Still using console.log/console.error in:
- AuthContext.js: Lines 1, 83, 86, 102, 113, 128, 139, 161, 172, 213
- AppContent.js: Lines 86, 157, 219, 320

**Impact:** Logs exposed in production, performance impact

---

### 5. **Missing localStorage Error Handling** ⚠️ MEDIUM
**Location:** [AppContent.js](src/components/AppContent.js)

**Issue:** localStorage operations without try/catch:
- Line 51: `localStorage.getItem('tulipSettings')`
- Line 94: `localStorage.setItem('tulip_saved_products'...)`
- Line 338: `localStorage.setItem('tulipSettings'...)`

**Impact:** App crashes in private/incognito mode where localStorage throws errors

---

### 6. **normalizeUserData Not Memoized** ⚠️ LOW
**Location:** [AuthContext.js:22-38](src/contexts/AuthContext.js#L22-L38)

**Issue:**
- `normalizeUserData` is a regular function, not wrapped in useCallback
- Used inside multiple useCallback hooks
- Could cause unnecessary re-renders

**Impact:** Minor performance issue, potential stale closures

---

### 7. **Missing Cleanup for setTimeout** ⚠️ MEDIUM
**Location:** [AppContent.js:234](src/components/AppContent.js#L234)

**Issue:**
```javascript
setTimeout(async () => {
  // ... long async operation
}, 2000);
```

No cleanup if component unmounts before timeout completes

**Impact:** Memory leak, state updates on unmounted component

---

### 8. **localStorage Keys Inconsistency** ⚠️ LOW
**Location:** Multiple files

**Issue:** Three different localStorage key patterns:
- `'tulip_user'`, `'tulip_token'`, `'tulip_saved_products'` (AuthContext, AppContent)
- `'user'`, `'token'` (authService)
- `'tulipSettings'` (AppContent)

**Impact:** Confusing, error-prone, harder to maintain

---

## Summary

- **Critical Issues:** 2
- **High Priority:** 1
- **Medium Priority:** 3
- **Low Priority:** 2

**Total:** 8 new bugs found

---

## Immediate Actions Required

1. ✅ **FIXED** - Fix localStorage key mismatch (CRITICAL)
2. ✅ **FIXED** - Fix validateToken() usage (CRITICAL)
3. ✅ **FIXED** - Fix barcode callback bug (HIGH)
4. ✅ **FIXED** - Replace console statements with logger (MEDIUM)
5. ✅ **FIXED** - Add localStorage error handling (MEDIUM)
6. ✅ **FIXED** - Fix setTimeout cleanup (MEDIUM)
7. ✅ **FIXED** - Memoize normalizeUserData (LOW)
8. ✅ **FIXED** - Standardize localStorage keys (LOW)

---

## All Bugs Fixed!

All 8 bugs from Round 2 have been successfully fixed. See [ROUND_2_FIXES.md](ROUND_2_FIXES.md) for details.
