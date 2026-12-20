import React, { useState } from 'react';
import { ChevronRight, LogOut, Settings, Tag } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getRemainingScans, TIER_FEATURES } from '../utils/tierConfig';
import { ConfirmDialog, Meter, ScreenHeader } from './ui';

const Row = ({ Icon, label, value, onClick, danger = false }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex min-h-[56px] w-full items-center gap-3 px-4 text-left font-semibold transition-colors hover:bg-sunken ${danger ? 'text-danger' : ''}`}
  >
    <Icon size={20} className={danger ? '' : 'text-muted'} aria-hidden="true" />
    <span className="flex-1">{label}</span>
    {value && <span className="font-normal text-muted">{value}</span>}
    {!danger && <ChevronRight size={18} className="text-muted" aria-hidden="true" />}
  </button>
);

const ProfileScreen = ({ user, setCurrentScreen, savedProducts }) => {
  const { logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const plan = TIER_FEATURES[user.tier];
  const remaining = getRemainingScans(user);
  const { maxSavedProducts } = plan.limitations;
  const joined = new Date(user.joinDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });

  return (
    <div>
      <ScreenHeader title="Account" />
      <div className="screen space-y-6">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-petal text-2xl font-extrabold text-[#4a0a28]" aria-hidden="true">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-extrabold tracking-tight">{user.name}</h2>
            <p className="truncate text-muted">{user.email}</p>
            <p className="text-sm text-muted">Member since {joined}</p>
          </div>
        </div>

        <section className="panel space-y-5 p-4" aria-label="This month">
          <div>
            <p className="mb-2 flex justify-between">
              <span className="font-semibold">Scans left this month</span>
              <span className="tabular-nums">{remaining === 'Unlimited' ? 'Unlimited' : `${remaining} of ${plan.scansPerMonth}`}</span>
            </p>
            {remaining !== 'Unlimited' && <Meter value={remaining} max={plan.scansPerMonth} label="Scans left this month" />}
          </div>
          <div>
            <p className="mb-2 flex justify-between">
              <span className="font-semibold">Saved products</span>
              <span className="tabular-nums">
                {savedProducts.length}{maxSavedProducts === Infinity ? '' : ` of ${maxSavedProducts}`}
              </span>
            </p>
            {maxSavedProducts !== Infinity && <Meter value={savedProducts.length} max={maxSavedProducts} label="Saved products" />}
          </div>
        </section>

        <div className="panel divide-y divide-line overflow-hidden">
          <Row Icon={Tag} label="Plan" value={plan.name} onClick={() => setCurrentScreen('subscription')} />
          <Row Icon={Settings} label="Settings" onClick={() => setCurrentScreen('settings')} />
          <Row Icon={LogOut} label="Log out" onClick={() => setConfirmLogout(true)} danger />
        </div>
      </div>

      {confirmLogout && (
        <ConfirmDialog
          title="Log out?"
          confirmLabel="Log out"
          onConfirm={() => {
            setConfirmLogout(false);
            logout();
          }}
          onClose={() => setConfirmLogout(false)}
        >
          Products saved on this device will be removed from it.
        </ConfirmDialog>
      )}
    </div>
  );
};

export default ProfileScreen;
