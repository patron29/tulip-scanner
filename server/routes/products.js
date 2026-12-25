// routes/products.js
const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { retailerLinks } = require('../utils/retailers');

// Auth via shared middleware (sets req.user / req.userId, 401 on failure)

// GET /api/products/scan/:barcode - Scan a product
router.get('/scan/:barcode', auth, async (req, res) => {
  try {
    const { barcode } = req.params;
    const user = req.user;

    // Same rule as validateBarcode in the web app. The value becomes part of an
    // address below and is stored, so nothing but digits gets through.
    if (!/^\d{8,20}$/.test(barcode)) {
      return res.status(400).json({ success: false, message: 'A barcode has 8 to 20 digits.' });
    }

    // Start the new month's quota if needed, then check it
    await user.resetMonthlyScans();
    if (!user.canScan()) {
      return res.status(403).json({ 
        success: false,
        message: 'No scans remaining. Please upgrade your plan.',
        scansRemaining: 0
      });
    }

    // Look for product in database
    let product = await Product.findOne({ barcode });

    if (!product) {
      // If not found, try to fetch from external API
      product = await fetchFromExternalAPI(barcode);
      
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }

      // Save new product to database
      product = new Product(product);
      await product.save();
    }

    // Increment scan count for product
    product.scanCount += 1;
    await product.save();

    // Increment user's scan count
    await user.incrementScans();

    res.json({
      success: true,
      data: {
        product,
        scansRemaining: user.getScansRemaining(),
        scansThisMonth: user.scansThisMonth
      }
    });

  } catch (error) {
    console.error('Scan error:', error);
    res.status(500).json({ success: false, message: 'Error scanning product' });
  }
});

// Helper function to fetch from external API
async function fetchFromExternalAPI(barcode) {
  try {
    // Option 1: Open Food Facts API (free, no key needed)
    const response = await fetch(
      // product_type=all also finds beauty, pet and other products, as the web
      // app does without an account (src/services/openFacts.js).
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?product_type=all`,
      { signal: AbortSignal.timeout(12000) }
    );
    
    if (response.ok) {
      const data = await response.json();
      
      if (data.status === 1 && data.product) {
        const product = data.product;
        
        return {
          barcode: barcode,
          name: product.product_name || 'Unknown Product',
          brand: product.brands || 'Unknown Brand',
          category: product.categories || 'General',
          description: product.ingredients_text || '',
          imageUrl: product.image_url || null,
          ingredients: product.ingredients_text || '',
          nutritionFacts: {
            calories: product.nutriments?.['energy-kcal_100g'] || 0,
            fat: product.nutriments?.fat || 0,
            protein: product.nutriments?.proteins || 0,
            carbs: product.nutriments?.carbohydrates || 0,
            sugar: product.nutriments?.sugars || 0,
            sodium: product.nutriments?.sodium || 0
          }
        };
      }
    }

    // If Open Food Facts doesn't have it, return null
    return null;

  } catch (error) {
    console.error('External API error:', error);
    return null;
  }
}

// GET /api/products/search - Search products
router.get('/search', auth, async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ success: false, message: 'Search query required' });
    }

    const products = await Product.find({
      $text: { $search: q }
    }).limit(20);

    res.json({ success: true, data: products });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Search failed' });
  }
});

// GET /api/products/saved - Get user's saved products
router.get('/saved', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('savedProducts');
    res.json({ success: true, data: user.savedProducts || [] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error fetching saved products' });
  }
});

// POST /api/products/save/:productId - Save a product
router.post('/save/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;
    const user = await User.findById(req.user.id);

    // Check if already saved
    if (user.savedProducts.includes(productId)) {
      return res.status(400).json({ success: false, message: 'Product already saved' });
    }

    // Check save limit
    const maxSaved = user.tier === 'premium' ? Infinity : (user.tier === 'basic' ? 100 : 10);
    if (user.savedProducts.length >= maxSaved) {
      return res.status(403).json({ 
        success: false,
        message: `You've reached the maximum of ${maxSaved} saved products for your ${user.tier} plan.`
      });
    }

    user.savedProducts.push(productId);
    await user.save();

    res.json({ success: true, message: 'Product saved successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error saving product' });
  }
});

// DELETE /api/products/save/:productId - Remove saved product
router.delete('/save/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;
    const user = await User.findById(req.user.id);

    user.savedProducts = user.savedProducts.filter(
      id => id.toString() !== productId
    );
    await user.save();

    res.json({ success: true, message: 'Product removed from saved' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error removing product' });
  }
});

// GET /api/products/prices/:barcode - Where to look for this product online.
// There is no price source yet, so onlinePrices is empty and priceStats null.
router.get('/prices/:barcode', auth, async (req, res) => {
  try {
    const product = await Product.findOne({ barcode: req.params.barcode });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({
      success: true,
      data: { onlinePrices: [], priceStats: null, retailerLinks: retailerLinks(product) }
    });
  } catch {
    res.status(500).json({ success: false, message: 'Error fetching prices' });
  }
});

// GET /api/products/:barcode - Get product by barcode
router.get('/:barcode', auth, async (req, res) => {
  try {
    const product = await Product.findOne({ barcode: req.params.barcode });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error fetching product' });
  }
});

module.exports = router;
