import React from 'react';
import {
  Package,
  Store,
  Target,
  ShoppingCart,
  Search,
  Monitor,
  ShoppingBag
} from 'lucide-react';

// Map retailer identifiers to Lucide icons
const retailerIcons = {
  amazon: Package,
  walmart: Store,
  target: Target,
  ebay: ShoppingCart,
  google: Search,
  bestbuy: Monitor,
  default: ShoppingBag
};

const RetailerIcon = ({ retailer, size = 20, className = '' }) => {
  // Handle both icon identifier and retailer name
  const iconKey = (retailer?.icon || retailer?.name || 'default').toLowerCase();
  const Icon = retailerIcons[iconKey] || retailerIcons.default;

  return <Icon size={size} className={className} />;
};

export default RetailerIcon;
