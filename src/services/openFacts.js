// Product facts from Open Food Facts and its sister sites for beauty, pet and
// other products. They are free, need no key, and answer browsers directly, so
// this works without an account and without our own API.
import { normalizeDisplayText, safeUrl } from '../utils/sanitize';

const LOOKUP_URL = 'https://world.openfoodfacts.org/api/v2/product/';
const TIMEOUT = 12000;
const FIELDS = [
  'product_name',
  'product_name_en',
  'brands',
  'categories_tags_en',
  'ingredients_text',
  'ingredients_text_en',
  'image_front_url',
  'nutriments',
  'nutriscore_grade',
  'labels_tags_en',
  'allergens_tags',
  'traces_tags',
  'product_type',
].join(',');

const SITES = {
  food: ['Open Food Facts', 'https://world.openfoodfacts.org'],
  beauty: ['Open Beauty Facts', 'https://world.openbeautyfacts.org'],
  petfood: ['Open Pet Food Facts', 'https://world.openpetfoodfacts.org'],
  product: ['Open Products Facts', 'https://world.openproductsfacts.org'],
};

// [field, name, unit]; the values are for 100 g or 100 ml
const NUTRIENTS = [
  ['energy-kcal', 'Calories', 'kcal'],
  ['fat', 'Fat', 'g'],
  ['saturated-fat', 'Saturated fat', 'g'],
  ['carbohydrates', 'Carbohydrates', 'g'],
  ['sugars', 'Sugars', 'g'],
  ['fiber', 'Fiber', 'g'],
  ['proteins', 'Protein', 'g'],
  ['salt', 'Salt', 'g'],
];

const list = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === 'string') : []);

// Tags without an English name keep their language in front: "fr:Pâtes à tartiner".
// "non-open-beauty-facts" and the like are the databases' own housekeeping.
const english = (tags) =>
  list(tags)
    .filter((tag) => !/^[a-z]{2,3}:|^(non-)?open-[a-z-]+-facts$/i.test(tag))
    .map((tag) => normalizeDisplayText(tag, 60));

// "en:sesame-seeds" -> "sesame seeds"
const plain = (tags) => [
  ...new Set(list(tags).map((tag) => normalizeDisplayText(tag.replace(/^[a-z]{2,3}:/, '').replace(/-/g, ' '), 40))),
];

const nutrition = (nutriments) =>
  NUTRIENTS.flatMap(([field, name, unit]) => {
    const raw = nutriments?.[`${field}_100g`];
    const value = raw === '' || raw === null ? NaN : Number(raw);
    if (!Number.isFinite(value) || value < 0) return [];
    return [{ name, unit, value: unit === 'kcal' ? Math.round(value) : Math.round(value * 100) / 100 }];
  });

/** Turn an answer into the product shape the screens use. */
export const toProduct = (barcode, data) => {
  const [site, home] = SITES[data.product_type] || SITES.food;
  const allergens = plain(data.allergens_tags);
  const grade = String(data.nutriscore_grade || '').toUpperCase();
  return {
    barcode,
    name: normalizeDisplayText(data.product_name_en || data.product_name, 200) || 'Unknown Product',
    brand: normalizeDisplayText(String(data.brands || '').split(',')[0], 100) || 'Unknown Brand',
    category: english(data.categories_tags_en).pop() || '',
    ingredients_text: normalizeDisplayText(data.ingredients_text_en || data.ingredients_text, 5000),
    imageUrl: safeUrl(data.image_front_url) || null,
    certifications: english(data.labels_tags_en).slice(0, 8),
    allergens,
    traces: plain(data.traces_tags).filter((name) => !allergens.includes(name)),
    nutrition: nutrition(data.nutriments),
    nutriScore: /^[A-E]$/.test(grade) ? grade : null,
    rating: 0,
    source: { name: site, url: `${home}/product/${barcode}` },
  };
};

export const lookUpOpenFacts = async (barcode) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(
      `${LOOKUP_URL}${encodeURIComponent(barcode)}.json?product_type=all&fields=${FIELDS}`,
      { signal: controller.signal }
    );
    if (response.status === 404) throw new Error('not-found');
    if (response.status === 429) throw new Error('Too many lookups right now. Please try again in a minute.');
    if (!response.ok) throw new Error('The product database is not answering. Please try again later.');
    const data = await response.json();
    if (!data.product || data.status === 0) throw new Error('not-found');
    return toProduct(barcode, data.product);
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('The product database took too long to answer. Please try again.');
    }
    if (error.message === 'not-found') {
      throw new Error('We don’t know this product yet. Check the number, or try another product.');
    }
    if (error instanceof TypeError) {
      throw new Error('Network error. Please check your internet connection.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
