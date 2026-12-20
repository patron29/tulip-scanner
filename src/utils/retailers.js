// Shops to search for a product, for visitors without an account. The API has
// the same list in server/utils/retailers.js; retailers.test.js compares them.
const RETAILERS = [
  { name: 'Google Shopping', icon: 'google', color: '#4285F4', search: 'https://www.google.com/search?tbm=shop&q=' },
  { name: 'Amazon', icon: 'amazon', color: '#FF9900', search: 'https://www.amazon.com/s?k=' },
  { name: 'Walmart', icon: 'walmart', color: '#0071CE', search: 'https://www.walmart.com/search?q=' },
  { name: 'Target', icon: 'target', color: '#CC0000', search: 'https://www.target.com/s?searchTerm=' },
  { name: 'eBay', icon: 'ebay', color: '#E53238', search: 'https://www.ebay.com/sch/i.html?_nkw=' },
  { name: 'Best Buy', icon: 'bestbuy', color: '#0046BE', search: 'https://www.bestbuy.com/site/searchpage.jsp?st=' },
];

const isKnown = (text) => Boolean(text) && !text.startsWith('Unknown ');

// Search by brand and name, or by barcode when neither is known.
export const retailerLinks = ({ name, brand, barcode }) => {
  const words = [brand, name].filter(isKnown);
  if (words.length === 2 && name.toLowerCase().includes(brand.toLowerCase())) words.shift();
  const query = encodeURIComponent(words.join(' ') || barcode);
  return RETAILERS.map(({ search, ...shop }) => ({ ...shop, searchUrl: search + query }));
};
