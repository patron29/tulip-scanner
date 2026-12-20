import React, { useState } from 'react';
import { ChevronRight, FileText, HelpCircle, Lock } from 'lucide-react';
import { loadSettings, saveSettings } from '../utils/settings';
import { ConfirmDialog, ScreenHeader } from './ui';

const DISPLAY_SETTINGS = [
  ['darkMode', 'Dark mode', 'Easier on the eyes at night'],
  ['compactView', 'Compact lists', 'Fit more saved products on the screen'],
  ['showPrices', 'Show prices', 'Price comparison on product pages'],
];

const SettingSwitch = ({ label, hint, enabled, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    aria-label={label}
    onClick={onToggle}
    className="flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-sunken"
  >
    <span className="flex-1">
      <span className="block font-semibold">{label}</span>
      <span className="block text-sm text-muted">{hint}</span>
    </span>
    <span className={`flex h-8 w-14 flex-shrink-0 items-center rounded-full p-1 transition-colors ${enabled ? 'bg-leaf' : 'bg-muted/50'}`}>
      <span className={`h-6 w-6 rounded-full bg-surface transition-transform ${enabled ? 'translate-x-6' : ''}`} />
    </span>
  </button>
);

const clearDeviceData = () => {
  ['tulipSettings', 'user', 'token', 'tulip_saved_products'].forEach((key) => localStorage.removeItem(key));
  Object.keys(localStorage)
    .filter((key) => key.startsWith('rateLimit_'))
    .forEach((key) => localStorage.removeItem(key));
  window.location.reload();
};

const SettingsScreen = ({ user, setCurrentScreen, onShowTerms, onShowPrivacy, settings, updateSettings }) => {
  // Local settings state if not provided from parent (crash-safe, merged over defaults)
  const [localSettings, setLocalSettings] = useState(loadSettings);
  const [confirmClear, setConfirmClear] = useState(false);

  const active = settings || localSettings;

  const toggle = (key) => {
    const next = { ...active, display: { ...active.display, [key]: !active.display[key] } };
    if (updateSettings) {
      updateSettings(next);
    } else {
      setLocalSettings(next);
      saveSettings(next);
    }
  };

  const links = [
    [FileText, 'Terms of Service', onShowTerms],
    [Lock, 'Privacy Policy', onShowPrivacy],
    [HelpCircle, 'Help and support', () => window.open('mailto:support@tulipapp.com?subject=Help%20Request', '_blank')],
  ];

  return (
    <div>
      <ScreenHeader
        title="Settings"
        onBack={() => setCurrentScreen(user ? 'profile' : 'home')}
        backLabel={user ? 'Back to account' : 'Back to home'}
      />
      <div className="screen space-y-8">
        <section>
          <h2 className="heading mb-3">Display</h2>
          <div className="panel divide-y divide-line overflow-hidden">
            {DISPLAY_SETTINGS.map(([key, label, hint]) => (
              <SettingSwitch key={key} label={label} hint={hint} enabled={active.display[key]} onToggle={() => toggle(key)} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="heading mb-3">About</h2>
          <div className="panel divide-y divide-line overflow-hidden">
            {links.map(([Icon, label, onClick]) => (
              <button key={label} type="button" onClick={() => onClick?.()} className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left font-semibold transition-colors hover:bg-sunken">
                <Icon size={20} className="text-muted" aria-hidden="true" />
                <span className="flex-1">{label}</span>
                <ChevronRight size={18} className="text-muted" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        <div>
          <button type="button" onClick={() => setConfirmClear(true)} className="min-h-[44px] font-semibold text-danger underline-offset-4 hover:underline">
            Clear data on this device
          </button>
          <p className="text-sm text-muted">Signs you out and removes saved products and settings.</p>
        </div>
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="Clear data on this device?"
          confirmLabel="Clear data"
          danger
          onConfirm={clearDeviceData}
          onClose={() => setConfirmClear(false)}
        >
          You will be signed out, and your saved products and settings here will be gone for good.
        </ConfirmDialog>
      )}
    </div>
  );
};

export default SettingsScreen;
