import React from 'react';

const GRADES = ['A', 'B', 'C', 'D', 'E'];
const GRADE_COLOR = { A: 'bg-leaf text-white', B: 'bg-leaf text-white', C: 'bg-butter text-butter-ink', D: 'bg-danger text-white', E: 'bg-danger text-white' };

const sentence = (words) => {
  const text = words.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// What to know about facts that were copied from a label
const LABEL_NOTES = {
  food: 'It does not list allergens separately. If you have an allergy, go by the label on the product, not by this page.',
  medicine: 'For how to use it and its warnings, go by the package, not by this page.',
  supplement: 'Labels change. Go by the one on your bottle, not by this page.',
};

/** Allergens, Nutri-Score and nutrition, for products that have them. */
const ProductFacts = ({ product }) => {
  const { allergens = [], traces = [], nutrition = [], nutriScore, source } = product;
  const isFood = source?.name === 'Open Food Facts';
  if (!source) return null;

  return (
    <>
      {isFood && (
        <section className="panel p-4">
          <h2 className="font-bold">Allergens</h2>
          <p className="mt-1">
            {allergens.length > 0 ? <strong>{sentence(allergens)}</strong> : 'None are listed here. That does not mean there are none.'}
          </p>
          {traces.length > 0 && <p className="mt-1">May contain traces of {traces.join(', ')}.</p>}
          <p className="mt-2 text-sm text-muted">If you have an allergy, go by the label on the product, not by this page.</p>
        </section>
      )}

      {(nutrition.length > 0 || nutriScore) && (
        <section>
          <h2 className="heading">Nutrition</h2>
          {nutriScore && (
            <div className="mt-3">
              <p>
                Nutri-Score <strong>{nutriScore}</strong>, on a scale from A (best) to E.
              </p>
              <div className="mt-2 flex gap-1.5" aria-hidden="true">
                {GRADES.map((grade) => (
                  <span
                    key={grade}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg font-bold ${
                      grade === nutriScore ? GRADE_COLOR[grade] : 'bg-sunken text-muted'
                    }`}
                  >
                    {grade}
                  </span>
                ))}
              </div>
            </div>
          )}
          {nutrition.length > 0 && (
            <table className="mt-4 w-full">
              <caption className="pb-2 text-left text-sm text-muted">In 100 g or 100 ml</caption>
              <tbody className="divide-y divide-line border-y border-line">
                {nutrition.map(({ name, value, unit }) => (
                  <tr key={name}>
                    <th scope="row" className="py-2.5 text-left font-normal">{name}</th>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{value} {unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      <p className="text-sm text-muted">
        These facts come from{' '}
        <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
          {source.name}<span className="sr-only"> (opens in a new tab)</span>
        </a>
        {LABEL_NOTES[source.kind]
          ? <>, a US government database of product labels. {LABEL_NOTES[source.kind]}</>
          : ', a free database that volunteers write. They can be out of date or wrong.'}
        {product.photoSource && (
          <>
            {' '}The photo is from{' '}
            <a href={product.photoSource.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
              {product.photoSource.name}<span className="sr-only"> (opens in a new tab)</span>
            </a>
            .
          </>
        )}
      </p>
    </>
  );
};

export default ProductFacts;
