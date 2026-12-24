import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownToLine, Cloud, Layers, Plus } from 'lucide-react';
import ItemObject from './ItemObject';
import { dropIn } from '../../lib/motion';
import { FACE_HEIGHT, shelfWidth, standsFaceOut } from '../../lib/shelf';
import { countLabel } from '../../lib/format';
import { itemLabel } from './objects';

/** Boards narrower than this (rem) fit a phone, so they sit side by side instead of scrolling edge to edge. */
const PHONE_BOARD = 20;
/** Places this small share a row; a longer one keeps the full width. */
const SMALL_PLACE = 8;

/** The object nearest above or below `from`, on the next board of the same shelf. Null at the edge. */
function neighbourRow(nodes, from, down) {
  const start = from.getBoundingClientRect();
  const x = start.left + start.width / 2;
  const others = nodes
    .map((node) => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({ rect }) => (down ? rect.bottom > start.bottom + 8 : rect.bottom < start.bottom - 8));
  if (!others.length) return null;
  // Objects differ in height but all stand on the board, so the bottom edge tells the rows apart.
  const row = down ? Math.min(...others.map((o) => o.rect.bottom)) : Math.max(...others.map((o) => o.rect.bottom));
  const distance = ({ rect }) => Math.abs(rect.left + rect.width / 2 - x);
  return others.filter((o) => Math.abs(o.rect.bottom - row) < 8).sort((a, b) => distance(a) - distance(b))[0].node;
}

/**
 * One place: a heading and its board. The objects form one roving-tabindex row: Tab enters at the
 * last focused object, Left and Right move along the board, Up and Down change boards, Home and
 * End jump. While arranging, an object in hand moves with Left and Right instead.
 */
