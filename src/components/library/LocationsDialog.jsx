import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import Modal, { ModalActions, ModalHeader } from '../Modal';
import { LOCATION_KINDS } from '../../lib/kinds';
import { countLabel } from '../../lib/format';
import { btnPrimary, btnSecondary, field, iconBtn, label } from '../ui';


/** One place: a plain line with its order buttons; Edit opens name, kind and Remove in place. */
function PlaceRow({ location, items, first, last, editing, onEdit, onUpdate, onMove, onRemove }) {
  const uid = useId();
  const [draft, setDraft] = useState(location.name);
  const { icon: Icon } = LOCATION_KINDS.find((k) => k.id === location.kind) ?? LOCATION_KINDS[0];
  /** Saves the name; an empty one snaps back. */
  const commit = () => {
    const name = draft.trim();
    if (!name) setDraft(location.name);
    else if (name !== location.name) onUpdate(location.id, { name });
  };

  return (
    <li className="py-1.5">
      <div className="flex items-center gap-2.5">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted" />
        <p className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{location.name}</span>
          <span className="tabular block text-sm text-muted">{countLabel(items, 'item')}</span>
        </p>
        <button type="button" onClick={() => onMove(location.id, -1)} disabled={first} aria-label={`Move ${location.name} up`} className={`${iconBtn} disabled:opacity-30`}>
          <ArrowUp aria-hidden="true" className="size-4" />
        </button>
        <button type="button" onClick={() => onMove(location.id, 1)} disabled={last} aria-label={`Move ${location.name} down`} className={`${iconBtn} disabled:opacity-30`}>
          <ArrowDown aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          aria-expanded={editing}
          aria-label={`Edit ${location.name}`}
          onClick={() => {
            if (editing) commit();
            onEdit(editing ? null : location.id);
          }}
          className={`${iconBtn} aria-expanded:bg-raised aria-expanded:text-ink`}
        >
          <Pencil aria-hidden="true" className="size-4" />
        </button>
      </div>
      {editing && (
        <div className="mt-1.5 mb-2 grid gap-2 rounded-md bg-raised p-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <div>
            <label htmlFor={`${uid}-name`} className={label}>
              Name
            </label>
            <input
              id={`${uid}-name`}
              value={draft}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                commit();
                onEdit(null);
              }}
              maxLength={60}
              autoComplete="off"
              className={`${field} mt-1.5`}
            />
          </div>
          <div>
            <label htmlFor={`${uid}-kind`} className={label}>
              Kind
            </label>
            <select id={`${uid}-kind`} value={location.kind} onChange={(e) => onUpdate(location.id, { kind: e.target.value })} className={`${field} mt-1.5 pr-8`}>
              {LOCATION_KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={() => onRemove(location)} className={`${btnSecondary} hover:text-danger`}>
            <Trash2 aria-hidden="true" className="size-4" />
            Remove
          </button>
        </div>
      )}
    </li>
  );
}

/**
 * Manage places. Removing a place never removes items: they show under "No place yet" until
 * moved. Each removal can be undone right here; whatever is still removed on close gets an Undo
 * toast (see `onClose`).
 */
