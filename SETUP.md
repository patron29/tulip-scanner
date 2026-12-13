# Tulip Scanner App - Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file:

```bash
cp .env.example .env
```

The defaults work out of the box (the dev server proxies `/api` to the backend).
To customize, edit `.env`:

```env
# Backend the dev server proxies /api to:
VITE_API_PROXY_TARGET=https://192.168.1.248:5001
# Optionally call the API directly instead of via the proxy:
# VITE_API_URL=http://192.168.1.248:5001/api
VITE_ENV=development
```

### 3. Run the Application

```bash
npm run dev
```

The app runs at `http://localhost:3000`.

---

## Environment Variables

Vite only exposes variables prefixed with `VITE_` to the client.

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | API base URL (defaults to `/api`, served via the proxy) | `https://api.yourserver.com/api` |
| `VITE_API_PROXY_TARGET` | Where the dev server proxies `/api` | `https://localhost:5001` |
| `VITE_ENV` | Environment override (else uses Vite mode) | `development` |
| `VITE_SSL_CERT` / `VITE_SSL_KEY` | Paths to a cert/key to run the dev server over HTTPS | `.cert/192.168.1.168.pem` |

---

## Production Deployment

### 1. Update Environment

Update `.env` for production:

```env
VITE_API_URL=https://api.yourserver.com/api
VITE_ENV=production
```

### 2. Build

```bash
npm run build
```

### 3. Deploy

Deploy the `build/` folder to your hosting service.

---

## Security Checklist

Before deploying to production:

- [ ] Update `VITE_API_URL` to an HTTPS URL
- [ ] Set `VITE_ENV=production`
- [ ] Ensure `.env` is not committed to git
- [ ] Test all authentication flows
- [ ] Test scanner functionality on mobile devices
- [ ] Verify error boundaries work
- [ ] Check that sensitive data is not logged

---

## Common Issues

### Issue: "No token found" errors

**Solution:** User needs to log in. The app requires authentication.

### Issue: "Unable to connect to server"

**Solution:**
1. Check that backend server is running
2. Verify `VITE_API_PROXY_TARGET` (or `VITE_API_URL`) in `.env` is correct
3. Check network connectivity

### Issue: Scanner not working

**Solution:**
1. Grant camera permissions in browser
2. Use HTTPS (required for camera access on mobile). To run the dev server over
   HTTPS, set `VITE_SSL_CERT` / `VITE_SSL_KEY` in `.env` (see Environment
   Variables) and restart, then open the `https://<lan-ip>:3000` URL on the phone.
3. Check that device has a camera

### Issue: API URL not updating

**Solution:**
1. Restart the development server after changing `.env`
2. Clear browser cache
3. Check that `.env` file is in the project root

---

## Development Commands

```bash
# Start development server
npm run dev

# Run tests (watch mode)
npm test

# Run tests once / with coverage
npm run test:run
npm run test:coverage

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Build for production
npm run build

# Preview the production build
npm run preview
```

---

## Project Structure

```
src/
├── components/        # React components
│   ├── ScannerScreen.js
│   ├── LoginScreen.js
│   ├── ErrorBoundary.js
│   └── ...
├── services/         # API and service layer
│   ├── authService.js
│   ├── scanService.js
│   └── barcodeScanner.js
├── utils/           # Utility functions
│   ├── config.js       # Environment configuration
│   ├── logger.js       # Logging utility
│   ├── sanitize.js     # Input sanitization
│   ├── validation.js   # Input validation
│   └── ...
├── contexts/        # React contexts
├── App.jsx          # Main app component
└── index.jsx        # App entry point
```

> JSX files use `.jsx`; plain-JS modules (services, utils) use `.js`.

---

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile Safari (iOS 11+)
- Chrome Mobile (Android 5+)

**Note:** Camera scanning requires HTTPS on mobile devices.

---

## Getting Help

If you encounter issues:

1. Check this guide and the README
2. Verify environment configuration
3. Check browser console for errors
4. Ensure backend server is running and accessible

---

## Next Steps

After setup:

1. Read the README's "Known limitations" for outstanding security work
2. Read `CHANGELOG.md` for recent changes
3. Test the application thoroughly
4. Configure HTTPS for production deployment
