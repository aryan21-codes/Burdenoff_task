import type { Folder, Bookmark } from '@prisma/client';
import type { GraphQLContext } from '../context.js';

export const folderResolvers = {
  Query: {
    folders: async (_parent: unknown, _args: unknown, context: GraphQLContext): Promise<Folder[]> => {
      return context.folderService.getAllFolders();
    },

    folder: async (
      _parent: unknown,
      args: { id: string },
      context: GraphQLContext
    ): Promise<Folder | null> => {
      return context.folderService.getFolderById(args.id);
    },
  },

  Mutation: {
    createFolder: async (
      _parent: unknown,
      args: { input: { name: string } },
      context: GraphQLContext
    ): Promise<Folder> => {
      return context.folderService.createFolder(args.input.name);
    },
  },

  Folder: {
    id: (parent: Folder): string => parent.id,
    name: (parent: Folder): string => parent.name,
    createdAt: (parent: Folder): string =>
      parent.createdAt instanceof Date ? parent.createdAt.toISOString() : String(parent.createdAt),
    updatedAt: (parent: Folder): string =>
      parent.updatedAt instanceof Date ? parent.updatedAt.toISOString() : String(parent.updatedAt),
    bookmarks: async (
      parent: Folder & { bookmarks?: Bookmark[] },
      _args: unknown,
      context: GraphQLContext
    ): Promise<Bookmark[]> => {
      if (Array.isArray(parent.bookmarks)) {
        return parent.bookmarks;
      }
      return context.folderService.getBookmarksForFolder(parent.id);
    },
  },
};
