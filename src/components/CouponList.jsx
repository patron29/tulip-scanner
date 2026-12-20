import React from 'react';
import SampleDataNote from './SampleDataNote';

const worth = ({ type, value }) =>
  type === 'percentage' ? `${value}% off` : type === 'fixed' ? `$${value} off` : 'Free shipping';

const CouponList = ({ availableCoupons, appliedCoupon, setAppliedCoupon, setAvailableCoupons }) => {
  if (availableCoupons.length === 0) return null;

  return (
    <section>
      <div className="flex min-h-[44px] items-center justify-between">
        <h2 className="heading">Coupons</h2>
        <button
          type="button"
          onClick={() => {
            setAvailableCoupons([]);
            setAppliedCoupon(null);
          }}
          className="link"
          aria-label="Clear coupons"
        >
          Clear
        </button>
      </div>
      <SampleDataNote>These coupon codes are examples. They do not work in shops.</SampleDataNote>
      <div className="space-y-3">
        {availableCoupons.map((coupon) => {
          const isApplied = appliedCoupon?.id === coupon.id;
          return (
            <button
              key={coupon.id}
              type="button"
              aria-pressed={isApplied}
              onClick={() => setAppliedCoupon(isApplied ? null : coupon)}
              className={`flex w-full items-start justify-between gap-4 rounded-2xl border-2 p-4 text-left transition-colors ${
                isApplied ? 'border-leaf bg-leaf-soft' : 'border-dashed border-line bg-surface hover:border-leaf'
              }`}
            >
              <span>
                <span className="block font-bold tracking-wide">{coupon.code}</span>
                <span className="block">{coupon.description}</span>
                <span className="mt-1 block text-sm text-muted">
                  {coupon.retailer}, {coupon.expiresIn} days left
                </span>
              </span>
              <span className="flex-shrink-0 font-bold text-leaf-ink">{worth(coupon)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default CouponList;
