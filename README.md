# 🌷 Tulip - Smart Product Scanner App

A React-based product scanner application that allows users to scan barcodes, compare prices across retailers, and find coupons.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![React](https://img.shields.io/badge/react-19.1.0-61dafb.svg)

## 🚀 Features

### Core Features
- 📱 **Barcode Scanning** - Scan products instantly (currently simulated)
- 🔍 **Manual Barcode Search** - Enter barcodes manually
- 💰 **Price Comparison** - Compare prices across multiple retailers
- 🎟️ **Coupon Discovery** - Find and apply exclusive deals
- ⭐ **Product Ratings** - View detailed product information
- 💾 **Save Favorites** - Keep track of your favorite products
- 🏆 **Product Certifications** - See verified product certifications

### Subscription Tiers

#### 🆓 Free Tier
- 5 scans per month
- Basic product information
- Limited price comparison (3 retailers)
- Save up to 10 products

#### 💎 Basic Tier ($4.99/month)
- 100 scans per month
- Full price comparison
- Access to coupons
- Price history charts
- Save up to 100 products
- Export scan history

#### 👑 Premium Tier ($9.99/month)
- Unlimited scans
- Price drop alerts
- Advanced filters
- Priority support
- API access
- Family sharing (up to 5 users)

## 🛠️ Tech Stack

- **Build tool**: Vite 6 (migrated off Create React App)
- **Frontend**: React 19.1.0
- **Styling**: Tailwind CSS 3, compiled at build time (PostCSS)
- **Icons**: Lucide React
- **Authentication**: Custom implementation with JWT tokens
- **State Management**: React Context API
- **Testing**: Vitest + React Testing Library (jsdom)

## 📋 Prerequisites

- Node.js 18.x or higher (20+ recommended)
- npm 9.x or higher

## 🔧 Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/tulip-scanner.git
cd tulip-scanner
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment (optional — defaults work out of the box):
```bash
cp .env.example .env
```

4. Start the development server:
```bash
npm run dev
```

The app runs at [http://localhost:3000](http://localhost:3000). API requests to
`/api` are proxied to the backend (default `https://localhost:5001`); override
with `VITE_API_PROXY_TARGET`.

## 📁 Project Structure

> Note: components and other JSX files use the `.jsx` extension; plain-JS
> modules (services, utils) stay `.js`. `index.html` lives at the project root
> (Vite convention); static assets live in `public/`.

```
tulip-scanner/
├── index.html            # Vite entry HTML (project root)
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── public/
│   └── tulip-icon.png
├── src/
│   ├── components/
│   │   ├── AppContent.js
│   │   ├── AppHeader.js
│   │   ├── CouponList.js
│   │   ├── ErrorBoundary.js
│   │   ├── HomeScreen.js
│   │   ├── LoginScreen.js
│   │   ├── PriceComparison.js
│   │   ├── PriceHistoryChart.js
│   │   ├── PrivacyPolicy.js
│   │   ├── ProductDetailScreen.js
│   │   ├── ProfileScreen.js
│   │   ├── ScannerScreen.js
│   │   ├── SettingsScreen.js
│   │   ├── SplashScreen.js
│   │   ├── SubscriptionScreen.js
│   │   ├── TermsOfService.js
│   │   ├── TulipLogo.js
│   │   └── UpgradeModal.js
│   ├── contexts/
│   │   └── AuthContext.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── mockData.js
│   │   ├── priceService.js
│   │   └── productService.js
│   ├── utils/
│   │   ├── constants.js
│   │   ├── helpers.js
│   │   ├── tierConfig.js
│   │   └── validation.js
│   ├── App.css
│   ├── App.js
│   ├── App.test.js
│   ├── index.css
│   ├── index.js
│   └── setupTests.js
├── .gitignore
├── package.json
└── README.md
```

## 🧪 Testing

Run the test suite (watch mode):
```bash
npm test
```

Run once (CI) or with coverage:
```bash
npm run test:run
npm run test:coverage
```

## 📱 Testing on a phone (same Wi-Fi)

The dev server binds to all interfaces (`host: true`), so it prints a
`Network:` URL like `http://192.168.x.x:3000` — open that on your phone.

Camera-based barcode scanning requires a **secure context** (HTTPS) on mobile.
To serve the dev server over HTTPS with a locally-trusted cert (the `.cert/`
folder already contains LAN certs), set these in `.env` and restart:

```bash
VITE_SSL_CERT=.cert/192.168.1.168.pem
VITE_SSL_KEY=.cert/192.168.1.168-key.pem
```

Then open `https://<your-lan-ip>:3000` on the phone. See the section below.

## 🚀 Deployment

Build for production (outputs to `build/`):
```bash
npm run build
```

Preview the production build locally:
```bash
npm run preview
```

## 🔧 Available Scripts

- `npm run dev` / `npm start` - Run the Vite dev server
- `npm test` - Run Vitest in watch mode
- `npm run test:run` - Run tests once
- `npm run test:coverage` - Run tests with coverage
- `npm run build` - Build for production
- `npm run preview` - Preview the production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues

## ⚠️ Known limitations (require backend work)

- **JWT is stored in `localStorage`**, which is readable by any XSS. Moving to an
  httpOnly, Secure, SameSite cookie set by the backend is recommended.
- **Scan rate limiting is client-side only** (`localStorage`) and therefore
  bypassable; it should be enforced on the backend.
- **Social login (Google/Apple) is disabled** pending a real OAuth flow.

## 🔐 Security Features

- Input validation and sanitization
- XSS protection
- Rate limiting
- Secure authentication flow
- Password strength requirements
- CSRF protection ready

## 📱 Mobile Support

The app is mobile-first and responsive, supporting:
- iOS Safari
- Chrome Android
- Samsung Internet
- Mobile Firefox

## 🐛 Known Issues & Fixes Applied

### ✅ Fixed Issues:
1. **Duplicate DarkModeStyles.js** - Removed
2. **Missing logo asset** - Implemented SVG logo
3. **Unrelated test.ts file** - Removed
4. **Empty service files** - Implemented authService
5. **User menu overflow** - Added boundary detection
6. **Dark mode contrast** - Improved visibility
7. **No error boundaries** - Added ErrorBoundary component
8. **No input validation** - Added comprehensive validation
9. **Security vulnerabilities** - Implemented sanitization
10. **Large App.js** - Split into smaller components
11. **No lazy loading** - Implemented code splitting
12. **Missing tests** - Added comprehensive test suite

### ⚠️ Remaining Limitations:
1. **No real barcode scanning** - Camera API not implemented
2. **Mock payment processing** - Needs Stripe/PayPal integration
3. **No backend API** - All data is mocked
4. **localStorage persistence** - Needs database integration

## 🔮 Future Enhancements

### Short Term:
- [ ] Implement real barcode scanning with camera
- [ ] Add React Router for proper navigation
- [ ] Implement PWA features
- [ ] Add more comprehensive animations
- [ ] Implement real-time price updates

### Long Term:
- [ ] Build backend API with Node.js
- [ ] Add real payment processing
- [ ] Implement push notifications
- [ ] Create React Native version
- [ ] Add machine learning for price predictions
- [ ] Implement social features

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Team

- Product Design: Tulip Team
- Development: Tulip Engineering
- QA Testing: Comprehensive testing applied

## 📞 Support

For support, email support@tulipapp.com or open an issue in the repository.

## 🙏 Acknowledgments

- React team for the amazing framework
- Lucide for beautiful icons
- Tailwind CSS for utility-first styling
- All contributors and testers

---

**Note**: This is a demonstration project. For production use, implement proper backend services, real payment processing, and actual barcode scanning functionality.