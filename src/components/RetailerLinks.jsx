import React, { useState, useEffect } from 'react';
import { ExternalLink, Loader, ShoppingCart, RefreshCw } from 'lucide-react';
import { getOnlinePrices } from '../services/productService';
import { safeUrl } from '../utils/sanitize';
import RetailerLogo from './icons/RetailerLogo';

const RetailerLinks = ({ barcode, productName, productBrand }) => {
  const [priceData, setPriceData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPrices = async () => {
    if (!barcode) return;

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
      <div className="mt-6 bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <Loader className="animate-spin text-purple-600" size={32} />
          <span className="ml-3 text-gray-600">Finding shops...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-6 bg-white rounded-2xl shadow-lg p-6">
        <div className="text-center py-4">
          <p role="alert" className="text-red-700 mb-3">{error}</p>
          <button
            onClick={fetchPrices}
            className="text-purple-600 hover:text-purple-700 flex items-center gap-2 mx-auto"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!priceData) return null;

  const { onlinePrices, priceStats, retailerLinks } = priceData;

  return (
    <div className="mt-6 bg-white rounded-2xl shadow-lg p-6">
      <h4 className="font-semibold text-lg mb-4 flex items-center justify-between">
        <span className="flex items-center gap-2">
          <ShoppingCart size={20} className="text-purple-600" />
          Shop Online
        </span>
        <button
          onClick={fetchPrices}
          className="text-sm text-purple-600 hover:text-purple-700 flex items-center gap-1"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </h4>

      {/* Price Stats */}
      {priceStats && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-green-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-600">Lowest</p>
            <p className="text-lg font-bold text-green-600">${priceStats.lowest}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-600">Average</p>
            <p className="text-lg font-bold text-blue-600">${priceStats.average}</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-600">Highest</p>
            <p className="text-lg font-bold text-orange-600">${priceStats.highest}</p>
          </div>
        </div>
      )}

      {/* Online Prices from API */}
      {onlinePrices && onlinePrices.length > 0 && (
        <div className="mb-6">
          <h5 className="text-sm font-medium text-gray-700 mb-3">Available Prices</h5>
          <div className="space-y-2">
            {onlinePrices.slice(0, 5).map((price, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div>
                  <p className="font-medium text-gray-800">{price.retailer}</p>
                  <p className="text-xs text-gray-500">{price.condition} • {price.availability}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-gray-800">
                    ${price.price.toFixed(2)}
                  </span>
                  {safeUrl(price.link) && (
                    <a
                      href={safeUrl(price.link)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-600 hover:text-purple-700"
                      aria-label={`Open ${price.retailer || 'retailer'} page in new tab`}
                    >
                      <ExternalLink size={18} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Retailer Search Links */}
      <div>
        <h5 className="text-sm font-medium text-gray-700 mb-3">
          {onlinePrices?.length > 0 ? 'Search More Retailers' : 'Search Online Retailers'}
        </h5>
        <div className="grid grid-cols-2 gap-3">
          {retailerLinks?.filter((retailer) => safeUrl(retailer.searchUrl)).map((retailer, idx) => (
            <a
              key={idx}
              href={safeUrl(retailer.searchUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
              style={{ borderLeftColor: retailer.color, borderLeftWidth: '4px' }}
            >
              <RetailerLogo retailer={retailer} size={24} />
              <span className="font-medium text-gray-700 flex-1">{retailer.name}</span>
              <ExternalLink size={16} className="text-gray-400" />
            </a>
          ))}
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-4 text-center">
        {onlinePrices?.length > 0
          ? 'Prices are from online sources and may vary. Click to verify on retailer site.'
          : "These links search each shop's own website."}
      </p>
    </div>
  );
};

export default RetailerLinks;
