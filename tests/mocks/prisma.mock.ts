import type { PrismaClient, Folder, Bookmark, Prisma } from '@prisma/client';

export class InMemoryPrismaMock {
  public folders: Folder[] = [];
  public bookmarks: Bookmark[] = [];

  public folder = {
    findMany: async (args?: Prisma.FolderFindManyArgs): Promise<Folder[]> => {
      let result = [...this.folders];
      if (args?.orderBy) {
        // Simple order by createdAt desc
        result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      }
      return result;
    },

    findUnique: async (args: Prisma.FolderFindUniqueArgs): Promise<(Folder & { bookmarks?: Bookmark[] }) | null> => {
      const folder = this.folders.find((f) => f.id === args.where.id);
      if (!folder) return null;

      if (args.include?.bookmarks) {
        const folderBookmarks = this.bookmarks
          .filter((b) => b.folderId === folder.id)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        return { ...folder, bookmarks: folderBookmarks };
      }

      return folder;
    },

    create: async (args: Prisma.FolderCreateArgs): Promise<Folder> => {
      const newFolder: Folder = {
        id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: args.data.name,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.folders.push(newFolder);
      return newFolder;
    },
  };

  public bookmark = {
    findMany: async (args?: Prisma.BookmarkFindManyArgs): Promise<Bookmark[]> => {
      let result = [...this.bookmarks];

      if (args?.where) {
        if (args.where.folderId) {
          result = result.filter((b) => b.folderId === args.where?.folderId);
        }
        if (args.where.title) {
          const filter = args.where.title as { contains?: string };
          if (filter.contains) {
            const query = filter.contains.toLowerCase();
            result = result.filter((b) => b.title.toLowerCase().includes(query));
          }
        }
      }

      result.sort((a, b) => {
        const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
        if (timeDiff !== 0) return timeDiff;
        return b.id.localeCompare(a.id);
      });

      if (args?.cursor?.id) {
        const cursorIndex = result.findIndex((b) => b.id === args.cursor?.id);
        if (cursorIndex !== -1) {
          result = result.slice(cursorIndex + (args.skip ?? 0));
        }
      }

      if (args?.take !== undefined) {
        result = result.slice(0, args.take);
      }

      return result;
    },

    findUnique: async (args: Prisma.BookmarkFindUniqueArgs): Promise<Bookmark | null> => {
      return this.bookmarks.find((b) => b.id === args.where.id) ?? null;
    },

    count: async (args?: Prisma.BookmarkCountArgs): Promise<number> => {
      let result = [...this.bookmarks];
      if (args?.where) {
        if (args.where.folderId) {
          result = result.filter((b) => b.folderId === args.where?.folderId);
        }
        if (args.where.title) {
          const filter = args.where.title as { contains?: string };
          if (filter.contains) {
            const query = filter.contains.toLowerCase();
            result = result.filter((b) => b.title.toLowerCase().includes(query));
          }
        }
      }
      return result.length;
    },

    create: async (args: Prisma.BookmarkCreateArgs): Promise<Bookmark> => {
      const data = args.data as { title: string; url: string; folderId: string; tags?: string[] };
      const newBookmark: Bookmark = {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        url: data.url,
        tags: data.tags ?? [],
        folderId: data.folderId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.bookmarks.push(newBookmark);
      return newBookmark;
    },

    update: async (args: Prisma.BookmarkUpdateArgs): Promise<Bookmark> => {
      const index = this.bookmarks.findIndex((b) => b.id === args.where.id);
      if (index === -1) {
        throw new Error(`Record to update not found.`);
      }

      const current = this.bookmarks[index];
      if (!current) throw new Error('Record not found');

      const data = args.data as {
        title?: string;
        url?: string;
        tags?: string[];
        folder?: { connect?: { id?: string } };
      };

      const updated: Bookmark = {
        ...current,
        title: data.title !== undefined ? data.title : current.title,
        url: data.url !== undefined ? data.url : current.url,
        tags: data.tags !== undefined ? data.tags : current.tags,
        folderId: data.folder?.connect?.id ?? current.folderId,
        updatedAt: new Date(),
      };

      this.bookmarks[index] = updated;
      return updated;
    },

    delete: async (args: Prisma.BookmarkDeleteArgs): Promise<Bookmark> => {
      const index = this.bookmarks.findIndex((b) => b.id === args.where.id);
      if (index === -1) {
        throw new Error(`Record to delete not found.`);
      }
      const deleted = this.bookmarks.splice(index, 1)[0];
      if (!deleted) throw new Error('Record not found');
      return deleted;
    },
  };

  public reset() {
    this.folders = [];
    this.bookmarks = [];
  }
}

export function createMockPrismaClient(): PrismaClient {
  return new InMemoryPrismaMock() as unknown as PrismaClient;
}
