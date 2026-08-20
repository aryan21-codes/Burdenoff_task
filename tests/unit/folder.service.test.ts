import { describe, it, expect, beforeEach } from 'bun:test';
import { FolderService } from '../../src/services/folder.service.js';
import { InMemoryPrismaMock } from '../mocks/prisma.mock.js';
import { NotFoundError, ValidationError } from '../../src/errors/index.js';
import type { PrismaClient } from '@prisma/client';

describe('FolderService', () => {
  let mockPrisma: InMemoryPrismaMock;
  let folderService: FolderService;

  beforeEach(() => {
    mockPrisma = new InMemoryPrismaMock();
    folderService = new FolderService(mockPrisma as unknown as PrismaClient);
  });

  describe('createFolder', () => {
    it('successfully creates a folder with a valid name', async () => {
      const folder = await folderService.createFolder('Engineering');
      expect(folder).toBeDefined();
      expect(folder.name).toBe('Engineering');
      expect(folder.id).toBeDefined();

      const all = await folderService.getAllFolders();
      expect(all).toHaveLength(1);
      expect(all[0]?.name).toBe('Engineering');
    });

    it('rejects creating a folder with empty or whitespace name', async () => {
      await expect(folderService.createFolder('')).rejects.toThrow(ValidationError);
      await expect(folderService.createFolder('   ')).rejects.toThrow(ValidationError);
    });
  });

  describe('getFolderById', () => {
    it('returns folder with nested bookmarks', async () => {
      const folder = await folderService.createFolder('Design');
      await mockPrisma.bookmark.create({
        data: {
          title: 'Figma',
          url: 'https://figma.com',
          folderId: folder.id,
          tags: ['design', 'ui'],
        },
      });

      const fetched = await folderService.getFolderById(folder.id);
      expect(fetched).not.toBeNull();
      expect(fetched?.name).toBe('Design');
      expect(fetched?.bookmarks).toHaveLength(1);
      expect(fetched?.bookmarks[0]?.title).toBe('Figma');
    });

    it('returns null for non-existent folder ID', async () => {
      const fetched = await folderService.getFolderById('non-existent-id');
      expect(fetched).toBeNull();
    });
  });

  describe('requireFolder', () => {
    it('returns folder if found', async () => {
      const created = await folderService.createFolder('Marketing');
      const found = await folderService.requireFolder(created.id);
      expect(found.id).toBe(created.id);
    });

    it('throws NotFoundError if folder does not exist', async () => {
      await expect(folderService.requireFolder('missing-id')).rejects.toThrow(NotFoundError);
    });
  });
});
