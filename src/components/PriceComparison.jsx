import React from 'react';
import { Loader } from 'lucide-react';
import { applyCouponToPrice } from '../utils/helpers';
import RetailerLogo from './icons/RetailerLogo';
import SampleDataNote from './SampleDataNote';

const PriceComparison = ({
  priceComparison,
  loadingPrices,
  fetchPriceComparison,
  fetchCoupons,
  appliedCoupon,
  productName,
  productBrand,
  hasCoupons = false,
  retailerLimit = Infinity,
}) => (
  <section>
    <div className="flex min-h-[44px] items-center justify-between">
      <h2 className="heading">Compare prices</h2>
      {priceComparison && !loadingPrices && (
        <button type="button" onClick={() => fetchPriceComparison(productName, productBrand)} className="link">
          Refresh
        </button>
      )}
    </div>

    {loadingPrices ? (
      <p role="status" className="flex items-center gap-3 py-6 text-muted">
        <Loader className="animate-spin" size={22} aria-hidden="true" />
        Checking prices…
      </p>
    ) : priceComparison ? (
      <>
        <SampleDataNote>
          These prices, ratings and stock levels are made up. They are not from the shops.
        </SampleDataNote>
        <p>
          From <strong className="font-bold tabular-nums">${priceComparison.lowestPrice}</strong> to{' '}
          <strong className="font-bold tabular-nums">${priceComparison.highestPrice}</strong>, average{' '}
          <span className="tabular-nums">${priceComparison.averagePrice}</span>
        </p>
        <ul className="panel mt-3 divide-y divide-line">
          {priceComparison.retailers.map((retailer, index) => {
            const discounted = appliedCoupon?.retailer === retailer.name;
            return (
              <li key={retailer.name} className="flex items-start gap-3 p-4">
                <RetailerLogo retailer={retailer} size={22} className="mt-0.5 flex-shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{retailer.name}</p>
                  <p className="text-sm text-muted">
                    {[retailer.shipping, retailer.availability].filter(Boolean).join(', ')}
                  </p>
                  {hasCoupons && (
                    <button type="button" onClick={() => fetchCoupons(productName, productBrand, retailer.name)} className="link text-sm">
                      Find coupons
                    </button>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold tabular-nums">
                    {discounted && <s className="mr-2 text-sm font-normal text-muted">${retailer.price}</s>}
                    ${discounted ? applyCouponToPrice(retailer.price, appliedCoupon) : retailer.price}
                  </p>
                  {index === 0 && !appliedCoupon && <p className="text-sm font-semibold text-leaf-ink">Lowest</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </>
    ) : (
      <button type="button" onClick={() => fetchPriceComparison(productName, productBrand)} className="btn-quiet mt-2 w-full">
        {retailerLimit === Infinity ? 'Check all shops' : `Check ${retailerLimit} shops`}
      </button>
    )}
  </section>
);

export default PriceComparison;
