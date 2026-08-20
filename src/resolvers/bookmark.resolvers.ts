import type { Bookmark, Folder } from '@prisma/client';
import type { GraphQLContext } from '../context.js';
import type { Connection } from '../utils/pagination.js';
import type { CreateBookmarkDTO, UpdateBookmarkDTO, GetBookmarksFilter } from '../services/bookmark.service.js';

export const bookmarkResolvers = {
  Query: {
    bookmarks: async (
      _parent: unknown,
      args: GetBookmarksFilter,
      context: GraphQLContext
    ): Promise<Connection<Bookmark>> => {
      return context.bookmarkService.getBookmarks(args);
    },
  },

  Mutation: {
    createBookmark: async (
      _parent: unknown,
      args: { input: CreateBookmarkDTO },
      context: GraphQLContext
    ): Promise<Bookmark> => {
      return context.bookmarkService.createBookmark(args.input);
    },

    updateBookmark: async (
      _parent: unknown,
      args: { id: string; input: UpdateBookmarkDTO },
      context: GraphQLContext
    ): Promise<Bookmark> => {
      return context.bookmarkService.updateBookmark(args.id, args.input);
    },

    deleteBookmark: async (
      _parent: unknown,
      args: { id: string },
      context: GraphQLContext
    ): Promise<Bookmark> => {
      return context.bookmarkService.deleteBookmark(args.id);
    },

    moveBookmark: async (
      _parent: unknown,
      args: { id: string; folderId: string },
      context: GraphQLContext
    ): Promise<Bookmark> => {
      return context.bookmarkService.moveBookmark(args.id, args.folderId);
    },
  },

  Bookmark: {
    id: (parent: Bookmark): string => parent.id,
    title: (parent: Bookmark): string => parent.title,
    url: (parent: Bookmark): string => parent.url,
    tags: (parent: Bookmark): string[] => parent.tags ?? [],
    folderId: (parent: Bookmark): string => parent.folderId,
    createdAt: (parent: Bookmark): string =>
      parent.createdAt instanceof Date ? parent.createdAt.toISOString() : String(parent.createdAt),
    updatedAt: (parent: Bookmark): string =>
      parent.updatedAt instanceof Date ? parent.updatedAt.toISOString() : String(parent.updatedAt),
    folder: async (parent: Bookmark, _args: unknown, context: GraphQLContext): Promise<Folder> => {
      return context.folderService.requireFolder(parent.folderId);
    },
  },
};
