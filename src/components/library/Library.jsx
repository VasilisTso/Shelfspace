import { useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup } from 'framer-motion';
import { Plus } from 'lucide-react';
import LibraryToolbar from './LibraryToolbar';
import NowStrip from './NowStrip';
import ShelfView from './ShelfView';
import GridView from './GridView';
import ListView from './ListView';
import ItemSheet from './ItemSheet';
import ItemDialog from './ItemDialog';
import LentDialog from './LentDialog';
import LocationsDialog from './LocationsDialog';
import QuickAddDialog from './QuickAddDialog';
import { ArrangeBar, SelectBar } from './ModeBar';
import {
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  DEFAULT_VIEW,
  UNPLACED_ID,
  groupByLocation,
  isFiltered,
  matchesFilters,
  normalizeSort,
  normalizeView,
  nowItems,
  sortItems,
  standsFaceOut,
  tagsByUse,
} from '../../lib/shelf';
import { countLabel } from '../../lib/format';
import { statusLabel } from '../../lib/kinds';
import { playStatsByGame } from '../../lib/plays';
import { KEYS } from '../../lib/storage';
import { usePersistentState } from '../../hooks/usePersistentState';
import { btnPrimary, btnSecondary } from '../ui';
import './library.css';

const defaultView = () => DEFAULT_VIEW;
const defaultSort = () => DEFAULT_SORT;

