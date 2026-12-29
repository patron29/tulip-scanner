import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CouponList from '../components/CouponList';
import PriceComparison from '../components/PriceComparison';
import PriceHistoryChart from '../components/PriceHistoryChart';
import ProductDetailScreen from '../components/ProductDetailScreen';
import ProductFacts from '../components/ProductFacts';
import ProductIcon from '../components/icons/ProductIcon';
import RetailerLinks from '../components/RetailerLinks';
import RetailerLogo from '../components/icons/RetailerLogo';
import TulipMark from '../components/TulipMark';

const TEA = { barcode: '12345678', name: 'Green Tea', brand: 'Leaf', category: 'Drinks', ingredients_text: 'tea' };
const PRICES = {
  lowestPrice: '10.00',
  averagePrice: '11.00',
  highestPrice: '12.00',
  retailers: [
    { name: 'Target', price: '10.00', shipping: 'Free Shipping', availability: 'In Stock' },
    { name: 'Walmart', price: '12.00', shipping: '', availability: 'Limited Stock' },
  ],
};
const COUPONS = [
  { id: 'a', code: 'TEN', description: 'Ten percent', retailer: 'Target', expiresIn: 3, type: 'percentage', value: 10 },
  { id: 'b', code: 'FIVE', description: 'Five dollars', retailer: 'Walmart', expiresIn: 1, type: 'fixed', value: 5 },
  { id: 'c', code: 'SHIP', description: 'Shipping', retailer: 'Target', expiresIn: 2, type: 'freeship', value: 0 },
];

const answer = (data, status = 200) =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: status < 400, status, json: async () => (status < 400 ? { data } : { message: data }) })));

