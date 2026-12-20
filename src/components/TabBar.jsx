import React from 'react';
import { Bookmark, CircleUserRound, House, ScanBarcode, Tag } from 'lucide-react';
import TulipMark from './TulipMark';

const TABS = [
  { screen: 'home', label: 'Home', Icon: House },
  { screen: 'saved', label: 'Saved', Icon: Bookmark },
  { screen: 'scanner', label: 'Scan', Icon: ScanBarcode },
  { screen: 'subscription', label: 'Plans', Icon: Tag },
  { screen: 'profile', label: 'Account', Icon: CircleUserRound },
];

// A tab stays lit on the screens reached from it.
const PARENT = { settings: 'profile' };

// Along the bottom on phones, down the side from tablet width.
const TabBar = ({ currentScreen, onSelect }) => {
  const active = PARENT[currentScreen] || currentScreen;

  return (
    <nav
      aria-label="Main"
      className="z-30 flex-shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:order-first md:w-52 md:border-r md:border-t-0 md:p-4"
    >
      <div className="mb-6 hidden items-center gap-2 px-3 pt-2 text-xl font-bold md:flex">
        <TulipMark className="h-9 w-8" />
        Tulip
      </div>
      <ul className="mx-auto flex max-w-md md:flex-col md:gap-1">
        {TABS.map(({ screen, label, Icon }) => {
          const isActive = active === screen;
          const isScan = screen === 'scanner';
          return (
            <li key={screen} className="flex-1 md:flex-none">
              <button
                type="button"
                onClick={() => onSelect(screen)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors md:h-12 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-base ${
                  isActive ? 'text-leaf-ink md:bg-leaf-soft' : 'text-muted hover:text-ink'
                }`}
              >
                <span
                  className={`flex h-8 items-center justify-center rounded-full ${
                    isScan ? 'w-14 bg-leaf text-leaf-on md:w-8' : isActive ? 'w-14 bg-leaf-soft md:w-8' : 'w-14 md:w-8'
                  }`}
                >
                  <Icon size={isScan ? 22 : 21} aria-hidden="true" />
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default TabBar;
