export const getScoreColor = (score) => {
  if (score >= 80) return 'bg-green-500';
  if (score >= 60) return 'bg-yellow-500';
  return 'bg-red-500';
};

export const detectProductCategory = (productName, brand) => {
  const name = productName.toLowerCase();
  const brandLower = brand.toLowerCase();
  
  if (name.includes('laptop') || name.includes('macbook') || brandLower.includes('apple')) return 'electronics';
  if (name.includes('shirt') || name.includes('shoe') || brandLower.includes('nike')) return 'clothing';
  if (name.includes('pot') || name.includes('vacuum')) return 'home';
  if (name.includes('yoga') || name.includes('resistance')) return 'sports';
  return 'general';
};

export const getBasePrice = (category) => {
  const prices = {
    electronics: 500 + Math.random() * 1500,
    clothing: 20 + Math.random() * 180,
    home: 50 + Math.random() * 450,
    sports: 15 + Math.random() * 185,
    general: 10 + Math.random() * 490
  };
  return prices[category] || prices.general;
};

export const getShippingInfo = (retailerName, price) => {
  if (price > 35 || retailerName === 'Amazon') return 'Free Shipping';
  
  // Fix floating-point arithmetic
  const shippingCost = 5 + Math.random() * 10;
  return `$${shippingCost.toFixed(2)} shipping`;
};

// Fixed function with proper floating-point handling
export const applyCouponToPrice = (price, coupon) => {
  // Convert string price to number and handle edge cases
  const priceNum = parseFloat(price);
  if (isNaN(priceNum) || priceNum < 0) {
    return price;
  }
  
  let finalPrice = priceNum;
  
  if (coupon.type === 'percentage') {
    // Handle percentage discount with proper rounding
    const discount = priceNum * (coupon.value / 100);
    finalPrice = priceNum - discount;
  } else if (coupon.type === 'fixed') {
    // Handle fixed discount
    finalPrice = priceNum - coupon.value;
  }
  
  // Ensure price doesn't go negative and round to 2 decimal places
  finalPrice = Math.max(0, finalPrice);
  
  // Use proper rounding to avoid floating-point issues
  return (Math.round(finalPrice * 100) / 100).toFixed(2);
};