function Place({ group, openId, onOpen, selected, arrange }) {
  const reduceMotion = useReducedMotion();
  const [activeId, setActiveId] = useState(null);
  const refs = useRef(new Map());
  const refocus = useRef(null);
  const { items } = group;
  const current = Math.max(0, items.findIndex((i) => i.id === activeId));
  const Icon = group.kind === 'digital' ? Cloud : Layers;
  const headingId = `place-${group.id}`;
  const small = items.length <= SMALL_PLACE;
  const width = shelfWidth(items);
  const heldId = arrange?.heldId ?? null;

  // Reordering can drop focus from the moved object; give it back.
  useEffect(() => {
    if (!refocus.current) return;
    refs.current.get(refocus.current)?.focus();
    refocus.current = null;
  }, [items]);

  const focusAt = (index) => refs.current.get(items[Math.max(0, Math.min(items.length - 1, index))].id)?.focus();

  const onKeyDown = (event) => {
    const { key } = event;
    if (heldId && key === 'Escape') {
      arrange.onHold(null);
      return;
    }
    const heldIndex = items.findIndex((i) => i.id === heldId);
    if (heldIndex !== -1 && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      event.preventDefault();
      const to = heldIndex + (key === 'ArrowRight' ? 1 : -1);
      if (to < 0 || to >= items.length) return;
      refocus.current = heldId;
      arrange.onMove(heldId, group.id, to, { keep: true });
      return;
    }
    if (key === 'ArrowRight') focusAt(current + 1);
    else if (key === 'ArrowLeft') focusAt(current - 1);
    else if (key === 'Home') focusAt(0);
    else if (key === 'End') focusAt(items.length - 1);
    else if (key === 'ArrowDown' || key === 'ArrowUp') {
      const nodes = items.map((i) => refs.current.get(i.id)).filter(Boolean);
      neighbourRow(nodes, refs.current.get(items[current].id), key === 'ArrowDown')?.focus();
    } else return;
    event.preventDefault();
  };

  const onItem = (item, index) => {
    if (!arrange) onOpen(item, 'shelf');
    else if (!heldId) arrange.onHold(item.id);
    else if (heldId === item.id) arrange.onHold(null);
    else arrange.onMove(heldId, group.id, items.findIndex((i) => i.id === heldId) === -1 ? index : adjusted(index));
  };
  // Positions are counted without the object in hand, so targets after it shift back by one.
  const adjusted = (index) => {
    const from = items.findIndex((i) => i.id === heldId);
    return from !== -1 && from < index ? index - 1 : index;
  };

  const onDrop = (event) => {
    if (!heldId) return;
    event.preventDefault();
    const slot = event.target.closest('[data-index]');
    let index = items.length;
    if (slot) {
      const rect = slot.getBoundingClientRect();
      index = Number(slot.dataset.index) + (event.clientX > rect.left + rect.width / 2 ? 1 : 0);
    }
    arrange.onMove(heldId, group.id, adjusted(index));
  };

  const hintText = arrange ? 'Choose an item to pick it up.' : 'Use arrow keys to move along the shelf.';

  return (
    <section
      aria-labelledby={headingId}
      className={`lib-place min-w-0 space-y-2 ${small ? 'lib-place--small' : ''}`}
      style={{ '--w': `${width.toFixed(2)}rem`, '--grow': width.toFixed(2) }}
    >
      <h3
        id={headingId}
        className={`flex flex-wrap items-baseline gap-x-2 font-display font-[750] tracking-tight ${small ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'}`}
      >
        <Icon aria-hidden="true" className="size-[1.125rem] shrink-0 self-center text-muted" />
        <span className="min-w-0">{group.name}</span>
        <span className="tabular font-sans text-sm font-semibold tracking-normal whitespace-nowrap text-muted">
          {small ? (
            <>
              {items.length}
              <span className="sr-only"> items</span>
            </>
          ) : (
            countLabel(items.length, 'item')
          )}
        </span>
      </h3>

      <ul
        className={`lib-board ${width <= PHONE_BOARD ? 'lib-board--fits' : ''}`}
        aria-label={`${group.name}, ${countLabel(items.length, 'item')}. ${hintText}`}
        onKeyDown={onKeyDown}
        onDragOver={arrange ? (event) => heldId && event.preventDefault() : undefined}
        onDrop={arrange ? onDrop : undefined}
      >
        {items.map((item, index) => {
          const face = standsFaceOut(item);
          const held = heldId === item.id;
          return (
            <motion.li key={item.id} data-index={index} className={`lib-slot ${face ? 'lib-slot--face' : ''}`} {...dropIn(index, reduceMotion)}>
              <div
                draggable={arrange ? true : undefined}
                onDragStart={
                  arrange
                    ? (event) => {
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', item.title);
                        arrange.onHold(item.id);
                      }
                    : undefined
                }
                onDragEnd={arrange ? () => arrange.onHold(null) : undefined}
              >
                <button
                  ref={(el) => {
                    if (el) refs.current.set(item.id, el);
                    else refs.current.delete(item.id);
                  }}
                  type="button"
                  tabIndex={index === current ? 0 : -1}
                  onFocus={() => setActiveId(item.id)}
                  onClick={() => onItem(item, index)}
                  aria-label={itemLabel(item, group.id === 'none' ? null : group.name)}
                  aria-haspopup={arrange || selected ? undefined : 'dialog'}
                  aria-pressed={arrange ? held : selected ? selected.has(item.id) : undefined}
                  className={`lib-obj block rounded-[3px] ${held ? 'lib-obj--held' : ''} ${arrange ? 'cursor-grab' : ''}`}
                >
                  <ItemObject
                    item={item}
                    origin="shelf"
                    view={face ? 'front' : 'spine'}
                    height={`${FACE_HEIGHT}rem`}
                    away={openId === item.id}
                    selected={selected?.has(item.id)}
                  />
                </button>
              </div>
            </motion.li>
          );
        })}
        {heldId && (
          <li className="lib-slot pl-1">
            <button
              type="button"
              onClick={() => arrange.onMove(heldId, group.id, adjusted(items.length))}
              aria-label={`Put it at the end of ${group.name}`}
              className="grid h-32 w-11 place-items-center rounded-[3px] border border-dashed border-accent text-accent hover:bg-raised"
            >
              <ArrowDownToLine aria-hidden="true" className="size-5" />
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}

/**
 * Shelf view: one titled board per place, objects standing on it. Places take the width their
 * things need, so small ones share a row; empty places wait in one line at the end.
 */
export default function ShelfView({ groups, openId, onOpen, selected, arrange, onAddTo }) {
  // An empty place needs a board only while there is something in hand to put on it.
  const shown = groups.filter((g) => g.items.length > 0 || arrange?.heldId);
  const empty = groups.filter((g) => g.items.length === 0);
  return (
    <div className="space-y-8">
      <div className="lib-wall">
        {shown.map((group) => (
          <Place key={group.id} group={group} openId={openId} onOpen={onOpen} selected={selected} arrange={arrange} />
        ))}
      </div>
      {empty.length > 0 && !arrange && !selected && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm text-muted">
          <p>Empty for now:</p>
          <ul className="flex flex-wrap gap-2">
            {empty.map((group) => (
              <li key={group.id}>
                <button
                  type="button"
                  onClick={() => onAddTo(group.id)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-line-strong px-3 font-semibold hover:text-ink"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  <span className="sr-only">Add to </span>
                  {group.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
