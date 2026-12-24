import { useId, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  Ellipsis,
  GripVertical,
  HandHelping,
  LayoutGrid,
  Library,
  List,
  ListChecks,
  ListPlus,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import Menu from '../Menu';
import Modal, { ModalActions, ModalHeader } from '../Modal';
import { ChipGroup, KindChips, TagChips, TagPicker } from '../Chips';
import { countLabel } from '../../lib/format';
import { kindHasField } from '../../lib/kinds';
import { LENGTH_BUCKETS, PLAYER_OPTIONS, SORTS, STATUS_OPTIONS, VIEWS, moreFiltersCount } from '../../lib/shelf';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { btnPrimary, btnSecondary, chip, field } from '../ui';

const VIEW_ICONS = { shelf: Library, grid: LayoutGrid, list: List };
const PLAYER_CHIPS = PLAYER_OPTIONS.map((id) => ({ id, label: id === 'any' ? 'Any' : id }));

function ViewSwitch({ value, onChange }) {
  return (
    <fieldset className="flex shrink-0 rounded-md border border-line p-0.5">
      <legend className="sr-only">View</legend>
      {VIEWS.map((view) => {
        const Icon = VIEW_ICONS[view.id];
        return (
          <label key={view.id} title={view.label} className="relative">
            <input type="radio" name="library-view" value={view.id} checked={value === view.id} onChange={() => onChange(view.id)} className="peer sr-only" />
            <span className="inline-flex h-[2.125rem] min-w-9 items-center justify-center gap-1.5 rounded-[5px] px-2.5 text-sm font-semibold text-muted transition-colors duration-150 hover:text-ink peer-checked:bg-raised peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
              <Icon aria-hidden="true" className="size-4" />
              <span className="max-xl:sr-only">{view.label}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** A native select; on phones it shrinks to an icon with the select laid over it. */
function SortSelect({ value, onChange }) {
  return (
    <div className="relative shrink-0 max-sm:size-10">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid place-items-center rounded-md border border-line-strong text-muted sm:hidden"
      >
        <ArrowUpDown className="size-4" />
      </span>
      <select
        aria-label="Sort"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${field} pr-8 max-sm:absolute max-sm:inset-0 max-sm:opacity-0 sm:w-44 sm:text-sm`}
      >
        {SORTS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function PlaceSelect({ value, onChange, locations }) {
  const id = useId();
  return (
    <div className="sm:w-56">
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-muted">
        Place
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} pr-8`}>
        <option value="any">Every place</option>
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
        <option value="none">No place yet</option>
      </select>
    </div>
  );
}

/**
 * Library controls. From 640px one line (heading, search, sort, view, more, Add) over kind chips
 * and a Filters disclosure. Phones: heading, view, more and Add, then search, sort and Filters,
 * which opens a bottom sheet that counts what it leaves. While `selecting`, only finding things
 * stays: the select bar below holds the actions.
 */
export default function LibraryToolbar({
  filters,
  onChange,
  onClear,
  sort,
  onSortChange,
  view,
  onViewChange,
  locations,
  tags,
  shownCount,
  total,
  lentCount,
  selecting = false,
  onAdd,
  onQuickAdd,
  onPlaces,
  onLent,
  onSelect,
  onArrange,
}) {
  const searchId = useId();
  const panelId = useId();
  const sheetTitle = useId();
  const wide = useMediaQuery('(min-width: 640px)');
  const extra = moreFiltersCount(filters);
  const [open, setOpen] = useState(false);
  const set = (key) => (value) => onChange({ ...filters, [key]: value });
  const count = extra + (!wide && filters.kinds.length > 0 ? 1 : 0);

  // Player counts only mean something for board and video games.
  const showPlayers = !filters.kinds.length || filters.kinds.some((k) => kindHasField(k, 'players'));

  const menu = [
    { id: 'quick', label: 'Add several', detail: 'Paste a list of titles', icon: ListPlus, onSelect: onQuickAdd },
    ...(total > 0
      ? [
          { id: 'select', label: 'Select items', detail: 'Move, tag or set status together', icon: ListChecks, onSelect: onSelect },
          { id: 'arrange', label: 'Arrange shelves', detail: 'Put things in your own order', icon: GripVertical, onSelect: onArrange },
        ]
      : []),
    { id: 'places', label: 'Places', detail: 'Add, rename and reorder shelves', icon: MapPin, onSelect: onPlaces },
    { id: 'lent', label: 'Lent out', detail: lentCount ? countLabel(lentCount, 'thing') : 'Nothing right now', icon: HandHelping, onSelect: onLent },
  ];

  const status = <ChipGroup legend="Status" name="library-status" options={STATUS_OPTIONS} value={filters.status} onChange={set('status')} />;
  const length = <ChipGroup legend="Length" name="library-length" options={LENGTH_BUCKETS} value={filters.length} onChange={set('length')} />;
  const players = showPlayers && <ChipGroup legend="Players" name="library-players" options={PLAYER_CHIPS} value={filters.players} onChange={set('players')} />;
  const place = <PlaceSelect value={filters.location} onChange={set('location')} locations={locations} />;

  const filterButton = (
    <button
      type="button"
      aria-expanded={wide ? open : undefined}
      aria-controls={wide ? panelId : undefined}
      aria-haspopup={wide ? undefined : 'dialog'}
      onClick={() => setOpen((o) => !o)}
      className={`${chip} shrink-0 max-sm:h-10 max-sm:border-line-strong ${open || count ? 'text-ink' : ''}`}
    >
      <SlidersHorizontal aria-hidden="true" className="size-4" />
      <span className="max-[22.5rem]:sr-only">Filters</span>
      {count > 0 && (
        <span className="tabular rounded-sm bg-accent-fill px-1.5 text-xs font-bold text-on-accent">
          {count}
          <span className="sr-only"> on</span>
        </span>
      )}
      <ChevronDown aria-hidden="true" className={`size-4 transition-transform max-sm:hidden ${open ? 'rotate-180' : ''}`} />
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-display text-2xl font-extrabold tracking-tight sm:mr-2 sm:text-3xl max-[22.5rem]:sr-only">Library</h2>
        <div className="relative min-w-0 flex-1 max-sm:order-6">
          <label htmlFor={searchId} className="sr-only">
            Search the library
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            id={searchId}
            type="search"
            value={filters.query}
            onChange={(e) => set('query')(e.target.value)}
            placeholder="Search"
            autoComplete="off"
            className={`${field} pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden`}
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => set('query')('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-0.5 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
        <div className="max-sm:order-7">
          <SortSelect value={sort} onChange={onSortChange} />
        </div>
        <div className="max-sm:order-1">
          <ViewSwitch value={view} onChange={onViewChange} />
        </div>
        {!selecting && (
          <>
            <div className="max-sm:order-2">
              <Menu label="More" icon={Ellipsis} items={menu} iconOnly />
            </div>
            <button type="button" onClick={onAdd} aria-label="Add item" className={`${btnPrimary} max-sm:order-3 max-sm:w-10 max-sm:px-0`}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              <span className="max-sm:hidden">Add item</span>
            </button>
          </>
        )}
        <span aria-hidden="true" className="order-5 basis-full sm:hidden" />
        <div className="order-8 sm:hidden">{!wide && filterButton}</div>
      </div>

      {wide && (
        <div className="flex items-center gap-3">
          <KindChips value={filters.kinds} onChange={set('kinds')} />
          <p className="tabular ml-auto text-sm text-muted max-lg:hidden">
            {countLabel(total, 'item')} in{' '}
            <button
              type="button"
              onClick={onPlaces}
              className="min-h-9 font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-current"
            >
              {countLabel(locations.length, 'place')}
            </button>
            {lentCount > 0 && (
              <>
                {' · '}
                <button
                  type="button"
                  onClick={onLent}
                  className="min-h-9 font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-current"
                >
                  {lentCount} lent out
                </button>
              </>
            )}
          </p>
          <div className="max-lg:ml-auto">{filterButton}</div>
        </div>
      )}

      {wide ? (
        <div id={panelId} hidden={!open} className="space-y-4 rounded-md border border-line bg-surface p-4">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            {place}
            {tags.length > 0 && <TagPicker tags={tags} selected={filters.tags} onChange={set('tags')} />}
          </div>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            {status}
            {length}
            {players}
          </div>
        </div>
      ) : (
        <Modal open={open} onClose={() => setOpen(false)} labelledBy={sheetTitle} className="mb-0! w-full! max-w-none! rounded-b-none! border-x-0! border-b-0!">
          <div className="flex max-h-[inherit] flex-col">
            <ModalHeader id={sheetTitle} title="Filters" onClose={() => setOpen(false)} />
            <div className="space-y-5 overflow-y-auto px-5 py-4">
              <KindChips value={filters.kinds} onChange={set('kinds')} legend="Kinds" visibleLegend autoFocus />
              {status}
              {place}
              {length}
              {players}
              {tags.length > 0 && <TagChips tags={tags} selected={filters.tags} onChange={set('tags')} />}
            </div>
            <ModalActions className="pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {count > 0 && (
                <button type="button" onClick={onClear} className={btnSecondary}>
                  Clear
                </button>
              )}
              <button type="button" onClick={() => setOpen(false)} className={`${btnPrimary} tabular flex-1`}>
                <span aria-live="polite">{shownCount ? `Show ${countLabel(shownCount, 'item')}` : 'Nothing fits'}</span>
              </button>
            </ModalActions>
          </div>
        </Modal>
      )}
    </div>
  );
}
