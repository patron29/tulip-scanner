import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, test, expect } from 'vitest';
import PriceComparison from '../components/PriceComparison';
import PriceHistoryChart from '../components/PriceHistoryChart';
import CouponList from '../components/CouponList';

const noop = () => {};

// These screens show numbers from Math.random(), so they must say so.
describe('made-up numbers are labelled', () => {
  const comparison = {
    lowestPrice: '1.00',
    averagePrice: '1.00',
    highestPrice: '1.00',
    retailers: [{ name: 'Target', price: '1.00', shipping: '', availability: 'In Stock', rating: '4.0' }],
  };
  const coupon = { id: '1', code: 'SAVE', description: '', retailer: 'Target', expiresIn: 3, type: 'fixed', value: 5 };

  test.each([
    ['price comparison', <PriceComparison key="p" priceComparison={comparison} fetchCoupons={noop} fetchPriceComparison={noop} />],
    ['price history', <PriceHistoryChart key="h" productName="Cola" />],
    ['coupons', <CouponList key="c" availableCoupons={[coupon]} setAppliedCoupon={noop} setAvailableCoupons={noop} />],
  ])('%s', (_name, element) => {
    render(element);
    expect(screen.getByRole('note')).toHaveTextContent(/sample data/i);
  });
});
