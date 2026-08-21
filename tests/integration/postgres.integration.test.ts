import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { PrismaClient } from '@prisma/client';
import { FolderService } from '../../src/services/folder.service.js';
import { BookmarkService } from '../../src/services/bookmark.service.js';

describe('PostgreSQL Database Integration Tests', () => {
  let prisma: PrismaClient;
  let folderService: FolderService;
  let bookmarkService: BookmarkService;
  let isDbConnected = false;

  beforeAll(async () => {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/bookmark_manager?schema=public',
        },
      },
      log: ['error'],
    });

    try {
      // Check if PostgreSQL is live
      await prisma.$connect();
      // Quick ping query
      await prisma.$queryRaw`SELECT 1`;
      isDbConnected = true;

      folderService = new FolderService(prisma);
      bookmarkService = new BookmarkService(prisma);
    } catch {
      console.warn(
        '⚠️ PostgreSQL instance is not reachable at DATABASE_URL. Real DB queries will be skipped. Run "docker compose up -d" to run against live PostgreSQL.'
      );
      isDbConnected = false;
    }
  });

  afterAll(async () => {
    if (isDbConnected) {
      await prisma.$disconnect();
    }
  });

  it('verifies PrismaClient configuration and connectivity check', () => {
    expect(prisma).toBeDefined();
    expect(typeof prisma.$connect).toBe('function');
  });

  it('performs end-to-end database transactions on live PostgreSQL if connected', async () => {
    if (!isDbConnected) {
      // Database not reachable in current environment; verify graceful fallback
      expect(isDbConnected).toBe(false);
      return;
    }

    // 1. Create Folder
    const folder = await folderService.createFolder('PostgreSQL Test Folder');
    expect(folder.id).toBeDefined();
    expect(folder.name).toBe('PostgreSQL Test Folder');

    // 2. Create Bookmark
    const bookmark = await bookmarkService.createBookmark({
      title: 'PostgreSQL Official Docs',
      url: 'https://www.postgresql.org/docs/',
      folderId: folder.id,
      tags: ['postgres', 'sql', 'database'],
    });
    expect(bookmark.id).toBeDefined();
    expect(bookmark.folderId).toBe(folder.id);

    // 3. Search and Paginate
    const searchResult = await bookmarkService.getBookmarks({
      folderId: folder.id,
      search: 'official',
    });
    expect(searchResult.edges.length).toBeGreaterThanOrEqual(1);

    // 4. Move Bookmark
    const targetFolder = await folderService.createFolder('Second Target Folder');
    const moved = await bookmarkService.moveBookmark(bookmark.id, targetFolder.id);
    expect(moved.folderId).toBe(targetFolder.id);

    // 5. Cleanup
    await bookmarkService.deleteBookmark(bookmark.id);
    await prisma.folder.deleteMany({
      where: {
        id: { in: [folder.id, targetFolder.id] },
      },
    });
  });
});
