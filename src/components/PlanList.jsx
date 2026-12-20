import React from 'react';
import { Check } from 'lucide-react';
import { TIER_FEATURES } from '../utils/tierConfig';

// The live API refuses paid plans until there is a payment provider (it answers
// 402), so only a local demo with DEMO_UPGRADES shows the upgrade buttons.
const PAID_PLANS_ON_SALE = import.meta.env.DEV;

const scansLabel = ({ scansPerMonth }) =>
  typeof scansPerMonth === 'number' ? `${scansPerMonth} scans a month` : 'Unlimited scans';

// Every plan with what it includes; used by the Plans screen and the upgrade
// dialog. `onChoose` gets the key of the plan that was picked.
const PlanList = ({ currentTier, onChoose, onSale = PAID_PLANS_ON_SALE }) => {
  const currentPrice = TIER_FEATURES[currentTier].price;

  return (
    <ul className="space-y-3">
      {Object.entries(TIER_FEATURES).map(([key, plan]) => {
        const isCurrent = key === currentTier;
        const isUpgrade = plan.price > currentPrice;
        return (
          <li key={key} className={`rounded-2xl border-2 p-5 ${isCurrent ? 'border-leaf' : 'border-line'}`}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-xl font-bold">{plan.name}</h3>
              <p className="text-right">
                <span className="text-xl font-bold tabular-nums">{plan.price ? `$${plan.price}` : 'Free'}</span>
                {plan.price > 0 && <span className="text-muted"> a month</span>}
              </p>
            </div>
            <p className="font-medium text-muted">{scansLabel(plan)}</p>
            <ul className="mt-4 space-y-2">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2">
                  <Check size={18} className="mt-1 flex-shrink-0 text-leaf-ink" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            {isCurrent ? (
              <p className="mt-5 font-semibold text-leaf-ink">Your plan</p>
            ) : isUpgrade && !onSale ? (
              <p className="mt-5 font-semibold text-muted">Not on sale yet</p>
            ) : (
              <button type="button" onClick={() => onChoose(key)} className={`${isUpgrade ? 'btn-primary' : 'btn-quiet'} mt-5 w-full`}>
                {isUpgrade ? `Upgrade to ${plan.name}` : `Switch to ${plan.name}`}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default PlanList;
