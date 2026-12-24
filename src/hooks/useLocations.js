import { useCollection } from './useCollection';
import { KEYS, listOf, defaultLocations, normalizeLocation } from '../lib/storage';

const normalizeList = listOf(normalizeLocation);

/** Places items live: `{ id, name, kind: 'physical' | 'digital' }`. */
export function useLocations() {
  const { items, add, update, remove, restore, replace, move } = useCollection(
    KEYS.locations,
    defaultLocations,
    normalizeLocation,
    normalizeList,
  );

  return {
    locations: items,
    /** Returns the new location, or null for an empty name. */
    addLocation: (input) => add({ ...input, id: undefined }),
    updateLocation: update,
    /** Moves a place up (-1) or down (1) the list, which is the order of the shelves. */
    moveLocation: move,
    /** Returns `{ item, index }` for `restoreLocation`. Items keep their `locationId`. */
    removeLocation: remove,
    restoreLocation: restore,
    replaceLocations: replace,
  };
}
