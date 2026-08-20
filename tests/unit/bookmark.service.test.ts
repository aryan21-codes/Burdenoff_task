import { describe, it, expect, beforeEach } from 'bun:test';
import { BookmarkService } from '../../src/services/bookmark.service.js';
import { InMemoryPrismaMock } from '../mocks/prisma.mock.js';
import { NotFoundError, ValidationError } from '../../src/errors/index.js';
import type { PrismaClient, Folder } from '@prisma/client';

describe('BookmarkService', () => {
  let mockPrisma: InMemoryPrismaMock;
  let bookmarkService: BookmarkService;
  let defaultFolder: Folder;

  beforeEach(async () => {
    mockPrisma = new InMemoryPrismaMock();
    bookmarkService = new BookmarkService(mockPrisma as unknown as PrismaClient);

    defaultFolder = await mockPrisma.folder.create({
      data: { name: 'Reading List' },
    });
  });

  describe('createBookmark', () => {
    it('creates a bookmark with valid inputs', async () => {
      const bookmark = await bookmarkService.createBookmark({
        title: 'Prisma Documentation',
        url: 'https://www.prisma.io/docs',
        folderId: defaultFolder.id,
        tags: ['db', 'orm'],
      });

      expect(bookmark).toBeDefined();
      expect(bookmark.title).toBe('Prisma Documentation');
      expect(bookmark.url).toBe('https://www.prisma.io/docs');
      expect(bookmark.tags).toEqual(['db', 'orm']);
      expect(bookmark.folderId).toBe(defaultFolder.id);
    });

    it('rejects empty or whitespace title', async () => {
      await expect(
        bookmarkService.createBookmark({
          title: '   ',
          url: 'https://example.com',
          folderId: defaultFolder.id,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('rejects invalid or malformed URL', async () => {
      await expect(
        bookmarkService.createBookmark({
          title: 'Invalid URL Site',
          url: 'not-a-valid-url',
          folderId: defaultFolder.id,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('throws NotFoundError when target folder does not exist', async () => {
      await expect(
        bookmarkService.createBookmark({
          title: 'Some Site',
          url: 'https://example.com',
          folderId: 'non-existent-folder-id',
        })
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('updateBookmark', () => {
    it('updates title, url, tags, and moves to a valid folder', async () => {
      const original = await bookmarkService.createBookmark({
        title: 'Original Title',
        url: 'https://original.com',
        folderId: defaultFolder.id,
        tags: ['v1'],
      });

      const secondFolder = await mockPrisma.folder.create({
        data: { name: 'Archive' },
      });

      const updated = await bookmarkService.updateBookmark(original.id, {
        title: 'Updated Title',
        url: 'https://updated.com',
        folderId: secondFolder.id,
        tags: ['v2', 'reviewed'],
      });

      expect(updated.title).toBe('Updated Title');
      expect(updated.url).toBe('https://updated.com/');
      expect(updated.tags).toEqual(['v2', 'reviewed']);
      expect(updated.folderId).toBe(secondFolder.id);
    });

    it('throws NotFoundError if updating a non-existent bookmark', async () => {
      await expect(
        bookmarkService.updateBookmark('missing-bookmark', { title: 'New' })
      ).rejects.toThrow(NotFoundError);
    });

    it('throws NotFoundError if moving to a non-existent folder during update', async () => {
      const bookmark = await bookmarkService.createBookmark({
        title: 'Valid',
        url: 'https://valid.com',
        folderId: defaultFolder.id,
      });

      await expect(
        bookmarkService.updateBookmark(bookmark.id, { folderId: 'non-existent-folder' })
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('deleteBookmark', () => {
    it('deletes an existing bookmark', async () => {
      const bookmark = await bookmarkService.createBookmark({
        title: 'To Delete',
        url: 'https://delete-me.com',
        folderId: defaultFolder.id,
      });

      const deleted = await bookmarkService.deleteBookmark(bookmark.id);
      expect(deleted.id).toBe(bookmark.id);

      const found = await bookmarkService.getBookmarkById(bookmark.id);
      expect(found).toBeNull();
    });

    it('throws NotFoundError if deleting a non-existent bookmark', async () => {
      await expect(bookmarkService.deleteBookmark('non-existent-id')).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('moveBookmark', () => {
    it('successfully moves bookmark to another folder', async () => {
      const bookmark = await bookmarkService.createBookmark({
        title: 'Site',
        url: 'https://site.com',
        folderId: defaultFolder.id,
      });

      const newFolder = await mockPrisma.folder.create({
        data: { name: 'Projects' },
      });

      const moved = await bookmarkService.moveBookmark(bookmark.id, newFolder.id);
      expect(moved.folderId).toBe(newFolder.id);
    });

    it('throws NotFoundError if moving bookmark to non-existent folder', async () => {
      const bookmark = await bookmarkService.createBookmark({
        title: 'Site',
        url: 'https://site.com',
        folderId: defaultFolder.id,
      });

      await expect(
        bookmarkService.moveBookmark(bookmark.id, 'missing-folder-id')
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('getBookmarks query, search, and pagination', () => {
    it('supports substring title search (case-insensitive)', async () => {
      await bookmarkService.createBookmark({
        title: 'GraphQL Yoga Documentation',
        url: 'https://the-guild.dev/graphql/yoga-server',
        folderId: defaultFolder.id,
      });
      await bookmarkService.createBookmark({
        title: 'Prisma Client Guide',
        url: 'https://www.prisma.io',
        folderId: defaultFolder.id,
      });

      const result = await bookmarkService.getBookmarks({ search: 'yoga' });
      expect(result.edges).toHaveLength(1);
      expect(result.edges[0]?.node.title).toBe('GraphQL Yoga Documentation');
      expect(result.totalCount).toBe(1);
    });

    it('filters bookmarks by folderId', async () => {
      const otherFolder = await mockPrisma.folder.create({ data: { name: 'Other' } });

      await bookmarkService.createBookmark({
        title: 'Default Bookmark',
        url: 'https://default.com',
        folderId: defaultFolder.id,
      });
      await bookmarkService.createBookmark({
        title: 'Other Bookmark',
        url: 'https://other.com',
        folderId: otherFolder.id,
      });

      const result = await bookmarkService.getBookmarks({ folderId: otherFolder.id });
      expect(result.edges).toHaveLength(1);
      expect(result.edges[0]?.node.title).toBe('Other Bookmark');
      expect(result.totalCount).toBe(1);
    });

    it('handles cursor-based pagination across multiple pages', async () => {
      // Create 5 bookmarks
      for (let i = 1; i <= 5; i++) {
        await bookmarkService.createBookmark({
          title: `Item ${i}`,
          url: `https://item${i}.com`,
          folderId: defaultFolder.id,
        });
      }

      // Page 1: take 2
      const page1 = await bookmarkService.getBookmarks({ take: 2 });
      expect(page1.edges).toHaveLength(2);
      expect(page1.totalCount).toBe(5);
      expect(page1.pageInfo.hasNextPage).toBe(true);
      expect(page1.pageInfo.endCursor).toBeDefined();

      // Page 2: take 2 starting from page 1 endCursor
      const page2 = await bookmarkService.getBookmarks({
        take: 2,
        cursor: page1.pageInfo.endCursor,
      });
      expect(page2.edges).toHaveLength(2);
      expect(page2.pageInfo.hasNextPage).toBe(true);
      expect(page2.pageInfo.hasPreviousPage).toBe(true);

      // Page 3: final page
      const page3 = await bookmarkService.getBookmarks({
        take: 2,
        cursor: page2.pageInfo.endCursor,
      });
      expect(page3.edges).toHaveLength(1);
      expect(page3.pageInfo.hasNextPage).toBe(false);
    });
  });
});
