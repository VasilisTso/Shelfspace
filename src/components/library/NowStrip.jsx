import { motion, useReducedMotion } from 'framer-motion';
import ItemObject from './ItemObject';
import { dropIn } from '../../lib/motion';
import { frontWidth } from '../../lib/cover';
import { kindMeta } from '../../lib/kinds';
import { progressLabel } from '../../lib/progress';
import { itemLabel } from './objects';

/** "Now": what the owner is in the middle of (status active), face-out on one row that scrolls sideways. */
export default function NowStrip({ items, placeNames, openId, onOpen }) {
  const reduceMotion = useReducedMotion();
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="now-heading" className="space-y-1">
      <h2 id="now-heading" className="flex items-baseline gap-2.5 font-display text-2xl font-extrabold tracking-tight">
        Now
        <span className="tabular font-sans text-sm font-semibold tracking-normal text-muted">{items.length} in progress</span>
      </h2>
      <ul className="lib-now">
        {items.map((item, index) => (
          <motion.li key={item.id} className="w-(--now) shrink-0 snap-start" {...dropIn(index, reduceMotion)}>
            <button
              type="button"
              onClick={() => onOpen(item, 'now')}
              aria-label={itemLabel(item, placeNames.get(item.locationId))}
              aria-haspopup="dialog"
              className="lib-obj group flex w-full flex-col text-left"
            >
              <div className="flex h-(--now) items-end">
                <ItemObject item={item} origin="now" width={frontWidth(item, 'var(--now)')} away={openId === item.id} />
              </div>
              <span
                aria-hidden="true"
                className="mt-2 line-clamp-2 font-display text-sm leading-tight font-bold [font-variation-settings:'wdth'_92] group-hover:text-accent"
              >
                {item.title}
              </span>
              <span aria-hidden="true" className="tabular mt-0.5 w-full truncate text-xs font-semibold text-muted">
                {progressLabel(item) ?? kindMeta(item.kind).label}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
