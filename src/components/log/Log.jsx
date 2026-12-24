import { useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowDown, CalendarHeart, NotebookPen } from 'lucide-react';
import ActivityList from './ActivityList';
import LogStats, { YearSentence } from './LogStats';
import YearReview from './YearReview';
import { KindChips } from '../Chips';
import ItemObject from '../library/ItemObject';
import { frontWidth } from '../../lib/cover';
import { filterActivityByKind, logStats } from '../../lib/log';
import { nowItems } from '../../lib/shelf';
import { btnPrimary, btnSecondary } from '../ui';

/** Log tab: the activity log beside the stats it feeds, both filtered by kind. */
export default function Log({ items, activityApi, onLog, onEdit, onOpenItem, toast }) {
  const { activity, removeActivity, restoreActivity } = activityApi;
  const [kinds, setKinds] = useState([]);
  const empty = items.length === 0;
  const shown = useMemo(() => filterActivityByKind(activity, items, kinds), [activity, items, kinds]);

  const stats = useMemo(() => logStats(activity, items, { kinds }), [activity, items, kinds]);
  const [review, setReview] = useState(false);
  const reduceMotion = useReducedMotion();
  const statsRef = useRef(null);

  const remove = (entry, title) => {
    const removed = removeActivity(entry.id);
    if (!removed) return;
    toast.show({
      message: `Deleted the ${title} entry.`,
      actionLabel: 'Undo',
      onAction: () => restoreActivity(removed),
    });
  };

  const logButton = (extra = '') => (
    <button type="button" onClick={() => onLog()} disabled={empty} className={`${btnPrimary} ${extra}`}>
      <NotebookPen aria-hidden="true" className="size-4" />
      Log something
    </button>
  );

  if (activity.length === 0) {
    const now = nowItems(items).slice(0, 6);
    return (
      <div className="max-w-2xl space-y-5">
        <div>
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Nothing logged yet</h2>
          <p className="mt-1 max-w-prose text-muted">
            {empty
              ? 'Put something in the library first, then log what you play, read, watch and hear.'
              : 'Log when you start, finish or sit down with something. What you finish, how long it took and what gathers dust show up here.'}
          </p>
        </div>
        {now.length > 0 && (
          <section aria-labelledby="log-now-heading">
            <h3 id="log-now-heading" className="font-display text-lg font-bold">
              Start with what you're in the middle of
            </h3>
            <ul className="mt-3 flex flex-wrap items-end gap-4">
              {now.map((item) => (
                <li key={item.id} className="w-24">
                  <button type="button" onClick={() => onLog({ itemId: item.id })} className="lib-obj group flex w-full flex-col text-left">
                    <span className="flex h-24 items-end">
                      <ItemObject item={item} origin="log" width={frontWidth(item, '6rem')} />
                    </span>
                    <span className="mt-2 line-clamp-2 text-sm leading-tight font-semibold group-hover:text-accent">
                      <span className="sr-only">Log </span>
                      {item.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {empty ? (
          <a href="#library" className={`${btnPrimary} no-underline`}>
            Go to the library
          </a>
        ) : (
          logButton()
        )}
      </div>
    );
  }

  if (review) return <YearReview activity={activity} items={items} onOpenItem={onOpenItem} onBack={() => setReview(false)} />;

  const toStats = () => {
    statsRef.current?.focus({ preventScroll: true });
    statsRef.current?.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold sm:text-4xl">
          The log{' '}
          <span className="tabular font-sans text-base font-semibold text-muted">
            {shown.length} {shown.length === 1 ? 'entry' : 'entries'}
          </span>
        </h2>
        <div className="flex gap-2">
          <button type="button" onClick={() => setReview(true)} aria-label="Year in review" className={`${btnSecondary} max-sm:px-3`}>
            <CalendarHeart aria-hidden="true" className="size-4" />
            <span className="max-sm:hidden">Year in review</span>
          </button>
          {logButton()}
        </div>
      </div>

      <div className="lg:hidden">
        <YearSentence year={stats.year} figures={stats.figures} />
        <button type="button" onClick={toStats} className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-accent">
          <ArrowDown aria-hidden="true" className="size-4" />
          All stats
        </button>
      </div>

      <KindChips value={kinds} onChange={setKinds} legend="Show entries for these kinds" />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <aside ref={statsRef} tabIndex={-1} aria-label="Stats" className="order-last scroll-mt-20 outline-none">
          <LogStats activity={activity} items={items} kinds={kinds} onOpenItem={onOpenItem} />
        </aside>
        {shown.length === 0 ? (
          <div className="rounded-md border border-dashed border-line-strong px-5 py-10 text-center">
            <p className="font-display text-xl font-bold">Nothing logged for these kinds</p>
            <button type="button" onClick={() => setKinds([])} className={`${btnSecondary} mt-4`}>
              Show every kind
            </button>
          </div>
        ) : (
          <ActivityList activity={shown} items={items} onEdit={onEdit} onRemove={remove} />
        )}
      </div>
    </div>
  );
}
