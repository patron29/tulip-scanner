import React, { useState } from 'react';
import { ArrowLeft, Star, Shield, Check, AlertCircle, Lock, Crown, Eye, ImageOff } from 'lucide-react';
import { getScoreColor } from '../utils/helpers';
import { formatProductName, truncateText, smartTruncate } from '../utils/textUtils';
import { checkFeatureAccess, TIER_FEATURES } from '../utils/tierConfig';
import PriceComparison from './PriceComparison';
import CouponList from './CouponList';
import PriceHistoryChart from './PriceHistoryChart';
import RetailerLinks from './RetailerLinks';
import ProductIcon from './icons/ProductIcon';

// Product Image component with fallback
const ProductImage = ({ imageUrl, category, productName }) => {
  const [imageError, setImageError] = useState(false);

  if (!imageUrl || imageError) {
    return (
      <div className="p-4 bg-purple-100 rounded-xl flex-shrink-0">
        <ProductIcon category={category} size={40} className="text-purple-600" />
      </div>
    );
  }

  return (
    <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
      <img
        src={imageUrl}
        alt={productName || 'Product'}
        className="w-full h-full object-cover"
        onError={() => setImageError(true)}
      />
    </div>
  );
};

const ProductDetailScreen = ({
  scannedProduct,
  setCurrentScreen,
  saveProduct,
  savedProducts,
  priceComparison,
  loadingPrices,
  fetchPriceComparison,
  fetchCoupons,
  availableCoupons,
  appliedCoupon,
  setAppliedCoupon,
  setAvailableCoupons,
  userTier = 'free',
  setShowUpgrade,
  showPrices = true,
  onBack // New prop for back navigation
}) => {
  const [showFullDetails, setShowFullDetails] = useState(false);

  if (!scannedProduct) return null;

  const isSaved = savedProducts.find(p => p.barcode === scannedProduct.barcode);

  // Safely get tier limits with fallback to free tier
  const tierConfig = TIER_FEATURES[userTier] || TIER_FEATURES['free'];
  const tierLimits = tierConfig?.limitations || { maxRetailers: 3, maxSavedProducts: 10 };
  
  // Handle back navigation
  const handleBack = () => {
    if (onBack) {
      onBack(); // Use router's goBack
    } else {
      setCurrentScreen('home'); // Fallback
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      <div className="bg-white shadow-lg sticky top-0 z-30">
        <div className="max-w-md mx-auto p-4 flex items-center justify-between">
          <button
            onClick={handleBack}
            className="text-purple-600 hover:text-purple-700 transition-colors p-2 -m-2 rounded-lg hover:bg-purple-50"
            aria-label="Go back"
          >
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-lg font-semibold truncate px-2">Product Analysis</h2>
          <button
            onClick={() => saveProduct(scannedProduct)}
            className={`${isSaved ? 'text-purple-600' : 'text-gray-400'} hover:scale-110 transition-all p-2 -m-2`}
            aria-label={isSaved ? 'Remove from saved' : 'Save product'}
          >
            <Star size={24} className={isSaved ? 'fill-current' : ''} />
          </button>
        </div>
      </div>
      
      <div className="max-w-md mx-auto p-4">
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-4">
          <div className="flex items-start gap-4">
            <ProductImage
              imageUrl={scannedProduct.imageUrl}
              category={scannedProduct.category}
              productName={scannedProduct.name}
            />
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-gray-800 mb-1">
                {formatProductName(scannedProduct.name, scannedProduct.brand, 50)}
              </h3>
              <p className="text-gray-600 truncate">{truncateText(scannedProduct.brand, 30)}</p>
              <p className="text-sm text-gray-500 mt-1 truncate">{scannedProduct.category}</p>
              <p className="text-xs text-gray-400 mt-2 font-mono">Barcode: {scannedProduct.barcode}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star size={20} className="text-yellow-500 fill-current" />
              <span className="font-semibold text-lg">{scannedProduct.rating || 'N/A'}</span>
              {scannedProduct.rating > 0 && <span className="text-gray-500 text-sm">/5</span>}
            </div>
            
            {scannedProduct.isHealthProduct && scannedProduct.healthScore !== null && (
              <div className="flex items-center gap-2">
                <div className={`w-24 h-8 rounded-full ${getScoreColor(scannedProduct.healthScore)} relative overflow-hidden`}>
                  <div className="absolute inset-0 flex items-center justify-center text-white font-semibold">
                    {scannedProduct.healthScore}/100
                  </div>
                </div>
                <span className="text-sm text-gray-600">Health Score</span>
              </div>
            )}
          </div>
        </div>
        
        {scannedProduct.certifications?.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-4">
            <h4 className="font-semibold text-lg mb-3 flex items-center gap-2">
              <Shield size={20} className="text-purple-600" />
              Certifications
            </h4>
            <div className="flex flex-wrap gap-2">
              {scannedProduct.certifications.map((cert, idx) => (
                <span key={idx} className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                  {truncateText(cert, 20)}
                </span>
              ))}
            </div>
          </div>
        )}
        
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-4">
          <h4 className="font-semibold text-lg mb-3">Product Details</h4>
          {scannedProduct.ingredients_text ? (
            <>
              <p className="text-sm text-gray-600 italic">
                {showFullDetails
                  ? scannedProduct.ingredients_text
                  : smartTruncate(scannedProduct.ingredients_text, 200)}
              </p>
              {scannedProduct.ingredients_text?.length > 200 && (
                <button
                  onClick={() => setShowFullDetails(!showFullDetails)}
                  className="text-purple-600 text-sm mt-2 hover:text-purple-700 font-medium"
                >
                  {showFullDetails ? 'Show less' : 'Show more...'}
                </button>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-400 italic">
              No product details available for this item.
            </p>
          )}
        </div>
        
        {/* Only show pros/cons section if data exists */}
        {(scannedProduct.pros?.length > 0 || scannedProduct.cons?.length > 0) && (
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-green-50 rounded-2xl p-4">
              <h5 className="font-semibold text-green-800 mb-2 flex items-center gap-1">
                <Check size={18} />
                Pros
              </h5>
              <ul className="text-sm text-green-700 space-y-1">
                {(scannedProduct.pros || []).map((pro, idx) => (
                  <li key={idx} className="truncate" title={pro}>• {truncateText(pro, 25)}</li>
                ))}
                {(!scannedProduct.pros || scannedProduct.pros.length === 0) && (
                  <li className="text-gray-400 italic">No pros listed</li>
                )}
              </ul>
            </div>

            <div className="bg-orange-50 rounded-2xl p-4">
              <h5 className="font-semibold text-orange-800 mb-2 flex items-center gap-1">
                <AlertCircle size={18} />
                Notes
              </h5>
              <ul className="text-sm text-orange-700 space-y-1">
                {(scannedProduct.cons || []).map((con, idx) => (
                  <li key={idx} className="truncate" title={con}>• {truncateText(con, 25)}</li>
                ))}
                {(!scannedProduct.cons || scannedProduct.cons.length === 0) && (
                  <li className="text-gray-400 italic">No notes listed</li>
                )}
              </ul>
            </div>
          </div>
        )}
        
        {/* Price History Chart - Premium Feature */}
        {checkFeatureAccess(userTier, 'hasPriceHistory') ? (
          <PriceHistoryChart productName={scannedProduct.name} />
        ) : (
          <div className="bg-gray-100 rounded-2xl p-6 mb-4 text-center">
            <Lock size={32} className="text-gray-400 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-800 mb-2">Price History Locked</h3>
            <p className="text-sm text-gray-600 mb-4">
              Track price trends over time with Basic or Premium plans
            </p>
            <button 
              onClick={() => setShowUpgrade && setShowUpgrade(true)}
              className="bg-gradient-to-r from-pink-600 to-purple-600 text-white px-6 py-2 rounded-full text-sm font-semibold hover:shadow-lg transition-all"
            >
              Upgrade to View
            </button>
          </div>
        )}
        
        {/* Price Comparison - Limited for Free Users */}
        {showPrices && tierLimits.maxRetailers > 0 ? (
          <>
            {userTier === 'free' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 flex items-center gap-2">
                <AlertCircle size={16} className="text-yellow-600 flex-shrink-0" />
                <p className="text-sm text-yellow-800">
                  Free users see only {tierLimits.maxRetailers} retailers. Upgrade for full comparison!
                </p>
              </div>
            )}
            <PriceComparison 
              priceComparison={priceComparison}
              loadingPrices={loadingPrices}
              fetchPriceComparison={fetchPriceComparison}
              fetchCoupons={fetchCoupons}
              appliedCoupon={appliedCoupon}
              productName={scannedProduct.name}
              productBrand={scannedProduct.brand}
            />
          </>
        ) : showPrices ? (
          <div className="bg-gray-100 rounded-2xl p-6 mb-4 text-center">
            <Lock size={32} className="text-gray-400 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-800 mb-2">Price Comparison Locked</h3>
            <p className="text-sm text-gray-600 mb-4">
              Compare prices across all retailers with our paid plans
            </p>
            <button
              onClick={() => setShowUpgrade && setShowUpgrade(true)}
              className="bg-gradient-to-r from-pink-600 to-purple-600 text-white px-6 py-2 rounded-full text-sm font-semibold hover:shadow-lg transition-all"
            >
              Upgrade Now
            </button>
          </div>
        ) : (
          <div className="bg-gray-100 rounded-2xl p-6 mb-4 text-center">
            <Eye size={32} className="text-gray-400 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-800 mb-2">Price Display Disabled</h3>
            <p className="text-sm text-gray-600">
              Enable "Show Prices" in Settings to view price comparisons
            </p>
          </div>
        )}

        {/* Online Retailer Links - Always available */}
        <RetailerLinks
          barcode={scannedProduct.barcode}
          productName={scannedProduct.name}
          productBrand={scannedProduct.brand}
        />
        
        {/* Coupons - Basic & Premium Only */}
        {checkFeatureAccess(userTier, 'hasCoupons') ? (
          <CouponList 
            availableCoupons={availableCoupons}
            appliedCoupon={appliedCoupon}
            setAppliedCoupon={setAppliedCoupon}
            setAvailableCoupons={setAvailableCoupons}
          />
        ) : (
          <div className="mt-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 text-center border-2 border-purple-200">
            <Crown size={32} className="text-purple-500 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-800 mb-2">Unlock Exclusive Coupons</h3>
            <p className="text-sm text-gray-600 mb-4">
              Basic and Premium users get access to exclusive deals and coupons that can save you money!
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <div className="bg-white rounded-lg p-3">
                <p className="text-xs text-gray-500">Basic Plan</p>
                <p className="font-bold text-lg">$4.99/mo</p>
              </div>
              <div className="bg-white rounded-lg p-3">
                <p className="text-xs text-gray-500">Premium Plan</p>
                <p className="font-bold text-lg">$9.99/mo</p>
              </div>
            </div>
            <button 
              onClick={() => setShowUpgrade && setShowUpgrade(true)}
              className="mt-4 bg-gradient-to-r from-pink-600 to-purple-600 text-white px-6 py-2 rounded-full text-sm font-semibold hover:shadow-lg transition-all"
            >
              View All Plans
            </button>
          </div>
        )}
        
        {/* Export Data - Basic & Premium Only */}
        {checkFeatureAccess(userTier, 'hasExportData') && (
          <div className="mt-4 text-center">
            <button 
              onClick={() => {
                const exportData = {
                  product: scannedProduct,
                  priceComparison: priceComparison,
                  exportDate: new Date().toISOString()
                };
                const dataStr = JSON.stringify(exportData, null, 2);
                const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
                
                const exportFileDefaultName = `${(scannedProduct.name || 'product').replace(/\s+/g, '_')}_data.json`;
                
                const linkElement = document.createElement('a');
                linkElement.setAttribute('href', dataUri);
                linkElement.setAttribute('download', exportFileDefaultName);
                linkElement.click();
              }}
              className="text-sm text-purple-600 hover:text-purple-700 font-medium"
            >
              Export Product Data
            </button>
          </div>
        )}
        
        {/* Price Alerts - Premium Only */}
        {checkFeatureAccess(userTier, 'hasPriceAlerts') ? (
          <div className="mt-4 bg-purple-50 rounded-lg p-4 text-center">
            <p className="text-sm text-purple-700 font-medium">
              Set up price alerts for this product (Premium feature)
            </p>
          </div>
        ) : userTier === 'basic' && (
          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500">
              Upgrade to Premium for price drop alerts
            </p>
          </div>
        )}
        
        {/* Back to Home Button */}
        <div className="mt-8 mb-4">
          <button
            onClick={handleBack}
            className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft size={20} />
            Back to Products
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailScreen;