import { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { SPRING } from '../lib/motion';

/**
 * ARIA tabs (automatic activation). Arrow keys move between tabs, Home/End jump to the ends.
 * Pair with `TabPanel` so ids and labels line up. On phones the list is a bar fixed to the bottom
 * of the screen, in reach of the thumb; from 640px it sits inline in the header.
 */
export default function Tabs({ tabs, active, onChange, label }) {
  const refs = useRef({});
  const reduceMotion = useReducedMotion();

  const onKeyDown = (event) => {
    const index = tabs.findIndex((t) => t.id === active);
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next == null) return;
    event.preventDefault();
    const id = tabs[next].id;
    onChange(id);
    refs.current[id]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="flex sm:h-14 sm:gap-1 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-30 max-sm:border-t max-sm:border-line max-sm:bg-bg max-sm:pb-[env(safe-area-inset-bottom)]" onKeyDown={onKeyDown}>
      {tabs.map(({ id, label: tabLabel, icon: Icon, badge, badgeLabel }) => {
        const selected = id === active;
        return (
          <button
            key={id}
            ref={(el) => {
              refs.current[id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={selected}
            aria-controls={`panel-${id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            className={`relative inline-flex h-14 items-center justify-center text-sm font-semibold transition-colors duration-150 max-sm:flex-1 max-sm:flex-col max-sm:gap-0.5 max-sm:text-xs sm:gap-2 sm:px-3 lg:px-4 lg:text-base ${
              selected ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {Icon && <Icon aria-hidden="true" className="size-5 shrink-0 sm:size-4" strokeWidth={2} />}
            <span>{tabLabel}</span>
            {badge != null && (
              <span className="tabular rounded-sm bg-raised px-1.5 text-xs font-semibold text-muted max-md:hidden">
                {badge}
                {badgeLabel && <span className="sr-only"> {badgeLabel}</span>}
              </span>
            )}
            {selected && (
              <motion.span
                layoutId="tab-underline"
                aria-hidden="true"
                className="absolute inset-x-2 h-0.5 max-sm:-top-px sm:bottom-0 rounded-full bg-accent"
                transition={reduceMotion ? { duration: 0 } : SPRING.indicator}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Panel for a tab. Inactive panels stay mounted (hidden) so filters and spins survive tab switches. */
export function TabPanel({ id, active, className = '', children }) {
  return (
    <section
      role="tabpanel"
      id={`panel-${id}`}
      aria-labelledby={`tab-${id}`}
      hidden={id !== active}
      tabIndex={-1}
      className={`outline-none ${className}`}
    >
      {children}
    </section>
  );
}
