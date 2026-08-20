import { folderResolvers } from './folder.resolvers.js';
import { bookmarkResolvers } from './bookmark.resolvers.js';

export const resolvers = {
  Query: {
    ...folderResolvers.Query,
    ...bookmarkResolvers.Query,
  },
  Mutation: {
    ...folderResolvers.Mutation,
    ...bookmarkResolvers.Mutation,
  },
  Folder: folderResolvers.Folder,
  Bookmark: bookmarkResolvers.Bookmark,
};