export default function Library({ itemsApi, locationsApi, activity, open, setOpen, onLog, toast }) {
  const { items, addItem, updateItem, updateItems, removeItem, removeItems, restoreItem } = itemsApi;
  const { locations } = locationsApi;
  const [view, setView] = usePersistentState(KEYS.view, defaultView, normalizeView);
  const [sort, setSort] = usePersistentState(KEYS.sort, defaultSort, normalizeSort);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [dialog, setDialog] = useState({ open: false, item: null });
  const [placesOpen, setPlacesOpen] = useState(false);
  const [lentOpen, setLentOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  /** Ids picked for bulk editing, or null when not selecting. */
  const [selected, setSelected] = useState(null);
  /** `{ heldId, before }` while arranging shelves: the item in hand and what Undo goes back to. */
  const [arranging, setArranging] = useState(null);

  const useStats = useMemo(() => playStatsByGame(activity), [activity]);
  const tags = useMemo(() => tagsByUse(items), [items]);
  const locationIds = useMemo(() => new Set(locations.map((l) => l.id)), [locations]);
  const placeNames = useMemo(() => new Map(locations.map((l) => [l.id, l.name])), [locations]);
  const itemCounts = useMemo(() => {
    const counts = new Map();
    for (const item of items) counts.set(item.locationId, (counts.get(item.locationId) ?? 0) + 1);
    return counts;
  }, [items]);

  const filtered = isFiltered(filters);
  const visible = useMemo(
    () => sortItems(items.filter((i) => matchesFilters(i, filters, locationIds)), sort, useStats),
    [items, filters, locationIds, sort, useStats],
  );
  const groups = useMemo(
    () => groupByLocation(visible, locations, { keepEmpty: !filtered }),
    [visible, locations, filtered],
  );
  const now = useMemo(() => nowItems(items), [items]);
  const lentCount = items.filter((i) => i.lentTo).length;

  const openItem = open ? items.find((i) => i.id === open.id) : null;
  const openIdFor = (origin) => (open?.origin === origin ? open.id : null);

  const clearFilters = () => setFilters(DEFAULT_FILTERS);
  // Re-key the views on filter change so the entrance replays; edits animate in place.
  const filterKey = JSON.stringify({ ...filters, query: filters.query.trim() });

  const openAdd = (locationId = null) => setDialog({ open: true, item: null, locationId });
  const openEdit = (item) => {
    setOpen(null);
    setDialog({ open: true, item });
  };
  const closeDialog = () => setDialog((d) => ({ ...d, open: false }));

  const save = (values) => {
    if (dialog.item) {
      updateItem(dialog.item.id, values);
      toast.show({ message: `Saved changes to ${values.title}.` });
    } else {
      const added = addItem(values);
      if (added && !matchesFilters(added, filters, locationIds)) {
        toast.show({ message: `Added ${added.title}. Your filters hide it.`, actionLabel: 'Show all', onAction: clearFilters });
      } else if (added) {
        toast.show({ message: `Added ${added.title} to the library.` });
      }
    }
    closeDialog();
  };

  const remove = (item) => {
    setOpen(null);
    const removed = removeItem(item.id);
    if (!removed) return;
    toast.show({ message: `Removed ${item.title}.`, actionLabel: 'Undo', onAction: () => restoreItem(removed) });
  };

  const start = (item) => {
    setOpen(null);
    const before = { status: item.status, progress: item.progress };
    updateItem(item.id, { status: 'active', progress: null });
    toast.show({ message: `Started ${item.title}. It's on your Now shelf.`, actionLabel: 'Undo', onAction: () => updateItem(item.id, before) });
  };

  const bringBack = (item) => {
    setOpen(null);
    const before = { lentTo: item.lentTo, lentAt: item.lentAt };
    updateItem(item.id, { lentTo: '', lentAt: null });
    toast.show({ message: `${item.title} is back home.`, actionLabel: 'Undo', onAction: () => updateItem(item.id, before) });
  };

  const saveSeveral = (list) => {
    const added = list.map(addItem).filter(Boolean);
    setQuickOpen(false);
    toast.show({
      message: `Added ${countLabel(added.length, 'item')} to the library.`,
      actionLabel: 'Undo',
      onAction: () => removeItems(added.map((i) => i.id)),
    });
  };

  // ---------- selecting ----------

  const picked = selected ? items.filter((i) => selected.has(i.id)) : [];
  const toggleSelected = (item) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(item.id)) next.add(item.id);
      return next;
    });
  /** Applies `patchFor(item)` to the selection, with one Undo for all of it. */
  const changePicked = (patchFor, message) => {
    const before = updateItems(new Map(picked.map((item) => [item.id, patchFor(item)])));
    toast.show({ message, actionLabel: 'Undo', onAction: () => updateItems(before) });
  };
  const pickedLabel = countLabel(picked.length, 'item');
  const movePicked = (id) => {
    const locationId = id === UNPLACED_ID ? null : id;
    // A new shelf has its own order, so they join at the end.
    changePicked(() => ({ locationId, order: null }), locationId ? `Moved ${pickedLabel} to ${placeNames.get(id)}.` : `Took ${pickedLabel} off their shelves.`);
  };

  // ---------- arranging ----------

  const beginArrange = () => {
    setSelected(null);
    setFilters(DEFAULT_FILTERS);
    setView('shelf');
    setSort('manual');
    const before = new Map(items.map((i) => [i.id, { order: i.order, locationId: i.locationId }]));
    // The first time, start from the order on screen rather than from scratch.
    if (items.every((i) => i.order == null)) updateItems(new Map(sortItems(items, sort, useStats).map((i, order) => [i.id, { order }])));
    setArranging({ heldId: null, before, moved: false });
  };
  const moveItem = (id, placeId, index, { keep = false } = {}) => {
    const shelf = groups.find((g) => g.id === placeId)?.items.filter((i) => i.id !== id) ?? [];
    const item = items.find((i) => i.id === id);
    if (!item) return;
    shelf.splice(index, 0, item);
    const patches = new Map(shelf.map((i, order) => [i.id, { order }]));
    patches.set(id, { order: index, locationId: placeId === UNPLACED_ID ? null : placeId });
    updateItems(patches);
    setArranging((a) => ({ ...a, heldId: keep ? id : null, moved: true }));
  };
  const endArrange = () => {
    const { before, moved } = arranging;
    setArranging(null);
    if (moved) toast.show({ message: 'Shelves arranged.', actionLabel: 'Undo', onAction: () => updateItems(before) });
  };

  const onOpen = (item, origin) => (selected ? toggleSelected(item) : setOpen({ id: item.id, origin }));

  const closePlaces = (removed) => {
    setPlacesOpen(false);
    if (!removed.length) return;
    const names = removed.map((e) => e.item.name);
    toast.show({
      message: removed.length === 1 ? `Removed ${names[0]}.` : `Removed ${removed.length} places.`,
      actionLabel: 'Undo',
      // Oldest first, so each lands back at its old index.
      onAction: () => [...removed].reverse().forEach((entry) => locationsApi.restoreLocation(entry)),
    });
  };

  const defaults = {
    locationId: dialog.locationId ?? (filters.location !== 'any' && filters.location !== 'none' ? filters.location : locations[0]?.id),
  };

  return (
    <LayoutGroup>
      <div className="space-y-5 sm:space-y-6">
        {!filtered && !selected && !arranging && <NowStrip items={now} placeNames={placeNames} openId={openIdFor('now')} onOpen={onOpen} />}

        <div className="space-y-5">
          {arranging ? (
            <ArrangeBar held={items.find((i) => i.id === arranging.heldId)} count={items.length} onDone={endArrange} />
          ) : (
            <LibraryToolbar
              filters={filters}
              onChange={setFilters}
              onClear={clearFilters}
              sort={sort}
              onSortChange={setSort}
              view={view}
              onViewChange={setView}
              locations={locations}
              tags={tags}
              shownCount={visible.length}
              total={items.length}
              lentCount={lentCount}
              selecting={Boolean(selected)}
              onAdd={() => openAdd()}
              onQuickAdd={() => setQuickOpen(true)}
              onPlaces={() => setPlacesOpen(true)}
              onLent={() => setLentOpen(true)}
              onSelect={() => setSelected(new Set())}
              onArrange={beginArrange}
            />
          )}
          {selected && (
            <SelectBar
              count={picked.length}
              shownCount={visible.length}
              locations={locations}
              allTags={tags.map((t) => t.tag)}
              onAll={() => setSelected(new Set(visible.map((i) => i.id)))}
              onNone={() => setSelected(new Set())}
              onMove={movePicked}
              onStatus={(status) => changePicked(() => ({ status }), `Set ${pickedLabel} to ${statusLabel(status).toLowerCase()}.`)}
              onTag={(tag) =>
                changePicked(
                  (item) => ({ tags: item.tags.some((t) => t.toLowerCase() === tag.toLowerCase()) ? item.tags : [...item.tags, tag] }),
                  `Tagged ${pickedLabel} ${tag}.`,
                )
              }
              onDone={() => setSelected(null)}
            />
          )}

          {filtered && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3 text-sm text-muted">
              <p className="tabular" aria-live="polite">
                Showing {visible.length} of {items.length}
              </p>
              <button type="button" onClick={clearFilters} className="font-semibold text-accent underline underline-offset-4 hover:no-underline">
                Clear filters
              </button>
            </div>
          )}

          {items.length === 0 ? (
            <div className="rounded-md border border-dashed border-line-strong px-6 py-12 text-center">
              <h3 className="font-display text-2xl font-bold">An empty shelf</h3>
              <p className="mx-auto mt-1 max-w-sm text-muted">
                Add the games, books, films and music you own or want. They show up here, in the picker and in the log.
              </p>
              <button type="button" onClick={() => openAdd()} className={`${btnPrimary} mt-5`}>
                <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
                Add your first item
              </button>
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-md border border-dashed border-line-strong px-6 py-10 text-center">
              <h3 className="font-display text-2xl font-bold">Nothing here fits</h3>
              <p className="mx-auto mt-1 max-w-sm text-muted">Loosen a filter or clear them all.</p>
              <button type="button" onClick={clearFilters} className={`${btnSecondary} mt-5`}>
                Clear filters
              </button>
            </div>
          ) : (
            <div key={`${view}:${filterKey}`}>
              {view === 'grid' ? (
                <GridView items={visible} placeNames={placeNames} openId={openIdFor('grid')} onOpen={onOpen} selected={selected} />
              ) : view === 'list' ? (
                <ListView
                  items={visible}
                  placeNames={placeNames}
                  openId={openIdFor('list')}
                  onOpen={onOpen}
                  onLog={onLog}
                  selected={selected}
                  onEdit={(item) => setDialog({ open: true, item })}
                  onRemove={remove}
                />
              ) : (
                <ShelfView
                  groups={groups}
                  openId={openIdFor('shelf')}
                  onOpen={onOpen}
                  selected={selected}
                  arrange={arranging && { heldId: arranging.heldId, onHold: (heldId) => setArranging((a) => ({ ...a, heldId })), onMove: moveItem }}
                  onAddTo={openAdd}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Before the dialogs: its exit hands focus and interactivity back before a dialog opens. */}
      <AnimatePresence>
        {openItem && (
          <ItemSheet
            key={openItem.id}
            item={openItem}
            origin={open.origin}
            fromSpine={open.origin === 'shelf' && !standsFaceOut(openItem)}
            placeName={placeNames.get(openItem.locationId)}
            stats={useStats.get(openItem.id)}
            onClose={() => setOpen(null)}
            onUpdate={(patch) => updateItem(openItem.id, patch)}
            onEdit={() => openEdit(openItem)}
            onStart={() => start(openItem)}
            onBack={() => bringBack(openItem)}
            onLog={(prefill) => {
              setOpen(null);
              onLog({ itemId: openItem.id, ...prefill });
            }}
            onRemove={() => remove(openItem)}
          />
        )}
      </AnimatePresence>

      <ItemDialog
        open={dialog.open}
        item={dialog.item}
        items={items}
        locations={locations}
        allTags={tags.map((t) => t.tag)}
        defaults={defaults}
        onSave={save}
        onClose={closeDialog}
      />

      <QuickAddDialog
        open={quickOpen}
        items={items}
        locations={locations}
        defaultLocation={defaults.locationId}
        onSave={saveSeveral}
        onClose={() => setQuickOpen(false)}
      />

      <LentDialog open={lentOpen} items={items} onUpdate={updateItem} onClose={() => setLentOpen(false)} />

      <LocationsDialog open={placesOpen} locationsApi={locationsApi} itemCounts={itemCounts} onClose={closePlaces} />
    </LayoutGroup>
  );
}
