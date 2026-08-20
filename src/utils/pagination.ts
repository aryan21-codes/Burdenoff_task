export interface Edge<T> {
  node: T;
  cursor: string;
}

export interface PageInfo {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  startCursor: string | null;
  endCursor: string | null;
}

export interface Connection<T> {
  edges: Edge<T>[];
  pageInfo: PageInfo;
  totalCount: number;
}

/**
 * Encodes a record ID into an opaque base64 cursor.
 */
export function encodeCursor(id: string): string {
  return Buffer.from(`cursor:${id}`, 'utf8').toString('base64');
}

/**
 * Decodes a base64 cursor into the underlying record ID.
 * Returns null if the cursor is invalid.
 */
export function decodeCursor(cursor: string): string | null {
  try {
    const raw = Buffer.from(cursor, 'base64').toString('utf8');
    if (!raw.startsWith('cursor:')) {
      // Also fallback if plain ID was passed
      return cursor;
    }
    return raw.replace(/^cursor:/, '');
  } catch {
    return null;
  }
}

/**
 * Builds a Relay-style GraphQL Connection object from queried items and pagination state.
 *
 * @param items Array of items returned from query (of length <= limit)
 * @param hasNextPage Whether more records exist beyond the current page
 * @param hasPreviousPage Whether records exist prior to the current cursor
 * @param totalCount Total count of records matching the query filter
 */
export function buildConnection<T extends { id: string }>(
  items: T[],
  hasNextPage: boolean,
  hasPreviousPage: boolean,
  totalCount: number
): Connection<T> {
  const edges: Edge<T>[] = items.map((item) => ({
    node: item,
    cursor: encodeCursor(item.id),
  }));

  const startCursor = edges.length > 0 ? (edges[0]?.cursor ?? null) : null;
  const endCursor = edges.length > 0 ? (edges[edges.length - 1]?.cursor ?? null) : null;

  return {
    edges,
    pageInfo: {
      hasNextPage,
      hasPreviousPage,
      startCursor,
      endCursor,
    },
    totalCount,
  };
}
