import { useId, useState } from 'react';
import Modal, { ModalActions, ModalHeader } from '../Modal';
import { KINDS, STATUSES, isDigitalFormat, kindMeta } from '../../lib/kinds';
import { countLabel } from '../../lib/format';
import { btnPrimary, btnSecondary, field, hint, label } from '../ui';

/** Titles from pasted text: one per line, list bullets dropped, repeats and titles already owned set aside. */
function readTitles(text, taken) {
  const seen = new Set(taken);
  const titles = [];
  let repeats = 0;
  for (const line of text.split('\n')) {
    const title = line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim().slice(0, 120);
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) repeats += 1;
    else {
      seen.add(key);
      titles.push(title);
    }
  }
  return { titles, repeats };
}

function QuickAddForm({ titleId, items, locations, defaultLocation, onSave, onCancel }) {
  const uid = useId();
  const [kind, setKind] = useState('book');
  const [format, setFormat] = useState(kindMeta('book').formats[0].id);
  const [locationId, setLocationId] = useState(defaultLocation ?? '');
  const [status, setStatus] = useState('backlog');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const taken = items.filter((i) => i.kind === kind).map((i) => i.title.trim().toLowerCase());
  const { titles, repeats } = readTitles(text, taken);

  const submit = (event) => {
    event.preventDefault();
    if (!titles.length) {
      setError(repeats ? 'Everything on that list is already in the library.' : 'Type at least one title.');
      document.getElementById(`${uid}-text`)?.focus();
      return;
    }
    // Same starting player range as the full form.
    const players = kind === 'board' ? { minPlayers: 2, maxPlayers: 4 } : {};
    onSave(titles.map((title) => ({ title, kind, format, status, locationId: locationId || null, ...players })));
  };

  const select = (id, text_, value, onChange, options) => (
    <div className="min-w-0">
      <label htmlFor={`${uid}-${id}`} className={label}>
        {text_}
      </label>
      <select id={`${uid}-${id}`} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} mt-1.5 pr-8`}>
        {options}
      </select>
    </div>
  );
  const option = (o) => (
    <option key={o.id} value={o.id}>
      {o.label ?? o.name}
    </option>
  );

  return (
    <form noValidate onSubmit={submit} className="flex max-h-[inherit] flex-col">
      <ModalHeader id={titleId} title="Add several" onClose={onCancel} />
      <div className="space-y-4 overflow-y-auto px-5 py-4">
        <div className="grid grid-cols-2 gap-3">
          {select('kind', 'Kind', kind, (value) => {
            const next = kindMeta(value).formats[0].id;
            setKind(value);
            setFormat(next);
          }, KINDS.map(option))}
          {select('format', 'Format', format, setFormat, kindMeta(kind).formats.map(option))}
          {select('place', 'Place', locationId, setLocationId, [
            <option key="none" value="">
              No place yet
            </option>,
            ...locations.filter((l) => l.kind === (isDigitalFormat(format) ? 'digital' : 'physical')).map(option),
            ...locations.filter((l) => l.kind !== (isDigitalFormat(format) ? 'digital' : 'physical')).map(option),
          ])}
          {select('status', 'Status', status, setStatus, STATUSES.map(option))}
        </div>
        <div>
          <label htmlFor={`${uid}-text`} className={label}>
            Titles, one per line
          </label>
          <textarea
            id={`${uid}-text`}
            data-autofocus
            rows={7}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError('');
            }}
            aria-invalid={!!error}
            aria-describedby={`${uid}-hint`}
            className={`${field} mt-1.5 h-auto min-h-32 resize-y py-2 leading-snug`}
          />
          <p id={`${uid}-hint`} className={error ? 'mt-1.5 text-sm font-medium text-danger' : `mt-1.5 ${hint}`}>
            {error ||
              (repeats
                ? `${countLabel(repeats, 'title')} already here or repeated, so left out.`
                : 'Creator, year and the rest can be filled in later.')}
          </p>
        </div>
      </div>
      <ModalActions>
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
        <button type="submit" className={`${btnPrimary} tabular`}>
          {titles.length ? `Add ${countLabel(titles.length, 'item')}` : 'Add'}
        </button>
      </ModalActions>
    </form>
  );
}

/** Adds a pasted list of titles as one kind, format and place. `onSave` receives an array of items. */
export default function QuickAddDialog({ open, onClose, ...props }) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId}>
      <QuickAddForm titleId={titleId} onCancel={onClose} {...props} />
    </Modal>
  );
}
