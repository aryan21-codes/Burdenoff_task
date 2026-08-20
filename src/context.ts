import type { PrismaClient } from '@prisma/client';
import { prisma } from './db/client.js';
import { FolderService } from './services/folder.service.js';
import { BookmarkService } from './services/bookmark.service.js';

export interface GraphQLContext {
  prisma: PrismaClient;
  folderService: FolderService;
  bookmarkService: BookmarkService;
  request?: Request;
}

export function createContext(initialContext?: Partial<GraphQLContext>): GraphQLContext {
  const db = initialContext?.prisma ?? prisma;
  return {
    prisma: db,
    folderService: initialContext?.folderService ?? new FolderService(db),
    bookmarkService: initialContext?.bookmarkService ?? new BookmarkService(db),
    request: initialContext?.request,
  };
}
