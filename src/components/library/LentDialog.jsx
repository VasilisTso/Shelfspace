import { useId, useState } from 'react';
import { House, Undo2 } from 'lucide-react';
import Modal, { ModalHeader } from '../Modal';
import Cover from '../covers/Cover';
import { frontWidth } from '../../lib/cover';
import { countLabel, formatShortDate } from '../../lib/format';
import { agoLabel, daysSince } from '../../lib/log';
import { btnSecondary } from '../ui';

/** Everything out on loan, grouped by who has it, longest gone first. Undo sits in the row. */
function LentList({ items, onUpdate }) {
  // What was lent when the dialog opened, so a returned item keeps its row (and its Undo).
  const [loans] = useState(() =>
    items
      .filter((i) => i.lentTo)
      .map(({ id, lentTo, lentAt }) => ({ id, lentTo, lentAt }))
      .sort((a, b) => (a.lentAt ?? '').localeCompare(b.lentAt ?? '')),
  );
  const byId = new Map(items.map((i) => [i.id, i]));
  const people = [...new Set(loans.map((l) => l.lentTo))]
    .sort((a, b) => a.localeCompare(b))
    .map((person) => [person, loans.filter((l) => l.lentTo === person)]);

  if (!loans.length) {
    return (
      <p className="py-6 text-center text-muted">
        Everything is home. To lend something, open it, choose Edit and fill in “Lent to”.
      </p>
    );
  }
  return people.map(([person, list]) => (
    <section key={person} aria-label={`Lent to ${person}`}>
      <h3 className="flex items-baseline justify-between border-b border-line-strong pb-1.5 text-lg font-bold">
        {person}
        <span className="tabular font-sans text-sm font-semibold text-muted">{countLabel(list.length, 'item')}</span>
      </h3>
      <ul className="divide-y divide-line">
        {list.map((loan) => {
          const item = byId.get(loan.id);
          if (!item) return null;
          const home = !item.lentTo;
          return (
            <li key={loan.id} className="flex items-center gap-3 py-2.5">
              <div className="flex h-14 w-12 shrink-0 items-end justify-center">
                <Cover item={item} style={{ width: frontWidth(item, '3rem', '3.5rem') }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display font-bold">{item.title}</p>
                <p className="tabular text-sm text-muted">
                  {home ? 'Back home' : loan.lentAt ? `Since ${formatShortDate(`${loan.lentAt}T00:00`)}, ${agoLabel(daysSince(`${loan.lentAt}T00:00`))}` : 'No date noted'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdate(item.id, home ? { lentTo: loan.lentTo, lentAt: loan.lentAt } : { lentTo: '', lentAt: null })}
                className={btnSecondary}
              >
                {home ? <Undo2 aria-hidden="true" className="size-4" /> : <House aria-hidden="true" className="size-4" />}
                {home ? 'Undo' : 'It’s back'}
                <span className="sr-only">, {item.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

export default function LentDialog({ open, items, onUpdate, onClose }) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId}>
      <div className="flex max-h-[inherit] flex-col">
        <ModalHeader id={titleId} title="Lent out" onClose={onClose} />
        <div className="space-y-6 overflow-y-auto px-5 py-4">
          <LentList items={items} onUpdate={onUpdate} />
        </div>
      </div>
    </Modal>
  );
}
