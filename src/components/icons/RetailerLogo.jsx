import React from 'react';
import { Package, Store, ShoppingCart, Search, Monitor, ShoppingBag, Target } from 'lucide-react';

const retailerIcons = {
  amazon: Package,
  walmart: Store,
  target: Target,
  ebay: ShoppingCart,
  google: Search,
  bestbuy: Monitor,
};

const RetailerLogo = ({ retailer, size = 24, className = '' }) => {
  const key = (retailer?.icon || retailer?.name || '').toLowerCase().replace(/\s+/g, '');
  const Icon = retailerIcons[key] || ShoppingBag;
  return <Icon size={size} className={className} aria-hidden="true" />;
};

export default RetailerLogo;
