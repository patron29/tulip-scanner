import React, { useState } from 'react';
import { TIER_FEATURES } from '../utils/tierConfig';
import { useAuth } from '../contexts/AuthContext';
import PlanList from './PlanList';
import { ConfirmDialog, ScreenHeader } from './ui';

const SubscriptionScreen = ({ onUpgrade, onShowLogin }) => {
  const { user } = useAuth();
  const [chosen, setChosen] = useState(null);

  const currentTier = user?.tier || 'free';
  const current = TIER_FEATURES[currentTier];
  const plan = chosen && TIER_FEATURES[chosen];

  const choose = (key) => (user ? setChosen(key) : onShowLogin?.('register'));

  const confirm = () => {
    onUpgrade(chosen);
    setChosen(null);
  };

  return (
    <div>
      <ScreenHeader title="Plans" />
      <div className="screen">
        {user?.subscriptionEndDate && currentTier !== 'free' && (
          <p className="mb-4 text-muted">
            Your {current.name} plan runs until {new Date(user.subscriptionEndDate).toLocaleDateString()}.
          </p>
        )}
        <PlanList currentTier={currentTier} onChoose={choose} />
        {currentTier !== 'free' && (
          <div className="mt-6 text-center">
            <button type="button" onClick={() => setChosen('free')} className="min-h-[44px] px-4 font-semibold text-danger underline-offset-4 hover:underline">
              Cancel Subscription
            </button>
            <p className="text-sm text-muted">You go back to the Free plan right away.</p>
          </div>
        )}
      </div>

      {plan && (
        <ConfirmDialog
          title={plan.price > current.price ? `Upgrade to ${plan.name}?` : `Switch to ${plan.name}?`}
          onConfirm={confirm}
          onClose={() => setChosen(null)}
          cancelLabel="Not now"
        >
          {plan.price > current.price
            ? `${plan.name} is $${plan.price} a month.`
            : `You will lose the extra features of ${current.name} right away.`}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default SubscriptionScreen;
