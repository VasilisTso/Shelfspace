import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { iconBtn } from './ui';

const nodesOf = (menu) => [...(menu?.querySelectorAll('[role="menuitem"]') ?? [])];

function focusItem(menu, index) {
  const nodes = nodesOf(menu);
  if (nodes.length) nodes[(index + nodes.length) % nodes.length].focus({ preventScroll: true });
}

const GAP = 6;
const ROW = 56;

/** Right-aligned under the button, or above it when there is no room below. */
function placeFor(button, count) {
  const rect = button.getBoundingClientRect();
  const right = Math.max(16, document.documentElement.clientWidth - rect.right);
  const below = window.innerHeight - rect.bottom;
  return below < count * ROW + 24 && rect.top > below
    ? { right, bottom: window.innerHeight - rect.top + GAP }
    : { right, top: rect.bottom + GAP };
}

/**
 * Menu button pattern: arrows move, Home/End jump, Esc and Tab close, focus returns to the button.
 * The list floats on `<body>` so clipped rows and scrolling boards never cut it off.
 * `iconOnly` draws a 40px icon button with `label` as its accessible name.
 */
export default function Menu({ label, icon: Icon, items, iconOnly = false, chevron = false, labelClassName = '', className = '' }) {
  const [place, setPlace] = useState(null);
  const open = place !== null;
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    nodesOf(menuRef.current)[0]?.focus({ preventScroll: true });
    const dismiss = () => setPlace(null);
    // Scrolling closes the menu only when it carries the button away; the header's button stays put.
    const { top } = buttonRef.current.getBoundingClientRect();
    const onScroll = () => {
      if (Math.abs(buttonRef.current.getBoundingClientRect().top - top) > 4) dismiss();
    };
    const onPointerDown = (event) => {
      if (!menuRef.current?.contains(event.target) && !buttonRef.current?.contains(event.target)) dismiss();
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', dismiss);
    };
  }, [open]);

  const show = () => setPlace(placeFor(buttonRef.current, items.length));
  const close = () => {
    setPlace(null);
    buttonRef.current?.focus({ preventScroll: true });
  };

  const onMenuKeyDown = (event) => {
    event.stopPropagation();
    const nodes = nodesOf(menuRef.current);
    const index = nodes.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') focusItem(menuRef.current, index + 1);
    else if (event.key === 'ArrowUp') focusItem(menuRef.current, index - 1);
    else if (event.key === 'Home') focusItem(menuRef.current, 0);
    else if (event.key === 'End') focusItem(menuRef.current, nodes.length - 1);
    else if (event.key === 'Escape') close();
    // From the button, Tab carries on to whatever follows it.
    else if (event.key === 'Tab') return close();
    else return undefined;
    event.preventDefault();
    return undefined;
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        id={`${id}-button`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        onClick={() => (open ? setPlace(null) : show())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            event.stopPropagation();
            show();
          }
        }}
        className={`${
          iconOnly
            ? iconBtn
            : 'inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-semibold text-muted transition-colors duration-150 hover:bg-raised hover:text-ink'
        } aria-expanded:bg-raised aria-expanded:text-ink ${className}`}
      >
        <Icon aria-hidden="true" className="size-[1.125rem]" />
        {!iconOnly && <span className={labelClassName}>{label}</span>}
        {chevron && <ChevronDown aria-hidden="true" className="size-4 max-lg:hidden" />}
      </button>
      {open &&
        createPortal(
          <ul
            ref={menuRef}
            id={`${id}-menu`}
            role="menu"
            aria-labelledby={`${id}-button`}
            onKeyDown={onMenuKeyDown}
            style={place}
            className="fixed z-50 w-64 max-w-[calc(100vw-2rem)] rounded-md border border-line-strong bg-surface p-1.5 text-ink shadow-[0_12px_32px_-12px_oklch(0.1_0.02_55/0.55)]"
          >
            {items.map(({ id: itemId, label: itemLabel, detail, icon: ItemIcon, onSelect, danger }) => (
              <li key={itemId} role="none">
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    close();
                    onSelect(buttonRef.current);
                  }}
                  className={`flex min-h-11 w-full items-start gap-2.5 rounded-sm px-2 py-2.5 text-left text-sm hover:bg-raised focus-visible:bg-raised ${danger ? 'hover:text-danger' : ''}`}
                >
                  <ItemIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
                  <span className="min-w-0">
                    <span className="block font-semibold">{itemLabel}</span>
                    {detail && <span className="block text-xs text-muted">{detail}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}
