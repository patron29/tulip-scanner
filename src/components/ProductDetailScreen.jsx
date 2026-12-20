import React, { useState } from 'react';
import { Bookmark, Check, Minus, Star } from 'lucide-react';
import { smartTruncate } from '../utils/textUtils';
import { checkFeatureAccess, TIER_FEATURES } from '../utils/tierConfig';
import PriceComparison from './PriceComparison';
import CouponList from './CouponList';
import PriceHistoryChart from './PriceHistoryChart';
import ProductFacts from './ProductFacts';
import RetailerLinks from './RetailerLinks';
import ProductIcon from './icons/ProductIcon';
import { ScreenHeader } from './ui';

// Product picture, or the category icon when there is none
const ProductImage = ({ imageUrl, category, productName }) => {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-petal-soft text-petal-ink">
      {!imageUrl || imageError ? (
        <ProductIcon category={category} size={40} />
      ) : (
        <img
          src={imageUrl}
          alt={productName || 'Product'}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      )}
    </div>
  );
};

const scoreWord = (score) => (score >= 80 ? 'Good' : score >= 60 ? 'Fair' : 'Poor');
const scoreColor = (score) => (score >= 80 ? 'bg-leaf' : score >= 60 ? 'bg-amber-500' : 'bg-danger');

const HealthScore = ({ score }) => (
  <div className="panel p-4">
    <div className="flex items-baseline justify-between">
      <h2 className="font-bold">Health score</h2>
      <p>
        <span className="font-semibold">{scoreWord(score)}</span>
        <span className="ml-2 tabular-nums text-muted">{score} out of 100</span>
      </p>
    </div>
    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
      <div className={`h-full rounded-full ${scoreColor(score)}`} style={{ width: `${score}%` }} />
    </div>
  </div>
);

