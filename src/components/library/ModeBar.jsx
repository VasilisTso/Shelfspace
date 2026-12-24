import { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { STATUSES } from '../../lib/kinds';
import { countLabel } from '../../lib/format';
import { btnPrimary, btnSecondary, field } from '../ui';

// Stands in for the toolbar while selecting or arranging, and stays in reach under the header.
const bar = 'sticky top-14 z-20 rounded-md border border-line-strong bg-surface p-3';

/** Bulk edit: what is selected, and what to do with it. Each choice applies at once. */
export function SelectBar({ count, shownCount, locations, allTags, onAll, onNone, onMove, onStatus, onTag, onDone }) {
  const uid = useId();
  const [tag, setTag] = useState('');
  const none = count === 0;
  const addTag = (event) => {
    event.preventDefault();
    if (!tag.trim() || none) return;
    onTag(tag.trim());
    setTag('');
  };
  return (
    <section aria-label="Edit selected items" className={bar}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="tabular mr-auto font-semibold" aria-live="polite">
          {none ? 'Pick items to change' : `${count} selected`}
        </p>
        <button type="button" onClick={count >= shownCount ? onNone : onAll} className={btnSecondary}>
          {count >= shownCount && !none ? 'Select none' : `Select all ${shownCount}`}
        </button>
        <button type="button" onClick={onDone} className={btnPrimary}>
          Done
        </button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1.4fr]">
        <select aria-label="Move selected items to" value="" disabled={none} onChange={(e) => onMove(e.target.value)} className={`${field} pr-8 disabled:opacity-50`}>
          <option value="" disabled>
            Move to…
          </option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
          <option value="none">No place yet</option>
        </select>
        <select aria-label="Set status of selected items" value="" disabled={none} onChange={(e) => onStatus(e.target.value)} className={`${field} pr-8 disabled:opacity-50`}>
          <option value="" disabled>
            Set status…
          </option>
          {STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <form onSubmit={addTag} className="flex gap-2 max-sm:col-span-2">
          <input
            aria-label="Tag to add to selected items"
            list={`${uid}-tags`}
            value={tag}
            disabled={none}
            onChange={(e) => setTag(e.target.value)}
            maxLength={40}
            autoComplete="off"
            placeholder="Add a tag"
            className={`${field} disabled:opacity-50`}
          />
          <datalist id={`${uid}-tags`}>
            {allTags.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <button type="submit" disabled={none} className={btnSecondary}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Tag
          </button>
        </form>
      </div>
    </section>
  );
}

/** Arrange mode: says how, and what is in hand. */
export function ArrangeBar({ held, count, onDone }) {
  return (
    <section aria-label="Arrange shelves" className={`${bar} flex items-center gap-3`}>
      <p className="min-w-0 flex-1 text-sm text-muted" aria-live="polite">
        {held ? (
          <>
            <strong className="font-semibold text-ink">{held.title}</strong> is in hand. Choose where it goes, or use the arrow keys.
          </>
        ) : (
          <>
            <strong className="font-semibold text-ink">Arrange your shelves.</strong> Choose an item, then where it goes. With a mouse you can drag.
            <span className="sr-only"> {countLabel(count, 'item')} on the shelves.</span>
          </>
        )}
      </p>
      <button type="button" onClick={onDone} className={btnPrimary}>
        Done
      </button>
    </section>
  );
}
