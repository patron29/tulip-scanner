const { retailerLinks } = require('./retailers');

const query = (product) => new URL(retailerLinks(product)[1].searchUrl).searchParams.get('k');

test.each([
  ['brand and name', { name: 'Cola & Lime', brand: 'Fizz', barcode: '1' }, 'Fizz Cola & Lime'],
  ['the name alone when it holds the brand', { name: 'FIZZ Cola', brand: 'Fizz', barcode: '1' }, 'FIZZ Cola'],
  ['the name alone when the brand is not known', { name: 'Cola', brand: 'Unknown Brand', barcode: '1' }, 'Cola'],
  ['the barcode when nothing is known', { name: 'Unknown Product', brand: '', barcode: '12345678' }, '12345678'],
])('shops are searched by %s', (_case, product, expected) => {
  expect(query(product)).toBe(expected);
});
