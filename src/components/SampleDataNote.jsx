import React from 'react';
import { Info } from 'lucide-react';

// Shown wherever the numbers come from services/priceService.js, which makes
// them up until there is a real price source.
const SampleDataNote = ({ children }) => (
  <p role="note" className="mb-4 flex items-start gap-2 rounded-xl bg-butter p-3 text-sm text-butter-ink">
    <Info size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
    <span>
      <strong>Sample data.</strong> {children}
    </span>
  </p>
);

export default SampleDataNote;