let user;
beforeEach(() => {
  user = userEvent.setup();
  localStorage.setItem('token', 't-1');
  answer({ retailerLinks: [] });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const press = (name) => user.click(screen.getByRole('button', { name }));

describe('RetailerLinks', () => {
  test('without an account it makes the links itself', async () => {
    render(<RetailerLinks product={TEA} hasAccount={false} />);
    expect(screen.getByRole('link', { name: /Amazon/ })).toHaveAttribute('href', 'https://www.amazon.com/s?k=Leaf%20Green%20Tea');
    expect(fetch).not.toHaveBeenCalled();
  });

  test('shows prices when the API has them, five at most, and never an unsafe link', async () => {
    const price = (n, fields) => ({ retailer: `Shop ${n}`, price: n, condition: 'New', availability: 'In stock', link: `https://shop${n}.example/`, ...fields });
    answer({
      onlinePrices: [price(1), price(2, { link: 'javascript:alert(1)', condition: '' }), price(3, { retailer: '' }), price(4), price(5), price(6)],
      priceStats: { lowest: '1.00', highest: '6.00', average: '3.50' },
      retailerLinks: [{ name: 'Good', searchUrl: 'https://good.example/' }, { name: 'Bad', searchUrl: 'javascript:alert(1)' }],
    });
    render(<RetailerLinks product={TEA} />);
    expect(screen.getByRole('status')).toHaveTextContent('Finding shops');
    expect(await screen.findByText('$1.00', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('Shop 5')).toBeInTheDocument();
    expect(screen.queryByText('Shop 6')).toBeNull();
    expect(screen.getByRole('link', { name: 'Open Shop 1 page in new tab' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open shop page in new tab' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Open Shop 2 page in new tab' })).toBeNull();
    expect(screen.queryByText('Bad')).toBeNull();
    for (const link of screen.getAllByRole('link')) {
      expect(link.href).toMatch(/^https:/);
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    }
  });

  test('explains a failure and tries again', async () => {
    answer('Error fetching prices', 500);
    render(<RetailerLinks product={TEA} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Error fetching prices');
    answer({ retailerLinks: [{ name: 'Good', searchUrl: 'https://good.example/' }] });
    await press('Try again');
    expect(await screen.findByRole('link', { name: /Good/ })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('has nothing to show for a product without a barcode', () => {
    const { container } = render(<RetailerLinks product={{ name: 'Tea' }} />);
    expect(container).toBeEmptyDOMElement();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('PriceComparison', () => {
  const open = (props) => {
    const handlers = { fetchPriceComparison: vi.fn(), fetchCoupons: vi.fn() };
    render(<PriceComparison productName="Green Tea" productBrand="Leaf" {...handlers} {...props} />);
    return handlers;
  };

  test.each([[undefined, 'Check all shops'], [3, 'Check 3 shops']])('with a limit of %s the button says "%s"', async (retailerLimit, name) => {
    const { fetchPriceComparison } = open({ retailerLimit });
    await press(name);
    expect(fetchPriceComparison).toHaveBeenCalledWith('Green Tea', 'Leaf');
  });

  test('says that it is checking', () => {
    open({ loadingPrices: true });
    expect(screen.getByRole('status')).toHaveTextContent('Checking prices');
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('marks the lowest price, and can be refreshed', async () => {
    const { fetchPriceComparison } = open({ priceComparison: PRICES });
    const [target, walmart] = screen.getAllByRole('listitem');
    expect(target).toHaveTextContent('Free Shipping, In Stock');
    expect(within(target).getByText('Lowest')).toBeInTheDocument();
    expect(within(walmart).queryByText('Lowest')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Find coupons' })).toBeNull();
    await press('Refresh');
    expect(fetchPriceComparison).toHaveBeenCalledWith('Green Tea', 'Leaf');
  });

  test('a coupon lowers the price of its own shop only', async () => {
    const { fetchCoupons } = open({ priceComparison: PRICES, hasCoupons: true, appliedCoupon: COUPONS[0] });
    const [target, walmart] = screen.getAllByRole('listitem');
    expect(target).toHaveTextContent('$10.00$9.00');
    expect(walmart).toHaveTextContent('$12.00');
    await user.click(within(walmart).getByRole('button', { name: 'Find coupons' }));
    expect(fetchCoupons).toHaveBeenCalledWith('Green Tea', 'Leaf', 'Walmart');
  });
});

describe('CouponList', () => {
  const open = (props) => {
    const handlers = { setAppliedCoupon: vi.fn(), setAvailableCoupons: vi.fn() };
    const view = render(<CouponList availableCoupons={COUPONS} appliedCoupon={null} {...handlers} {...props} />);
    return { ...handlers, ...view };
  };

  test('says what each coupon is worth, and applies one', async () => {
    const { setAppliedCoupon } = open();
    expect(screen.getByRole('button', { name: /TEN/ })).toHaveTextContent('10% off');
    expect(screen.getByRole('button', { name: /FIVE/ })).toHaveTextContent('$5 off');
    expect(screen.getByRole('button', { name: /SHIP/ })).toHaveTextContent('Free shipping');
    await press(/TEN/);
    expect(setAppliedCoupon).toHaveBeenCalledWith(COUPONS[0]);
  });

  test('pressing the applied one takes it off, and Clear removes all', async () => {
    const { setAppliedCoupon, setAvailableCoupons } = open({ appliedCoupon: COUPONS[0] });
    await user.click(screen.getByRole('button', { name: /TEN/, pressed: true }));
    expect(setAppliedCoupon).toHaveBeenLastCalledWith(null);
    await press('Clear coupons');
    expect(setAvailableCoupons).toHaveBeenCalledWith([]);
    expect(setAppliedCoupon).toHaveBeenCalledTimes(2);
  });

  test('is not there without coupons', () => {
    expect(open({ availableCoupons: [] }).container).toBeEmptyDOMElement();
  });
});

test.each([[0, 'up'], [1, 'down']])('the sample history starting with chance %d ends %s', (first, word) => {
  // 1 for the base, then each month; the last is the opposite of the first
  const chances = [0.5, first, 0.5, 0.5, 0.5, 0.5, 1 - first];
  vi.spyOn(Math, 'random').mockImplementation(() => chances.shift() ?? 0.5);
  render(<PriceHistoryChart productName="Tea" />);
  expect(screen.getByText(/in six months/)).toHaveTextContent(new RegExp(`^${word} \\d`));
  expect(screen.getAllByRole('listitem')).toHaveLength(6);
});

describe('ProductFacts', () => {
  const FOOD = { name: 'Open Food Facts', url: 'https://world.openfoodfacts.org/product/1' };
  const open = (product) => render(<ProductFacts product={product} />);

  test('lists allergens, traces and nutrition, with the source', () => {
    open({ allergens: ['milk', 'nuts'], traces: ['eggs'], nutriScore: 'B', nutrition: [{ name: 'Fat', value: 3.5, unit: 'g' }], source: FOOD });
    expect(screen.getByText('Milk, nuts')).toBeInTheDocument();
    expect(screen.getByText('May contain traces of eggs.')).toBeInTheDocument();
    expect(screen.getByText(/Nutri-Score/)).toHaveTextContent('Nutri-Score B');
    expect(screen.getByRole('row', { name: 'Fat 3.5 g' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Food Facts/ })).toHaveAttribute('href', FOOD.url);
  });

  test('never reads missing allergens as "none"', () => {
    open({ source: FOOD });
    expect(screen.getByText(/That does not mean there are none/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Nutrition' })).toBeNull();
  });

  test('has no allergens for something that is not food, and nothing at all without a source', () => {
    open({ nutriScore: 'E', source: { name: 'Open Beauty Facts', url: 'https://world.openbeautyfacts.org/product/1' } });
    expect(screen.queryByRole('heading', { name: 'Allergens' })).toBeNull();
    expect(open({ allergens: ['milk'] }).container).toBeEmptyDOMElement();
  });
});

describe('ProductFacts from a label database', () => {
  test.each([['food', /does not list allergens separately/], ['medicine', /go by the package/], ['supplement', /on your bottle/]])('%s says what to go by', (kind, note) => {
    render(<ProductFacts product={{ source: { name: 'DailyMed', kind, url: 'https://x.example' } }} />);
    expect(screen.getByText(note)).toHaveTextContent('US government');
    expect(screen.queryByText(/volunteers write/)).toBeNull();
  });

  test('credits a photo from somewhere else', () => {
    const photoSource = { name: 'Open Beauty Facts', url: 'https://world.openbeautyfacts.org/product/1' };
    render(<ProductFacts product={{ source: { name: 'DailyMed', kind: 'medicine', url: 'https://x.example' }, photoSource }} />);
    expect(screen.getByRole('link', { name: /Open Beauty Facts/ })).toHaveAttribute('href', photoSource.url);
  });
});

describe('ProductDetailScreen', () => {
  const open = (props) => {
    const handlers = Object.fromEntries(
      ['setCurrentScreen', 'saveProduct', 'fetchPriceComparison', 'fetchCoupons', 'setAppliedCoupon', 'setAvailableCoupons', 'setShowUpgrade'].map((name) => [name, vi.fn()])
    );
    const view = render(
      <ProductDetailScreen scannedProduct={TEA} savedProducts={[]} priceComparison={null} loadingPrices={false} availableCoupons={[]} appliedCoupon={null} {...handlers} {...props} />
    );
    return { ...handlers, ...view };
  };

  test('shows nothing without a product', () => {
    expect(open({ scannedProduct: null }).container).toBeEmptyDOMElement();
  });

  test('saves, and goes home when it does not know where it came from', async () => {
    const { saveProduct, setCurrentScreen } = open();
    await press('Save');
    expect(saveProduct).toHaveBeenCalledWith(TEA);
    await press('Go back');
    expect(setCurrentScreen).toHaveBeenCalledWith('home');
  });

  test('a picture that does not load is replaced by an icon', () => {
    open({ scannedProduct: { ...TEA, imageUrl: 'https://images.example/tea.jpg' } });
    fireEvent.error(screen.getByRole('img', { name: 'Green Tea' }));
    expect(screen.queryByRole('img', { name: 'Green Tea' })).toBeNull();
  });

  test('a picture of a product without a name still has a description', () => {
    open({ scannedProduct: { ...TEA, name: '', imageUrl: 'https://images.example/tea.jpg' } });
    expect(screen.getByRole('img', { name: 'Product' })).toBeInTheDocument();
  });

  test.each([[80, 'Good'], [79, 'Fair'], [60, 'Fair'], [59, 'Poor'], [0, 'Poor']])('a health score of %i is %s', (healthScore, word) => {
    open({ scannedProduct: { ...TEA, isHealthProduct: true, healthScore, pros: ['Fresh'], cons: ['Bitter'], rating: 4.5 } });
    expect(screen.getByText(word)).toBeInTheDocument();
    expect(screen.getByText(`${healthScore} out of 100`)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Good to know' }).nextSibling).toHaveTextContent('Fresh');
    expect(screen.getByRole('heading', { name: 'Watch out for' }).nextSibling).toHaveTextContent('Bitter');
    expect(screen.getByText('out of 5')).toBeInTheDocument();
  });

  test('shortens long details until asked, and names the certifications', async () => {
    const long = `${'word '.repeat(60)}END`;
    open({ scannedProduct: { ...TEA, ingredients_text: long, certifications: ['Organic'], brand: 'Unknown Brand' } });
    expect(screen.queryByText('Unknown Brand')).toBeNull();
    expect(screen.queryByText(/END$/)).toBeNull();
    await press('Show all');
    expect(screen.getByText(/END$/)).toBeInTheDocument();
    await press('Show less');
    expect(screen.queryByText(/END$/)).toBeNull();
    expect(screen.getByRole('list', { name: 'Certifications' })).toHaveTextContent('Organic');
  });

  test('says when there are no details', () => {
    open({ scannedProduct: { barcode: '1', name: 'Tea', brand: 'Leaf' } });
    expect(screen.getByText(/don’t have details/)).toBeInTheDocument();
  });

  test('without an account there are no sample prices and no offer to pay', () => {
    open({ hasAccount: false });
    expect(screen.queryByRole('heading', { name: 'Compare prices' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Compare plans' })).toBeNull();
  });

  test('the free plan gets three shops and one offer', async () => {
    const { setShowUpgrade } = open({ userTier: 'free' });
    expect(screen.getByRole('button', { name: 'Check 3 shops' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Price history' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Export product data' })).toBeNull();
    await press('Compare plans');
    expect(setShowUpgrade).toHaveBeenCalledWith(true);
  });

  test('a plan that no longer exists counts as free', () => {
    open({ userTier: 'gold' });
    expect(screen.getByRole('button', { name: 'Check 3 shops' })).toBeInTheDocument();
  });

  test('prices can be hidden in Settings', () => {
    open({ userTier: 'premium', showPrices: false });
    expect(screen.getByText(/Prices are hidden/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Price history' })).toBeNull();
  });

  test.each([['Green  Tea', 'Green_Tea_data.json'], ['', 'product_data.json']])('a paid plan can export "%s"', async (name, file) => {
    let download;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      download = { file: this.download, data: JSON.parse(decodeURIComponent(this.href.split(',')[1])) };
    });
    open({ userTier: 'basic', scannedProduct: { ...TEA, name }, priceComparison: PRICES });
    await press('Export product data');
    expect(download.file).toBe(file);
    expect(download.data).toMatchObject({ product: { barcode: '12345678' }, priceComparison: PRICES });
    expect(screen.getByRole('heading', { name: 'Price history' })).toBeInTheDocument();
  });
});

describe('icons', () => {
  const drawing = (element) => {
    const { container, unmount } = render(element);
    const { innerHTML } = container.querySelector('svg');
    unmount();
    return innerHTML;
  };
  const icon = (category) => drawing(<ProductIcon category={category} />);

  test.each([
    ['Laptops', 'Computers'], ['Mobile', 'Cell'], ['Audio', 'Earbuds'], ['Television', 'Monitors'], ['Watches', 'Wearables'],
    ['Cameras', 'Photo'], ['Games', 'Consoles'], ['Shirts', 'Dresses'], ['Shoes', 'Sneakers'], ['Kitchen', 'Furniture'],
    ['Tools', 'Hardware'], ['Sports', 'Gym'], ['Beverages', 'Groceries and drink'], ['Vitamins', 'Supplements'], ['Medicine and care', 'Health'], ['Cosmetics', 'Skincare'],
    ['Books', 'Media'], ['Baby', 'Kids'], ['Pets', 'Animals'], ['Auto', 'Vehicles'],
  ])('%s and %s share a picture of their own', (one, other) => {
    expect(icon(one)).toBe(icon(other));
    expect(icon(one)).not.toBe(icon('Something else'));
  });

  test('a product without a category gets the plain picture', () => {
    expect(icon(undefined)).toBe(icon('Something else'));
  });

  test('a shop is found by its icon or by its name', () => {
    const logo = (retailer) => drawing(<RetailerLogo retailer={retailer} />);
    expect(logo({ name: 'Best Buy' })).toBe(logo({ name: 'x', icon: 'bestbuy' }));
    expect(logo({ name: 'Best Buy' })).not.toBe(logo({ name: 'Corner shop' }));
    expect(logo(undefined)).toBe(logo({ name: 'Corner shop' }));
  });

  test('the tulip is decoration unless it has a title', () => {
    const { rerender } = render(<TulipMark />);
    expect(screen.queryByRole('img')).toBeNull();
    rerender(<TulipMark title="Tulip" />);
    expect(screen.getByRole('img', { name: 'Tulip' })).toBeInTheDocument();
  });
});
