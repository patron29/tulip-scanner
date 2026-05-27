import React, { useState } from 'react';
import { Package, Store, ShoppingCart, Search, Monitor, ShoppingBag, Target } from 'lucide-react';

// Retailer logo URLs - using official/reliable sources
const retailerLogos = {
  amazon: 'https://logo.clearbit.com/amazon.com',
  walmart: 'https://logo.clearbit.com/walmart.com',
  target: 'https://logo.clearbit.com/target.com',
  ebay: 'https://logo.clearbit.com/ebay.com',
  google: 'https://logo.clearbit.com/google.com',
  bestbuy: 'https://logo.clearbit.com/bestbuy.com',
};

// Fallback icons for each retailer
const retailerIcons = {
  amazon: Package,
  walmart: Store,
  target: Target,
  ebay: ShoppingCart,
  google: Search,
  bestbuy: Monitor,
  default: ShoppingBag
};

const RetailerLogo = ({ retailer, size = 24, className = '' }) => {
  const [imageError, setImageError] = useState(false);

  // Get retailer key from either icon field or name
  const retailerKey = (retailer?.icon || retailer?.name || 'default').toLowerCase().replace(/\s+/g, '');
  const logoUrl = retailerLogos[retailerKey];
  const FallbackIcon = retailerIcons[retailerKey] || retailerIcons.default;

  // If no logo URL or image failed to load, show icon
  if (!logoUrl || imageError) {
    return <FallbackIcon size={size} className={className} />;
  }

  return (
    <img
      src={logoUrl}
      alt={retailer?.name || 'Retailer'}
      width={size}
      height={size}
      className={`object-contain ${className}`}
      onError={() => setImageError(true)}
      style={{ minWidth: size, minHeight: size }}
    />
  );
};

export default RetailerLogo;
