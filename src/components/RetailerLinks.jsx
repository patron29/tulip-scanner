import React, { useState, useEffect } from 'react';
import { ExternalLink, Loader } from 'lucide-react';
import { getOnlinePrices } from '../services/productService';
import { retailerLinks as searchLinks } from '../utils/retailers';
import { safeUrl } from '../utils/sanitize';
import RetailerLogo from './icons/RetailerLogo';

const RetailerLinks = ({ product, hasAccount = true }) => {
  const { barcode } = product;
  const [priceData, setPriceData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPrices = async () => {
    if (!barcode) return;
    if (!hasAccount) {
      setPriceData({ retailerLinks: searchLinks(product) });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getOnlinePrices(barcode);
      setPriceData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
  }, [barcode]);

  if (loading) {
    return (
      <p role="status" className="flex items-center gap-3 py-4 text-muted">
        <Loader className="animate-spin" size={22} aria-hidden="true" />
        Finding shops…
      </p>
    );
  }

  if (error) {
    return (
      <section>
        <h2 className="heading">Where to buy</h2>
        <p role="alert" className="mt-2 text-danger">{error}</p>
        <button type="button" onClick={fetchPrices} className="btn-quiet mt-3">Try again</button>
      </section>
    );
  }

  if (!priceData) return null;

  const { onlinePrices, priceStats, retailerLinks } = priceData;
  const hasPrices = onlinePrices?.length > 0;

  return (
    <section>
      <h2 className="heading">Where to buy</h2>

      {priceStats && (
        <p className="mt-1">
          From <strong className="font-bold tabular-nums">${priceStats.lowest}</strong> to{' '}
          <strong className="font-bold tabular-nums">${priceStats.highest}</strong>, average{' '}
          <span className="tabular-nums">${priceStats.average}</span>
        </p>
      )}

      {hasPrices && (
        <ul className="panel mt-3 divide-y divide-line">
          {onlinePrices.slice(0, 5).map((price, idx) => (
            <li key={idx} className="flex min-h-[64px] items-center gap-3 px-4 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{price.retailer}</p>
                <p className="text-sm text-muted">{[price.condition, price.availability].filter(Boolean).join(', ')}</p>
              </div>
              <span className="text-lg font-bold tabular-nums">${price.price.toFixed(2)}</span>
              {safeUrl(price.link) && (
                <a
                  href={safeUrl(price.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="icon-btn"
                  aria-label={`Open ${price.retailer || 'shop'} page in new tab`}
                >
                  <ExternalLink size={18} aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {retailerLinks?.filter((retailer) => safeUrl(retailer.searchUrl)).map((retailer) => (
          <li key={retailer.name}>
            <a
              href={safeUrl(retailer.searchUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="panel flex min-h-[52px] items-center gap-2.5 px-3 font-semibold transition-colors hover:bg-sunken"
            >
              <RetailerLogo retailer={retailer} size={20} className="flex-shrink-0 text-leaf-ink" />
              <span className="min-w-0 flex-1 leading-tight">{retailer.name}</span>
              <ExternalLink size={15} className="flex-shrink-0 text-muted" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-sm text-muted">
        {hasPrices
          ? 'Prices come from online sources and can change. Check them on the shop’s site.'
          : 'Each link searches the shop’s own website.'}
      </p>
    </section>
  );
};

export default RetailerLinks;