const PointList = ({ title, points, Icon, tone }) =>
  points?.length > 0 && (
    <div>
      <h2 className="heading">{title}</h2>
      <ul className="mt-2 space-y-2">
        {points.map((point) => (
          <li key={point} className="flex gap-2">
            <Icon size={18} className={`mt-1 flex-shrink-0 ${tone}`} aria-hidden="true" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );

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
  hasAccount = true,
  setShowUpgrade,
  showPrices = true,
  onBack,
}) => {
  const [showFullDetails, setShowFullDetails] = useState(false);

  if (!scannedProduct) return null;

  const isSaved = savedProducts.some((p) => p.barcode === scannedProduct.barcode);
  const { maxRetailers } = (TIER_FEATURES[userTier] || TIER_FEATURES.free).limitations;
  const hasHistory = checkFeatureAccess(userTier, 'hasPriceHistory');
  const hasCoupons = checkFeatureAccess(userTier, 'hasCoupons');
  const details = scannedProduct.ingredients_text;

  const exportProduct = () => {
    const data = JSON.stringify(
      { product: scannedProduct, priceComparison, exportDate: new Date().toISOString() },
      null,
      2
    );
    const link = document.createElement('a');
    link.setAttribute('href', `data:application/json;charset=utf-8,${encodeURIComponent(data)}`);
    link.setAttribute('download', `${(scannedProduct.name || 'product').replace(/\s+/g, '_')}_data.json`);
    link.click();
  };

  return (
    <div>
      <ScreenHeader title="Product" onBack={onBack || (() => setCurrentScreen('home'))} backLabel="Go back">
        <button
          type="button"
          onClick={() => saveProduct(scannedProduct)}
          aria-pressed={isSaved}
          className={`flex min-h-[44px] items-center gap-1.5 rounded-full px-4 font-semibold transition-colors ${
            isSaved ? 'bg-leaf-soft text-leaf-ink' : 'text-ink hover:bg-sunken'
          }`}
        >
          <Bookmark size={20} className={isSaved ? 'fill-current' : ''} aria-hidden="true" />
          {isSaved ? 'Saved' : 'Save'}
        </button>
      </ScreenHeader>

      <div className="screen space-y-8">
        <div className="flex items-center gap-4">
          <ProductImage
            imageUrl={scannedProduct.imageUrl}
            category={scannedProduct.category}
            productName={scannedProduct.name}
          />
          <div className="min-w-0">
            {scannedProduct.brand !== 'Unknown Brand' && <p className="font-medium text-muted">{scannedProduct.brand}</p>}
            <h2 className="break-words text-2xl font-extrabold leading-tight tracking-tight">{scannedProduct.name}</h2>
            {scannedProduct.rating > 0 && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
                <Star size={16} className="fill-current text-petal" aria-hidden="true" />
                {scannedProduct.rating} <span className="font-normal text-muted">out of 5</span>
              </p>
            )}
          </div>
        </div>

        {scannedProduct.isHealthProduct && Number.isFinite(scannedProduct.healthScore) && (
          <HealthScore score={scannedProduct.healthScore} />
        )}

        {(scannedProduct.pros?.length > 0 || scannedProduct.cons?.length > 0) && (
          <div className="grid gap-6 sm:grid-cols-2">
            <PointList title="Good to know" points={scannedProduct.pros} Icon={Check} tone="text-leaf-ink" />
            <PointList title="Watch out for" points={scannedProduct.cons} Icon={Minus} tone="text-petal-ink" />
          </div>
        )}

        <RetailerLinks product={scannedProduct} hasAccount={hasAccount} />

        <section>
          <h2 className="heading">What&rsquo;s in it</h2>
          {details ? (
            <>
              <p className="mt-2 max-w-prose leading-relaxed">
                {showFullDetails ? details : smartTruncate(details, 200)}
              </p>
              {details.length > 200 && (
                <button type="button" onClick={() => setShowFullDetails(!showFullDetails)} className="link">
                  {showFullDetails ? 'Show less' : 'Show all'}
                </button>
              )}
            </>
          ) : (
            <p className="mt-2 text-muted">We don&rsquo;t have details for this product.</p>
          )}
          {scannedProduct.certifications?.length > 0 && (
            <ul aria-label="Certifications" className="mt-3 flex flex-wrap gap-2">
              {scannedProduct.certifications.map((name) => (
                <li key={name} className="rounded-full bg-leaf-soft px-3 py-1 text-sm font-semibold text-leaf-ink">{name}</li>
              ))}
            </ul>
          )}
          <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
            {[['Category', scannedProduct.category], ['Barcode', scannedProduct.barcode]].map(([term, value]) =>
              value ? (
                <div key={term} className="flex justify-between gap-4 py-3">
                  <dt className="text-muted">{term}</dt>
                  <dd className="text-right font-medium tabular-nums">{value}</dd>
                </div>
              ) : null
            )}
          </dl>
        </section>

        <ProductFacts product={scannedProduct} />

        {!hasAccount ? null : showPrices ? (
          <PriceComparison
            priceComparison={priceComparison}
            loadingPrices={loadingPrices}
            fetchPriceComparison={fetchPriceComparison}
            fetchCoupons={fetchCoupons}
            appliedCoupon={appliedCoupon}
            productName={scannedProduct.name}
            productBrand={scannedProduct.brand}
            hasCoupons={hasCoupons}
            retailerLimit={maxRetailers}
          />
        ) : (
          <p className="text-sm text-muted">Prices are hidden. Turn on &ldquo;Show prices&rdquo; in Settings to see them.</p>
        )}

        {hasCoupons && (
          <CouponList
            availableCoupons={availableCoupons}
            appliedCoupon={appliedCoupon}
            setAppliedCoupon={setAppliedCoupon}
            setAvailableCoupons={setAvailableCoupons}
          />
        )}

        {hasHistory && showPrices && <PriceHistoryChart productName={scannedProduct.name} />}

        {/* One offer, not one for every locked feature */}
        {hasAccount && !hasHistory && (
          <section className="rounded-2xl bg-petal-soft p-5 text-petal-ink">
            <h2 className="text-lg font-bold">More on the Basic plan</h2>
            <p className="mt-1">Compare every shop, see price history and get coupons for ${TIER_FEATURES.basic.price} a month.</p>
            <button type="button" onClick={() => setShowUpgrade?.(true)} className="btn-primary mt-4">Compare plans</button>
          </section>
        )}

        {checkFeatureAccess(userTier, 'hasExportData') && (
          <button type="button" onClick={exportProduct} className="link">Export product data</button>
        )}
      </div>
    </div>
  );
};

export default ProductDetailScreen;
