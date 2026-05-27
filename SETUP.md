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

Edit `.env` and set your API URL:

```env
REACT_APP_API_URL=http://192.168.1.248:5001/api
REACT_APP_ENV=development
```

### 3. Run the Application

```bash
npm start
```

The app will open at `http://localhost:3000`

---

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `REACT_APP_API_URL` | Backend API base URL | `http://localhost:5001/api` |
| `REACT_APP_ENV` | Environment (development/production) | `development` |

---

## Production Deployment

### 1. Update Environment

Update `.env` for production:

```env
REACT_APP_API_URL=https://api.yourserver.com/api
REACT_APP_ENV=production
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

- [ ] Update `REACT_APP_API_URL` to HTTPS URL
- [ ] Set `REACT_APP_ENV=production`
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
2. Verify `REACT_APP_API_URL` in `.env` is correct
3. Check network connectivity

### Issue: Scanner not working

**Solution:**
1. Grant camera permissions in browser
2. Use HTTPS (required for camera access on mobile)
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
npm start

# Run tests
npm test

# Run tests with coverage
npm test:coverage

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Build for production
npm run build

# Analyze bundle size
npm run analyze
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
└── App.js          # Main app component
```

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

1. Check this guide and `SECURITY_FIXES.md`
2. Verify environment configuration
3. Check browser console for errors
4. Ensure backend server is running and accessible

---

## Next Steps

After setup:

1. Review `SECURITY_FIXES.md` for security improvements
2. Read `CHANGELOG.md` for recent changes
3. Test the application thoroughly
4. Configure HTTPS for production deployment
5. Consider implementing additional security recommendations from `SECURITY_FIXES.md`
