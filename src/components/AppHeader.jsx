import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import TulipMark from './TulipMark';

// Home only: the other screens have a title of their own.
const AppHeader = ({ onShowLogin }) => {
  const { user } = useAuth();

  return (
    <header className="flex-shrink-0 bg-butter md:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <span className="flex items-center gap-2 text-xl font-bold text-butter-ink">
          <TulipMark className="h-8 w-7" />
          Tulip
        </span>
        {!user && (
          <button
            type="button"
            onClick={() => onShowLogin('login')}
            className="min-h-[44px] px-2 font-semibold text-butter-ink underline-offset-4 hover:underline"
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
};

export default AppHeader;
