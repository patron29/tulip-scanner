import React, { useMemo } from 'react';
import SampleDataNote from './SampleDataNote';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

// Made-up history until there is a real price source
const samplePrices = () => {
  const base = 50 + Math.random() * 150;
  return MONTHS.map((month, index) => ({
    month,
    price: Math.max(10, base + (Math.random() - 0.5) * 20 + index * 2),
  }));
};

const PriceHistoryChart = ({ productName }) => {
  // Kept for as long as the product is on screen, so the bars do not jump
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const prices = useMemo(() => samplePrices(), [productName]);
  const highest = Math.max(...prices.map(({ price }) => price));
  const latest = prices.at(-1).price;
  const change = ((latest - prices[0].price) / prices[0].price) * 100;

  return (
    <section>
      <h2 className="heading">Price history</h2>
      <div className="mt-2">
        <SampleDataNote>This price history is made up. It is not this product&rsquo;s real price.</SampleDataNote>
      </div>
      <p>
        <strong className="text-2xl font-extrabold tabular-nums">${latest.toFixed(2)}</strong>{' '}
        <span className="text-muted">
          {change >= 0 ? 'up' : 'down'} {Math.abs(change).toFixed(1)}% in six months
        </span>
      </p>
      <ol className="mt-4 flex items-end gap-2">
        {prices.map(({ month, price }, index) => (
          <li key={month} className="flex-1 text-center text-xs text-muted">
            <span className="mb-1 block tabular-nums">${Math.round(price)}</span>
            <span
              className={`block rounded-t-md ${index === prices.length - 1 ? 'bg-leaf' : 'bg-leaf/30'}`}
              style={{ height: `${(price / highest) * 96}px` }}
            />
            <span className="mt-1.5 block">{month}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default PriceHistoryChart;
