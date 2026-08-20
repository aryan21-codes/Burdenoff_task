import { describe, it, expect } from 'bun:test';
import { encodeCursor, decodeCursor, buildConnection } from '../../src/utils/pagination.js';

describe('Pagination Utilities', () => {
  describe('encodeCursor & decodeCursor', () => {
    it('correctly encodes and decodes a record ID', () => {
      const id = '123e4567-e89b-12d3-a456-426614174000';
      const encoded = encodeCursor(id);
      expect(typeof encoded).toBe('string');
      expect(encoded).not.toBe(id);

      const decoded = decodeCursor(encoded);
      expect(decoded).toBe(id);
    });

    it('gracefully handles raw IDs if passed directly', () => {
      const plainId = 'some-plain-id';
      expect(decodeCursor(plainId)).toBe(plainId);
    });
  });

  describe('buildConnection', () => {
    it('constructs an empty connection with correct pageInfo', () => {
      const connection = buildConnection([], false, false, 0);
      expect(connection.edges).toHaveLength(0);
      expect(connection.totalCount).toBe(0);
      expect(connection.pageInfo).toEqual({
        hasNextPage: false,
        hasPreviousPage: false,
        startCursor: null,
        endCursor: null,
      });
    });

    it('constructs edges with cursors and sets pageInfo cursors correctly', () => {
      const items = [
        { id: 'item-1', name: 'First' },
        { id: 'item-2', name: 'Second' },
      ];

      const connection = buildConnection(items, true, false, 10);
      expect(connection.edges).toHaveLength(2);
      expect(connection.edges[0]?.node).toEqual(items[0]);
      expect(connection.edges[0]?.cursor).toBe(encodeCursor('item-1'));
      expect(connection.edges[1]?.node).toEqual(items[1]);
      expect(connection.edges[1]?.cursor).toBe(encodeCursor('item-2'));

      expect(connection.pageInfo.hasNextPage).toBe(true);
      expect(connection.pageInfo.hasPreviousPage).toBe(false);
      expect(connection.pageInfo.startCursor).toBe(encodeCursor('item-1'));
      expect(connection.pageInfo.endCursor).toBe(encodeCursor('item-2'));
      expect(connection.totalCount).toBe(10);
    });
  });
});
