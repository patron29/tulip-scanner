// Ingredients from US government databases, for products the Open Food Facts
// family does not know: medicine and sun care (FDA), supplements (NIH) and
// packaged food (USDA). The first two answer browsers directly without a key.
// The USDA needs a key, so our own API asks it (server/routes/foods.js).
import { config } from '../utils/config';
import { normalizeDisplayText } from '../utils/sanitize';

const TIMEOUT = 8000;
const FDA = 'https://api.fda.gov/drug/label.json';
const NIH = 'https://api.ods.od.nih.gov/dsld/v9';

const text = (value, max = 5000) => normalizeDisplayText(typeof value === 'string' ? value : '', max);

// The same barcode is written with 12, 13 or 14 digits, zeros in front.
const digits = (value) => String(value ?? '').replace(/\D/g, '').replace(/^0+/, '');

// null means "does not know it", which is also what a 404 says.
const getJson = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
  return response.ok ? response.json() : null;
};

const product = (barcode, facts) => ({
  imageUrl: null,
  certifications: [],
  allergens: [],
  traces: [],
  nutrition: [],
  nutriScore: null,
  rating: 0,
  ...facts,
  barcode,
  name: facts.name || 'Unknown Product',
  brand: facts.brand || 'Unknown Brand',
});

// Labels repeat their own heading inside the text.
const withoutHeading = (value) =>
  text(value?.[0]).replace(/^(in)?active ingredients?\b\s*(\([^)]*\))?\s*(purposes?\b)?[\s:]*/i, '');

const fromFda = async (barcode) => {
  const upc = digits(barcode).padStart(13, '0');
  const data = await getJson(`${FDA}?search=openfda.upc:"${upc}"+AND+openfda.product_type:OTC&sort=effective_time:desc&limit=10`);
  const labels = data?.results ?? [];
  // Some barcodes stand on the labels of different products. With medicine a
  // wrong answer is worse than none.
  const names = new Set(labels.map((label) => text(label.openfda?.brand_name?.[0], 200).toLowerCase()));
  if (names.size !== 1) return null;

  const [label] = labels;
  const active = withoutHeading(label.active_ingredient);
  const inactive = withoutHeading(label.inactive_ingredient);
  if (!active && !inactive) return null;
  return product(barcode, {
    name: text(label.openfda.brand_name?.[0], 200),
    brand: text(label.openfda.manufacturer_name?.[0], 100),
    category: 'Medicine and care',
    ingredients_text: [active && `Active: ${active}`, inactive && `Inactive: ${inactive}`].filter(Boolean).join(' '),
    source: {
      name: 'DailyMed',
      kind: 'medicine',
      url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(label.set_id)}`,
    },
  });
};

const amount = ({ name, quantity }) => {
  const first = quantity?.[0];
  return [text(name, 100), first?.quantity > 0 && `${first.quantity} ${text(first.unit, 20)}`].filter(Boolean).join(' ');
};

const fromNih = async (barcode) => {
  const upc = digits(barcode);
  const found = await getJson(`${NIH}/search-filter?q=${encodeURIComponent(`"${upc.padStart(12, '0')}"`)}&size=5`);
  // Newer entries first, and what is still sold before what is not
  const [hit] = [...(found?.hits ?? [])].sort(
    (a, b) =>
      (a._source?.offMarket ?? 0) - (b._source?.offMarket ?? 0) ||
      String(b._source?.entryDate).localeCompare(String(a._source?.entryDate))
  );
  if (!hit) return null;

  const label = await getJson(`${NIH}/label/${encodeURIComponent(hit._id)}`);
  // The search looks in every field, so make sure it was the barcode.
  if (!label || digits(label.upcSku) !== upc) return null;

  const main = (label.ingredientRows ?? []).map(amount).filter(Boolean);
  const other = (label.otheringredients?.ingredients ?? []).map(({ name }) => text(name, 100)).filter(Boolean);
  if (main.length + other.length === 0) return null;
  const serving = label.servingSizes?.[0];
  const size = serving?.minQuantity > 0 ? ` (${serving.minQuantity} ${text(serving.unit, 40)})` : '';
  return product(barcode, {
    name: text(label.fullName, 200),
    brand: text(label.brandName, 100),
    category: 'Supplement',
    ingredients_text: [
      main.length && `In one serving${size}: ${main.join(', ')}.`,
      other.length && `Other ingredients: ${other.join(', ')}.`,
    ].filter(Boolean).join(' '),
    source: { name: 'NIH Supplement Label Database', kind: 'supplement', url: `https://dsld.od.nih.gov/label/${encodeURIComponent(label.id)}` },
  });
};

const fromUsda = async (barcode) => {
  const food = (await getJson(`${config.apiUrl}/foods/${encodeURIComponent(barcode)}`))?.data;
  if (!food?.ingredients && !food?.nutrition?.length) return null;
  return product(barcode, {
    name: text(food.name, 200),
    brand: text(food.brand, 100),
    category: text(food.category, 60),
    ingredients_text: text(food.ingredients),
    nutrition: food.nutrition ?? [],
    source: { name: 'USDA FoodData Central', kind: 'food', url: `https://fdc.nal.usda.gov/food-details/${encodeURIComponent(food.id)}/nutrients` },
  });
};

/** The product from the first database that knows it, or null. Never throws. */
export const lookUpLabels = async (barcode) => {
  const answers = await Promise.allSettled([fromUsda, fromFda, fromNih].map((ask) => ask(barcode)));
  return answers.find(({ value }) => value)?.value ?? null;
};
