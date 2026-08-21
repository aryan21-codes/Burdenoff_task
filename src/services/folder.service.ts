import type { PrismaClient, Folder, Bookmark } from '@prisma/client';
import { validateFolderName } from '../utils/validation.js';
import { NotFoundError } from '../errors/index.js';

export interface FolderWithBookmarks extends Folder {
  bookmarks: Bookmark[];
}

export class FolderService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Retrieves all folders ordered by creation date descending.
   */
  async getAllFolders(): Promise<Folder[]> {
    return this.prisma.folder.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Retrieves a single folder by ID including its nested bookmarks.
   * Returns null if folder does not exist.
   */
  async getFolderById(id: string): Promise<FolderWithBookmarks | null> {
    return this.prisma.folder.findUnique({
      where: { id },
      include: {
        bookmarks: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  /**
   * Retrieves a single folder by ID or throws a NotFoundError.
   */
  async requireFolder(id: string): Promise<Folder> {
    const folder = await this.prisma.folder.findUnique({
      where: { id },
    });

    if (!folder) {
      throw new NotFoundError('Folder', id);
    }

    return folder;
  }

  /**
   * Creates a new folder after validating the folder name.
   */
  async createFolder(name: string): Promise<Folder> {
    const sanitizedName = validateFolderName(name);

    return this.prisma.folder.create({
      data: {
        name: sanitizedName,
      },
    });
  }

  /**
   * Retrieves bookmarks for a given folder ID.
   */
  async getBookmarksForFolder(folderId: string): Promise<Bookmark[]> {
    return this.prisma.bookmark.findMany({
      where: { folderId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
