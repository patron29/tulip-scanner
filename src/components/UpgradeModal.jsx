import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import PlanList from './PlanList';
import { Sheet } from './ui';

const UpgradeModal = ({ onClose, onUpgrade }) => {
  const { user } = useAuth();

  return (
    <Sheet titleId="upgrade-modal-title" onClose={onClose} closeLabel="Close plans" wide>
      <h2 id="upgrade-modal-title" className="mb-5 pr-10 text-2xl font-extrabold tracking-tight">Choose a plan</h2>
      <PlanList currentTier={user?.tier || 'free'} onChoose={onUpgrade} />
    </Sheet>
  );
};

export default UpgradeModal;
