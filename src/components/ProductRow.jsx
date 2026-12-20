import React from 'react';
import { ChevronRight, Star } from 'lucide-react';
import ProductIcon from './icons/ProductIcon';

const ProductRow = ({ product, onOpen, compact = false }) => (
  <li>
    <button
      type="button"
      onClick={() => onOpen(product)}
      className={`flex w-full items-center gap-3 px-3 text-left transition-colors hover:bg-sunken ${compact ? 'min-h-[52px] py-1.5' : 'min-h-[72px] py-3'}`}
    >
      <span className={`flex flex-shrink-0 items-center justify-center rounded-xl bg-petal-soft text-petal-ink ${compact ? 'h-9 w-9' : 'h-12 w-12'}`}>
        <ProductIcon category={product.category} size={compact ? 18 : 22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{product.name}</span>
        <span className="block truncate text-sm text-muted">{product.brand}</span>
      </span>
      {product.rating > 0 && (
        <span className="flex items-center gap-1 text-sm font-semibold tabular-nums">
          <Star size={14} className="fill-current text-petal" aria-hidden="true" />
          {product.rating}
          <span className="sr-only"> out of 5 stars</span>
        </span>
      )}
      <ChevronRight size={18} className="flex-shrink-0 text-muted" aria-hidden="true" />
    </button>
  </li>
);

export default ProductRow;