function PlacesForm({ locationsApi, itemCounts, titleId, removed, setRemoved, onDone }) {
  const uid = useId();
  const { locations, addLocation, updateLocation, moveLocation, removeLocation, restoreLocation } = locationsApi;
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('physical');
  const [error, setError] = useState('');

  const add = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Name the place.');
      document.getElementById(`${uid}-name`)?.focus();
      return;
    }
    if (locations.some((l) => l.name.toLowerCase() === trimmed.toLowerCase())) {
      setError(`You already have a place called “${trimmed}”.`);
      document.getElementById(`${uid}-name`)?.focus();
      return;
    }
    addLocation({ name: trimmed, kind });
    setName('');
    setError('');
  };

  const remove = (location) => {
    const entry = removeLocation(location.id);
    if (entry) setRemoved((prev) => [entry, ...prev]);
  };

  const undo = (entry) => {
    restoreLocation(entry);
    setRemoved((prev) => prev.filter((e) => e !== entry));
  };

  return (
    <div className="flex max-h-[inherit] flex-col">
      <ModalHeader id={titleId} title="Places" onClose={onDone} />

      <div className="space-y-5 overflow-y-auto px-5 py-4">
        <p className="text-sm text-muted">
          Shelves, rooms, apps and accounts, in the order your library shows them. Removing a place keeps its items; they wait under “No place yet”.
        </p>

        {locations.length > 0 ? (
          <ul className="divide-y divide-line border-y border-line">
            {locations.map((location, index) => (
              <PlaceRow
                key={location.id}
                location={location}
                items={itemCounts.get(location.id) ?? 0}
                first={index === 0}
                last={index === locations.length - 1}
                editing={editingId === location.id}
                onEdit={setEditingId}
                onUpdate={updateLocation}
                onMove={moveLocation}
                onRemove={remove}
              />
            ))}
          </ul>
        ) : (
          <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">No places yet.</p>
        )}

        {removed.length > 0 && (
          <ul className="space-y-1.5" aria-label="Removed places">
            {removed.map((entry) => (
              <li key={entry.item.id} className="flex items-center gap-2 rounded-md bg-raised py-1 pr-1 pl-3 text-sm">
                <span className="min-w-0 flex-1">
                  Removed <strong className="font-semibold">{entry.item.name}</strong>
                  {itemCounts.get(entry.item.id) ? ` · ${countLabel(itemCounts.get(entry.item.id), 'item')} now have no place` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => undo(entry)}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 font-semibold text-accent hover:bg-surface"
                >
                  <Undo2 aria-hidden="true" className="size-4" />
                  Undo
                </button>
              </li>
            ))}
          </ul>
        )}

        <form noValidate onSubmit={add} className="space-y-3 rounded-md border border-line p-4">
          <h3 className="font-display text-lg font-bold">Add a place</h3>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <label htmlFor={`${uid}-name`} className={label}>
                Name
              </label>
              <input
                id={`${uid}-name`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                maxLength={60}
                autoComplete="off"
                placeholder="e.g. Hallway bookcase"
                aria-invalid={!!error}
                aria-describedby={error ? `${uid}-error` : undefined}
                className={`${field} mt-1.5`}
              />
              {error && (
                <p id={`${uid}-error`} className="mt-1.5 text-sm font-medium text-danger">
                  {error}
                </p>
              )}
            </div>
            <div>
              <label htmlFor={`${uid}-kind`} className={label}>
                Kind
              </label>
              <select id={`${uid}-kind`} value={kind} onChange={(e) => setKind(e.target.value)} className={`${field} mt-1.5 pr-8`}>
                {LOCATION_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={`${btnSecondary} sm:mt-7`}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Add
            </button>
          </div>
        </form>
      </div>

      <ModalActions>
        <button type="button" onClick={onDone} className={btnPrimary}>
          Done
        </button>
      </ModalActions>
    </div>
  );
}

/** `onClose(removed)`: the `{ item, index }` entries still removed, newest first. */
export default function LocationsDialog({ open, locationsApi, itemCounts, onClose }) {
  const titleId = useId();
  const [removed, setRemoved] = useState([]); // newest first
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setRemoved([]);
  }
  // Esc, the backdrop, Done and the native close event all land here; only the first one counts.
  const close = () => {
    if (open) onClose(removed);
  };

  return (
    <Modal open={open} onClose={close} labelledBy={titleId} className="w-[min(38rem,calc(100vw-2rem))]">
      <PlacesForm
        locationsApi={locationsApi}
        itemCounts={itemCounts}
        titleId={titleId}
        removed={removed}
        setRemoved={setRemoved}
        onDone={close}
      />
    </Modal>
  );
}
