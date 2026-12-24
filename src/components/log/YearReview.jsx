import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import ItemObject from '../library/ItemObject';
import { itemLabel } from '../library/objects';
import { RatingStars } from '../library/Rating';
import { BarList, YearSentence } from './LogStats';
import { frontWidth } from '../../lib/cover';
import { countLabel, plural } from '../../lib/format';
import { logYears, yearReview } from '../../lib/log';
import { btnSecondary, field } from '../ui';

function Section({ id, title, children, className = '' }) {
  return (
    <section aria-labelledby={id} className={className}>
      <h3 id={id} className="font-display text-xl font-bold sm:text-2xl">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** An item as its cover, opening its detail sheet. */
function CoverButton({ item, rating, origin, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(item.id)} aria-label={itemLabel(item)} aria-haspopup="dialog" className="lib-obj group flex w-full flex-col text-left">
      <span className="flex h-(--size) items-end">
        <ItemObject item={item} origin={origin} width={frontWidth(item, 'var(--size)')} />
      </span>
      <span aria-hidden="true" className="mt-2 line-clamp-2 font-display text-sm leading-tight font-bold group-hover:text-accent">
        {item.title}
      </span>
      {rating > 0 && <RatingStars value={rating} className="mt-1" />}
    </button>
  );
}

/** One year of the log as a page: the sentence, the best of it, every finish on its month, and who was there. */
export default function YearReview({ activity, items, onOpenItem, onBack }) {
  const thisYear = new Date().getFullYear();
  const years = useMemo(() => {
    const logged = logYears(activity);
    return logged.length ? logged : [thisYear];
  }, [activity, thisYear]);
  const [chosen, setChosen] = useState(years[0]);
  const year = years.includes(chosen) ? chosen : years[0];
  const review = useMemo(() => yearReview(activity, items, year), [activity, items, year]);
  const { stats, months, best, company } = review;
  const headingRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <article className="space-y-10">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onBack} className={btnSecondary}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to the log
          </button>
          {years.length > 1 && (
            <select aria-label="Year" value={year} onChange={(e) => setChosen(Number(e.target.value))} className={`${field} tabular w-28! pr-8`}>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="tabular font-display text-3xl font-extrabold tracking-tight outline-none sm:text-4xl">
          Your {year}
        </h2>
        <div className="max-w-prose">
          <YearSentence year={year} figures={stats.figures} past={year !== thisYear} />
        </div>
      </header>

      {best.length > 0 && (
        <Section id="review-best" title="The ones you loved">
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-6 [--size:8rem] sm:[--size:11rem]">
            {best.map(({ item, rating }) => (
              <li key={item.id} className="w-(--size)">
                <CoverButton item={item} rating={rating} origin="review-best" onOpen={onOpenItem} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {months.length > 0 && (
        <Section id="review-months" title="Finished, month by month">
          <ol className="mt-3 divide-y divide-line border-y border-line">
            {months.map((month) => (
              <li key={month.month} className="grid gap-3 py-4 sm:grid-cols-[9rem_1fr]">
                <h4 className="font-display text-lg font-bold">
                  {month.label} <span className="tabular font-sans text-sm font-semibold text-muted">{month.finishes.length}</span>
                </h4>
                <ul className="flex flex-wrap gap-4 [--size:5.5rem]">
                  {month.finishes.map(({ entry, item }) => (
                    <li key={entry.id} className="w-(--size)">
                      <CoverButton item={item} origin={`review-${entry.id}`} onOpen={onOpenItem} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <div className="grid items-start gap-10 md:grid-cols-2">
        {stats.mostUsed.length > 0 && (
          <Section id="review-most" title="What you came back to">
            <BarList
              max={stats.mostUsed[0].count}
              rows={stats.mostUsed.map(({ item, count }) => ({ key: item.id, label: item.title, value: count, unit: plural(count, 'time') }))}
            />
          </Section>
        )}
        {company.length > 0 && (
          <Section id="review-company" title="Who you played with">
            <BarList max={company[0].count} rows={company.map((p) => ({ key: p.name, label: p.name, value: p.count, unit: plural(p.count, 'time') }))} />
            {stats.winners?.[0] && (
              <p className="mt-4 text-muted">
                <strong className="font-semibold text-ink">{stats.winners[0].name}</strong> won the most, {countLabel(stats.winners[0].wins, 'game')} out of {stats.winners[0].played}.
              </p>
            )}
          </Section>
        )}
      </div>
    </article>
  );
}
