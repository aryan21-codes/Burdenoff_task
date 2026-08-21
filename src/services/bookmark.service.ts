import type { PrismaClient, Bookmark, Prisma } from '@prisma/client';
import {
  validateBookmarkTitle,
  validateBookmarkUrl,
  validateTags,
  validatePaginationArgs,
} from '../utils/validation.js';
import { decodeCursor, buildConnection, type Connection } from '../utils/pagination.js';
import { NotFoundError, ValidationError } from '../errors/index.js';

export interface CreateBookmarkDTO {
  title: string;
  url: string;
  folderId: string;
  tags?: string[] | null;
}

export interface UpdateBookmarkDTO {
  title?: string | null;
  url?: string | null;
  folderId?: string | null;
  tags?: string[] | null;
}

export interface GetBookmarksFilter {
  folderId?: string | null;
  search?: string | null;
  take?: number | null;
  cursor?: string | null;
}

export class BookmarkService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Retrieves paginated bookmarks with optional folder filtering and substring title search.
   */
  async getBookmarks(filter: GetBookmarksFilter = {}): Promise<Connection<Bookmark>> {
    const { take, cursor } = validatePaginationArgs(filter.take, filter.cursor);

    const where: Prisma.BookmarkWhereInput = {};

    if (filter.folderId && filter.folderId.trim().length > 0) {
      where.folderId = filter.folderId.trim();
    }

    if (filter.search && filter.search.trim().length > 0) {
      where.title = {
        contains: filter.search.trim(),
        mode: 'insensitive',
      };
    }

    let decodedId: string | null = null;
    if (cursor) {
      decodedId = decodeCursor(cursor);
      if (!decodedId) {
        throw new ValidationError(`Invalid cursor provided: "${cursor}".`);
      }
    }

    // Query for total count matching filter
    const totalCount = await this.prisma.bookmark.count({ where });

    // Fetch `take + 1` items to determine if hasNextPage is true
    const queryArgs: Prisma.BookmarkFindManyArgs = {
      where,
      take: take + 1,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    };

    if (decodedId) {
      queryArgs.cursor = { id: decodedId };
      queryArgs.skip = 1;
    }

    const records = await this.prisma.bookmark.findMany(queryArgs);

    const hasNextPage = records.length > take;
    const items = hasNextPage ? records.slice(0, take) : records;
    const hasPreviousPage = Boolean(cursor);

    return buildConnection(items, hasNextPage, hasPreviousPage, totalCount);
  }

  /**
   * Retrieves a bookmark by ID or null.
   */
  async getBookmarkById(id: string): Promise<Bookmark | null> {
    return this.prisma.bookmark.findUnique({
      where: { id },
    });
  }

  /**
   * Retrieves a bookmark by ID or throws NotFoundError.
   */
  async requireBookmark(id: string): Promise<Bookmark> {
    const bookmark = await this.prisma.bookmark.findUnique({
      where: { id },
    });

    if (!bookmark) {
      throw new NotFoundError('Bookmark', id);
    }

    return bookmark;
  }

  /**
   * Creates a new bookmark in a specified folder.
   * Validates title, URL, tags, and ensures the target folder exists.
   */
  async createBookmark(dto: CreateBookmarkDTO): Promise<Bookmark> {
    const title = validateBookmarkTitle(dto.title);
    const url = validateBookmarkUrl(dto.url);
    const tags = validateTags(dto.tags);

    if (!dto.folderId || dto.folderId.trim().length === 0) {
      throw new ValidationError('Folder ID is required to create a bookmark.');
    }

    const folderId = dto.folderId.trim();

    // Verify folder existence
    const folderExists = await this.prisma.folder.findUnique({
      where: { id: folderId },
    });

    if (!folderExists) {
      throw new NotFoundError('Folder', folderId);
    }

    return this.prisma.bookmark.create({
      data: {
        title,
        url,
        tags,
        folderId,
      },
    });
  }

  /**
   * Updates an existing bookmark's title, URL, tags, or folder.
   */
  async updateBookmark(id: string, dto: UpdateBookmarkDTO): Promise<Bookmark> {
    // Ensure bookmark exists
    await this.requireBookmark(id);

    const updateData: Prisma.BookmarkUpdateInput = {};

    if (dto.title !== undefined && dto.title !== null) {
      updateData.title = validateBookmarkTitle(dto.title);
    }

    if (dto.url !== undefined && dto.url !== null) {
      updateData.url = validateBookmarkUrl(dto.url);
    }

    if (dto.tags !== undefined && dto.tags !== null) {
      updateData.tags = validateTags(dto.tags);
    }

    if (dto.folderId !== undefined && dto.folderId !== null) {
      const folderId = dto.folderId.trim();
      if (folderId.length === 0) {
        throw new ValidationError('Folder ID cannot be empty.');
      }

      const folderExists = await this.prisma.folder.findUnique({
        where: { id: folderId },
      });

      if (!folderExists) {
        throw new NotFoundError('Folder', folderId);
      }

      updateData.folder = { connect: { id: folderId } };
    }

    return this.prisma.bookmark.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Deletes a bookmark by ID.
   */
  async deleteBookmark(id: string): Promise<Bookmark> {
    // Ensure bookmark exists first for descriptive error if not found
    await this.requireBookmark(id);

    return this.prisma.bookmark.delete({
      where: { id },
    });
  }

  /**
   * Moves a bookmark to a different target folder.
   */
  async moveBookmark(id: string, targetFolderId: string): Promise<Bookmark> {
    if (!targetFolderId || targetFolderId.trim().length === 0) {
      throw new ValidationError('Target folder ID is required to move bookmark.');
    }

    const folderId = targetFolderId.trim();

    // Verify bookmark exists
    await this.requireBookmark(id);

    // Verify target folder exists
    const folderExists = await this.prisma.folder.findUnique({
      where: { id: folderId },
    });

    if (!folderExists) {
      throw new NotFoundError('Folder', folderId);
    }

    return this.prisma.bookmark.update({
      where: { id },
      data: {
        folder: {
          connect: { id: folderId },
        },
      },
    });
  }
}
