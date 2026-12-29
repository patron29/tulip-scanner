import React from 'react';
import { Loader, ScanBarcode } from 'lucide-react';
import { TIER_FEATURES } from '../utils/tierConfig';
import ProductRow from './ProductRow';
import TulipMark from './TulipMark';
import { Meter } from './ui';

const LATEST = 4;

const HomeScreen = ({
  setCurrentScreen,
  manualBarcode,
  setManualBarcode,
  searchByBarcode,
  isLoading,
  error,
  savedProducts,
  setScannedProduct,
  user,
  remainingScans,
  setShowLogin,
  compactView = false,
}) => {
  const outOfScans = Boolean(user) && remainingScans === 0;
  const monthlyScans = TIER_FEATURES[user?.tier || 'free'].scansPerMonth;
  const latest = savedProducts.slice(-LATEST).reverse();

  const handleSearch = (event) => {
    event.preventDefault();
    searchByBarcode();
  };

  return (
    <div>
      <section className="relative overflow-hidden rounded-b-[2rem] bg-butter text-butter-ink md:mx-6 md:mt-6 md:rounded-[2rem]">
        <TulipMark className="absolute -bottom-8 right-2 h-32 w-28 min-[380px]:h-44 min-[380px]:w-36 sm:right-10 sm:h-56 sm:w-44 lg:-bottom-10 lg:right-24 lg:h-80 lg:w-64" />
        <div className="relative mx-auto max-w-2xl px-4 pb-8 pt-4 sm:px-6 md:pt-8 lg:max-w-5xl lg:py-12">
          <h1 className="max-w-[15ch] text-4xl font-extrabold leading-[1.05] tracking-tight lg:text-6xl">
            Know what you&rsquo;re buying
          </h1>
          <p className="mt-3 max-w-[24ch] text-base font-medium sm:max-w-md lg:text-lg">
            Scan a barcode to see what&rsquo;s in it and where to buy it.
          </p>
          {outOfScans ? (
            <div className="mt-6 max-w-[11.5rem] min-[380px]:max-w-[14rem]">
              <button type="button" onClick={() => setCurrentScreen('subscription')} className="btn-primary w-full px-3">
                See plans
              </button>
              <p className="mt-2 text-sm font-medium">No scans left this month.</p>
            </div>
          ) : (
            <button type="button" onClick={() => setCurrentScreen('scanner')} className="btn-primary mt-6 min-h-[56px] px-7 text-lg">
              <ScanBarcode size={24} aria-hidden="true" />
              Scan a product
            </button>
          )}
        </div>
      </section>

      <div className="screen grid gap-8 pt-6 lg:max-w-5xl lg:grid-cols-2 lg:gap-x-16 lg:pt-10">
        <div className="space-y-8">
        {user && (
          <div>
            <p className="mb-2 flex items-baseline justify-between text-sm font-medium">
              {remainingScans === 'Unlimited' ? (
                <span>Unlimited scans</span>
              ) : (
                <>
                  <span>
                    <strong className="text-base font-bold">{remainingScans}</strong> of {monthlyScans} scans left
                  </span>
                  <span className="text-muted">this month</span>
                </>
              )}
            </p>
            {remainingScans !== 'Unlimited' && (
              <Meter value={remainingScans} max={monthlyScans} label="Scans left this month" />
            )}
          </div>
        )}

        <form onSubmit={handleSearch}>
            <label htmlFor="home-barcode-input" className="heading block">No camera? Type the barcode</label>
            <div className="mt-3 flex gap-2">
              <input
                id="home-barcode-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="8 to 14 digits"
                className="field min-w-0 flex-1 tabular-nums"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                disabled={outOfScans}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'home-barcode-error' : undefined}
              />
              <button type="submit" disabled={isLoading || outOfScans} className="btn-quiet w-28 whitespace-nowrap" aria-label={isLoading ? 'Searching' : undefined}>
                {isLoading ? <Loader className="animate-spin" size={20} aria-hidden="true" /> : 'Look up'}
              </button>
            </div>
            {error && <p id="home-barcode-error" role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
        </form>
        </div>

        {user || savedProducts.length > 0 ? (
          <section className="lg:row-span-2">
            <div className="flex items-center justify-between">
              <h2 className="heading">Saved products</h2>
              {savedProducts.length > LATEST && (
                <button type="button" onClick={() => setCurrentScreen('saved')} className="link">
                  See all {savedProducts.length}
                </button>
              )}
            </div>
            {latest.length === 0 ? (
              <p className="mt-2 text-muted">Nothing saved yet. Scan a product, then tap Save to keep it here.</p>
            ) : (
              <ul className="panel mt-3 divide-y divide-line overflow-hidden">
                {latest.map((product) => (
                  <ProductRow key={product.barcode} product={product} onOpen={setScannedProduct} compact={compactView} />
                ))}
              </ul>
            )}
          </section>
        ) : (
          <section className="lg:row-span-2">
            <h2 className="heading">What a scan tells you</h2>
            <dl className="mt-3 divide-y divide-line border-y border-line">
              {[
                ['What it is', 'Name, brand and category, for food, care and many other products.'],
                ['What’s in it', 'Ingredients, allergens and nutrition.'],
                ['Where to buy it', 'Links that search the big shops for that exact product.'],
              ].map(([term, text]) => (
                <div key={term} className="py-4 sm:flex sm:gap-6">
                  <dt className="font-bold sm:w-40">{term}</dt>
                  <dd className="text-muted">{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {!user && (
          <p className="text-muted">
            You don&rsquo;t need an account. What you save stays in this browser.{' '}
            <button type="button" onClick={() => setShowLogin('register')} className="link">Create an account</button>
          </p>
        )}
      </div>
    </div>
  );
};

export default HomeScreen;
