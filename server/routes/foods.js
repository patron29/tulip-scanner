// routes/foods.js - Packaged food from USDA FoodData Central.
// Open to everyone, like the product databases the web app asks by itself. It
// is here and not in the browser only to keep the key private.
const express = require('express');
const { rateLimit } = require('express-rate-limit');

const router = express.Router();
const SEARCH = 'https://api.nal.usda.gov/fdc/v1/foods/search';

// [USDA nutrient number, name, unit]; the values are for 100 g or 100 ml
const NUTRIENTS = [
  [1008, 'Calories', 'kcal'],
  [1004, 'Fat', 'g'],
  [1258, 'Saturated fat', 'g'],
  [1005, 'Carbohydrates', 'g'],
  [2000, 'Sugars', 'g'],
  [1079, 'Fiber', 'g'],
  [1003, 'Protein', 'g'],
  [1093, 'Sodium', 'mg'],
];

const digits = (value) => String(value ?? '').replace(/^0+/, '');

const toFood = (food) => ({
  id: food.fdcId,
  name: food.description || '',
  brand: food.brandName || food.brandOwner || '',
  category: food.foodCategory || '',
  ingredients: food.ingredients || '',
  nutrition: NUTRIENTS.flatMap(([id, name, unit]) => {
    const value = food.foodNutrients?.find((n) => n.nutrientId === id)?.value;
    return Number.isFinite(value) && value >= 0 ? [{ name, value, unit }] : [];
  }),
});

// Kept in memory: this route has to work without the database. The USDA allows
// 1,000 questions an hour for the whole app.
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many lookups right now. Please try again in a minute.' }
});

// GET /api/foods/:barcode
router.get('/:barcode', limiter, async (req, res) => {
  const { barcode } = req.params;
  if (!/^\d{8,14}$/.test(barcode)) {
    return res.status(400).json({ success: false, message: 'A barcode has 8 to 14 digits.' });
  }

  const key = process.env.FDC_API_KEY;
  if (!key) return res.status(404).json({ success: false, message: 'Product not found' });

  try {
    // Entries hold the barcode with 14 or with 12 digits.
    const forms = [barcode.padStart(14, '0'), digits(barcode).padStart(12, '0')];
    const response = await fetch(
      `${SEARCH}?dataType=Branded&pageSize=10&query=${encodeURIComponent(`gtinUpc:(${forms.join(' ')})`)}`,
      { headers: { 'X-Api-Key': key }, signal: AbortSignal.timeout(7000) }
    );
    if (!response.ok) throw new Error(`USDA answered ${response.status}`);

    const { foods = [] } = await response.json();
    const [food] = foods
      .filter((entry) => digits(entry.gtinUpc) === digits(barcode))
      .sort((a, b) => String(b.publishedDate).localeCompare(String(a.publishedDate)));
    if (!food) return res.status(404).json({ success: false, message: 'Product not found' });

    // Vercel keeps the answer for a day, so a repeat scan asks nobody.
    res.set('Cache-Control', 'public, s-maxage=86400');
    res.json({ success: true, data: toFood(food) });
  } catch (error) {
    console.error('USDA lookup error:', error.message);
    res.status(502).json({ success: false, message: 'The food database is not answering.' });
  }
});

module.exports = router;
