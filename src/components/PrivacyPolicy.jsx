import React from 'react';
import { Sheet } from './ui';

const PrivacyPolicy = ({ onClose }) => (
  <Sheet titleId="privacy-dialog-title" onClose={onClose} closeLabel="Close Privacy Policy" wide>
      <h2 id="privacy-dialog-title" className="mb-1 pr-10 text-2xl font-extrabold tracking-tight">Privacy Policy</h2>
      <p className="mb-4 text-sm text-muted">Last updated: December 29, 2026</p>
      
      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">1. Information We Collect</h3>
        <p className="text-ink mb-4">
          Tulip collects information you provide directly to us, such as:
        </p>
        <ul className="list-disc ml-6 text-ink space-y-1">
          <li>Account information (email address, password)</li>
          <li>Product scan history and saved products</li>
          <li>Usage data and app analytics</li>
          <li>Device information (type, operating system)</li>
        </ul>
        <p className="text-ink mt-4">
          You can look up products without an account. Products you save that way are kept only in your
          browser, on your device, and are not sent to us. Clearing your browser data removes them.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">2. How We Use Your Information</h3>
        <p className="text-ink mb-4">
          We use the information we collect to:
        </p>
        <ul className="list-disc ml-6 text-ink space-y-1">
          <li>Provide and maintain the App</li>
          <li>Process your account registration</li>
          <li>Track your scan usage and saved products</li>
          <li>Send you updates and marketing communications (with your consent)</li>
          <li>Improve our services and develop new features</li>
          <li>Comply with legal obligations</li>
        </ul>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">3. Information Sharing</h3>
        <p className="text-ink mb-4">
          We do not sell, trade, or rent your personal information to third parties. We may share your information in the following situations:
        </p>
        <ul className="list-disc ml-6 text-ink space-y-1">
          <li>With your consent</li>
          <li>To comply with legal obligations</li>
          <li>To protect our rights and prevent fraud</li>
          <li>With service providers who assist in operating our App</li>
          <li>In connection with a merger or acquisition</li>
        </ul>
        <p className="text-ink mt-4">
          When you scan or type a barcode, the barcode number is sent to Open Food Facts and its sister
          sites (Open Beauty Facts, Open Pet Food Facts and Open Products Facts) to fetch the product's
          details. If they do not have them, or the product is not food, the number is also sent
          to US government label databases: the FDA, the National Institutes of Health and, through our
          own server, the USDA. Only the barcode
          is sent, not your account or anything else about you, but the sites your device asks directly
          can see your device's IP address as with any website. Their own privacy policies apply.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">4. Data Security</h3>
        <p className="text-ink mb-4">
          We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the Internet is 100% secure.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">5. Data Retention</h3>
        <p className="text-ink mb-4">
          We retain your personal information for as long as necessary to provide you with our services and as required by law. You may request deletion of your account and associated data at any time.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">6. Your Rights</h3>
        <p className="text-ink mb-4">
          You have the right to:
        </p>
        <ul className="list-disc ml-6 text-ink space-y-1">
          <li>Access your personal information</li>
          <li>Correct inaccurate data</li>
          <li>Request deletion of your data</li>
          <li>Object to processing of your data</li>
          <li>Data portability</li>
          <li>Withdraw consent at any time</li>
        </ul>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">7. Children's Privacy</h3>
        <p className="text-ink mb-4">
          Tulip is not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13. If you become aware that a child has provided us with personal information, please contact us.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">8. International Data Transfers</h3>
        <p className="text-ink mb-4">
          Your information may be transferred to and processed in countries other than your country of residence. We ensure appropriate safeguards are in place to protect your information.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">9. California Privacy Rights</h3>
        <p className="text-ink mb-4">
          California residents have additional rights under the California Consumer Privacy Act (CCPA), including the right to know what personal information is collected, used, shared, or sold.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">10. Changes to This Policy</h3>
        <p className="text-ink mb-4">
          We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
        </p>
      </section>

      <section className="mb-6 leading-relaxed">
        <h3 className="mb-2 text-lg font-bold">11. Contact Us</h3>
        <p className="text-ink">
          If you have any questions about this Privacy Policy, please contact us at:
          <br />Email: privacy@tulipapp.com
        </p>
      </section>
  </Sheet>
);

export default PrivacyPolicy;
