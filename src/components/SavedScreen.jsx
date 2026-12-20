import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { TIER_FEATURES } from '../utils/tierConfig';
import ProductRow from './ProductRow';
import { ScreenHeader } from './ui';

const SavedScreen = ({ savedProducts, onOpen, onScan, user, compactView = false }) => {
  const [query, setQuery] = useState('');
  const limit = TIER_FEATURES[user?.tier || 'free'].limitations.maxSavedProducts;

  const shown = useMemo(() => {
    const wanted = query.trim().toLowerCase();
    return [...savedProducts]
      .reverse()
      .filter((product) =>
        [product.name, product.brand, product.category].some((text) => text?.toLowerCase().includes(wanted))
      );
  }, [savedProducts, query]);

  return (
    <div>
      <ScreenHeader title="Saved">
        <span className="pr-2 text-sm font-medium text-muted">
          {savedProducts.length}{limit === Infinity ? '' : ` of ${limit}`}
        </span>
      </ScreenHeader>
      <div className="screen">
        {!user && savedProducts.length > 0 && (
          <p className="mb-4 text-sm text-muted">Saved in this browser only.</p>
        )}
        {savedProducts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="heading">Nothing saved yet</p>
            <p className="mx-auto mt-1 max-w-xs text-muted">Scan a product, then tap Save to keep it here.</p>
            <button type="button" onClick={onScan} className="btn-primary mt-6">Scan a product</button>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute left-4 top-[15px] text-muted" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search saved products"
                placeholder="Name, brand or category"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="field pl-11"
              />
            </div>
            {shown.length === 0 ? (
              <p className="py-10 text-center text-muted">No saved product matches &ldquo;{query.trim()}&rdquo;.</p>
            ) : (
              <ul className="panel mt-4 divide-y divide-line overflow-hidden">
                {shown.map((product) => (
                  <ProductRow key={product.barcode} product={product} onOpen={onOpen} compact={compactView} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SavedScreen;
