import { useCallback, useId, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ArrowsCounterClockwise,
  CaretRight,
  ChatCircleDots,
  Gear,
  ShareNetwork,
  SlidersHorizontal,
  SquaresFour,
  Star,
} from '@phosphor-icons/react';
import { AppIcon } from '../components/AppIcon';
import { cx } from '../components/cx';
import { ProPromoCard } from '../components/ProPromoCard';
import { SettingsMenu, type SettingsMenuItem } from '../components/SettingsMenu';
import { useEntitlementStore } from '../store/entitlementStore';
import { useThemeStore } from '../store/themeStore';
import { APP_ROUTES } from './routes';

const rowClass =
  'flex h-[38px] w-full items-center gap-3 rounded-full px-3 text-ui-base transition';

function navClass({ isActive }: { isActive: boolean }) {
  return cx(rowClass, isActive ? 'bg-primary text-on-primary' : 'text-text hover:bg-muted');
}

function stub(name: string): () => void {
  return () => console.info(`[settings] ${name} (not implemented yet)`);
}

const MENU_ITEMS: SettingsMenuItem[] = [
  { id: 'restore', label: 'Restore', icon: ArrowsCounterClockwise, onSelect: stub('Restore') },
  { id: 'rate', label: 'Rate Us', icon: Star, onSelect: stub('Rate Us') },
  { id: 'support', label: 'Support', icon: ChatCircleDots, onSelect: stub('Support') },
  { id: 'more', label: 'More Apps', icon: SquaresFour, onSelect: stub('More Apps') },
  { id: 'share', label: 'Share App', icon: ShareNetwork, onSelect: stub('Share App') },
  { id: 'prefs', label: 'Preferences…', icon: SlidersHorizontal, onSelect: stub('Preferences') },
];

function darkNow(pref: string): boolean {
  return (
    pref === 'dark' ||
    (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );
}

export function Sidebar() {
  const isPro = useEntitlementStore((s) => s.isPro);
  const pref = useThemeStore((s) => s.pref);
  const setPref = useThemeStore((s) => s.setPref);
  const [menuOpen, setMenuOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const dark = darkNow(pref);

  const close = useCallback(() => {
    setMenuOpen(false);
    trigger.current?.focus();
  }, []);

  return (
    <aside className="flex w-[260px] shrink-0 flex-col bg-sidebar border-r border-border px-4 pb-4 pt-4">
      <div className="flex items-center gap-3 px-1 pb-4">
        <AppIcon size={44} />
        <span className="text-title-sheet font-bold text-text">Meetings</span>
      </div>
      <nav aria-label="Main" className="flex flex-1 flex-col">
        {(['Meetings', 'Additional'] as const).map((section) => (
          <div key={section} className="mt-4 flex flex-col gap-2.5">
            <span className="px-3 text-ui-xs text-secondary">{section}</span>
            {APP_ROUTES.filter((r) => r.section === section).map((r) => (
              <NavLink key={r.path} to={r.path} className={navClass}>
                <r.icon size={20} weight="fill" aria-hidden />
                {r.title}
              </NavLink>
            ))}
            {section === 'Additional' && (
              <div className="relative">
                <button
                  ref={trigger}
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls={menuOpen ? menuId : undefined}
                  onClick={() => (menuOpen ? close() : setMenuOpen(true))}
                  className={cx(rowClass, 'text-text hover:bg-muted')}
                >
                  <Gear size={20} weight="fill" aria-hidden />
                  <span className="flex-1 text-left">Settings</span>
                  <CaretRight size={18} weight="bold" aria-hidden />
                </button>
                {menuOpen && (
                  <SettingsMenu
                    id={menuId}
                    darkMode={dark}
                    onToggleDarkMode={() => void setPref(dark ? 'light' : 'dark')}
                    items={MENU_ITEMS}
                    onClose={close}
                    anchor={trigger}
                  />
                )}
              </div>
            )}
          </div>
        ))}
      </nav>
      {isPro ? (
        <span className="self-start rounded-full bg-muted px-3 py-1 text-ui-xs font-medium text-text">
          Pro ✓
        </span>
      ) : (
        <ProPromoCard />
      )}
    </aside>
  );
}
