import { describe, it, expect, beforeEach } from 'bun:test';
import { createYogaServer } from '../../src/server.js';
import { InMemoryPrismaMock } from '../mocks/prisma.mock.js';
import { FolderService } from '../../src/services/folder.service.js';
import { BookmarkService } from '../../src/services/bookmark.service.js';
import type { PrismaClient } from '@prisma/client';

describe('GraphQL Yoga API (Integration)', () => {
  let mockPrisma: InMemoryPrismaMock;
  let yoga: ReturnType<typeof createYogaServer>;

  beforeEach(() => {
    mockPrisma = new InMemoryPrismaMock();
    const db = mockPrisma as unknown as PrismaClient;
    const folderService = new FolderService(db);
    const bookmarkService = new BookmarkService(db);

    yoga = createYogaServer({
      prisma: db,
      folderService,
      bookmarkService,
    });
  });

  async function executeGraphQL(query: string, variables?: Record<string, unknown>) {
    const response = await yoga.fetch('http://localhost:4000/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    return (await response.json()) as {
      data?: Record<string, unknown>;
      errors?: Array<{
        message: string;
        extensions?: { code?: string; [key: string]: unknown };
      }>;
    };
  }

  it('creates and retrieves folders with nested bookmarks', async () => {
    // 1. Create a Folder
    const createFolderRes = await executeGraphQL(
      `
      mutation CreateFolder($input: CreateFolderInput!) {
        createFolder(input: $input) {
          id
          name
          createdAt
          bookmarks {
            id
          }
        }
      }
    `,
      { input: { name: 'Tech Stack' } }
    );

    expect(createFolderRes.errors).toBeUndefined();
    const folder = createFolderRes.data?.createFolder as { id: string; name: string };
    expect(folder.name).toBe('Tech Stack');
    expect(folder.id).toBeDefined();

    // 2. Create Bookmark inside that folder
    const createBookmarkRes = await executeGraphQL(
      `
      mutation CreateBookmark($input: CreateBookmarkInput!) {
        createBookmark(input: $input) {
          id
          title
          url
          tags
          folderId
        }
      }
    `,
      {
        input: {
          title: 'GraphQL Yoga',
          url: 'https://the-guild.dev/graphql/yoga-server',
          folderId: folder.id,
          tags: ['graphql', 'server'],
        },
      }
    );

    expect(createBookmarkRes.errors).toBeUndefined();
    const bookmark = createBookmarkRes.data?.createBookmark as { id: string; title: string };
    expect(bookmark.title).toBe('GraphQL Yoga');

    // 3. Query folder with nested bookmarks
    const getFolderRes = await executeGraphQL(
      `
      query GetFolder($id: ID!) {
        folder(id: $id) {
          id
          name
          bookmarks {
            id
            title
            url
            tags
            folder {
              id
              name
            }
          }
        }
      }
    `,
      { id: folder.id }
    );

    expect(getFolderRes.errors).toBeUndefined();
    const fetchedFolder = getFolderRes.data?.folder as {
      name: string;
      bookmarks: Array<{ title: string; folder: { name: string } }>;
    };
    expect(fetchedFolder.name).toBe('Tech Stack');
    expect(fetchedFolder.bookmarks).toHaveLength(1);
    expect(fetchedFolder.bookmarks[0]?.title).toBe('GraphQL Yoga');
    expect(fetchedFolder.bookmarks[0]?.folder.name).toBe('Tech Stack');
  });

  it('moves a bookmark to another folder', async () => {
    // Setup 2 folders
    const f1 = await mockPrisma.folder.create({ data: { name: 'Source Folder' } });
    const f2 = await mockPrisma.folder.create({ data: { name: 'Target Folder' } });

    const bm = await mockPrisma.bookmark.create({
      data: { title: 'Site', url: 'https://site.com', folderId: f1.id },
    });

    const moveRes = await executeGraphQL(
      `
      mutation MoveBookmark($id: ID!, $folderId: ID!) {
        moveBookmark(id: $id, folderId: $folderId) {
          id
          folderId
          folder {
            id
            name
          }
        }
      }
    `,
      { id: bm.id, folderId: f2.id }
    );

    expect(moveRes.errors).toBeUndefined();
    const moved = moveRes.data?.moveBookmark as { folderId: string; folder: { name: string } };
    expect(moved.folderId).toBe(f2.id);
    expect(moved.folder.name).toBe('Target Folder');
  });

  it('updates and deletes a bookmark', async () => {
    const f = await mockPrisma.folder.create({ data: { name: 'General' } });
    const bm = await mockPrisma.bookmark.create({
      data: { title: 'Old Title', url: 'https://old.com', folderId: f.id },
    });

    // Update
    const updateRes = await executeGraphQL(
      `
      mutation UpdateBookmark($id: ID!, $input: UpdateBookmarkInput!) {
        updateBookmark(id: $id, input: $input) {
          id
          title
          url
        }
      }
    `,
      { id: bm.id, input: { title: 'New Title', url: 'https://new.com' } }
    );

    expect(updateRes.errors).toBeUndefined();
    const updated = updateRes.data?.updateBookmark as { title: string; url: string };
    expect(updated.title).toBe('New Title');
    expect(updated.url).toBe('https://new.com/');

    // Delete
    const deleteRes = await executeGraphQL(
      `
      mutation DeleteBookmark($id: ID!) {
        deleteBookmark(id: $id) {
          id
          title
        }
      }
    `,
      { id: bm.id }
    );

    expect(deleteRes.errors).toBeUndefined();
    const deleted = deleteRes.data?.deleteBookmark as { id: string };
    expect(deleted.id).toBe(bm.id);
  });

  it('supports search and cursor-based pagination in bookmarks query', async () => {
    const f = await mockPrisma.folder.create({ data: { name: 'Resources' } });

    for (let i = 1; i <= 6; i++) {
      await mockPrisma.bookmark.create({
        data: {
          title: `TypeScript Guide ${i}`,
          url: `https://typescriptlang.org/guide/${i}`,
          folderId: f.id,
        },
      });
    }

    // Search query with take=3
    const page1Res = await executeGraphQL(
      `
      query SearchBookmarks($search: String, $take: Int, $cursor: String) {
        bookmarks(search: $search, take: $take, cursor: $cursor) {
          totalCount
          pageInfo {
            hasNextPage
            hasPreviousPage
            endCursor
          }
          edges {
            cursor
            node {
              id
              title
            }
          }
        }
      }
    `,
      { search: 'typescript', take: 3 }
    );

    expect(page1Res.errors).toBeUndefined();
    const page1 = page1Res.data?.bookmarks as {
      totalCount: number;
      pageInfo: { hasNextPage: boolean; endCursor: string };
      edges: Array<{ cursor: string; node: { title: string } }>;
    };

    expect(page1.totalCount).toBe(6);
    expect(page1.edges).toHaveLength(3);
    expect(page1.pageInfo.hasNextPage).toBe(true);

    // Page 2
    const page2Res = await executeGraphQL(
      `
      query GetPage2($search: String, $take: Int, $cursor: String) {
        bookmarks(search: $search, take: $take, cursor: $cursor) {
          pageInfo {
            hasNextPage
            hasPreviousPage
          }
          edges {
            node {
              id
              title
            }
          }
        }
      }
    `,
      { search: 'typescript', take: 3, cursor: page1.pageInfo.endCursor }
    );

    expect(page2Res.errors).toBeUndefined();
    const page2 = page2Res.data?.bookmarks as {
      pageInfo: { hasNextPage: boolean; hasPreviousPage: boolean };
      edges: Array<{ node: { title: string } }>;
    };

    expect(page2.edges).toHaveLength(3);
    expect(page2.pageInfo.hasNextPage).toBe(false);
    expect(page2.pageInfo.hasPreviousPage).toBe(true);
  });

  it('returns meaningful BAD_USER_INPUT GraphQL error for invalid bookmark input', async () => {
    const f = await mockPrisma.folder.create({ data: { name: 'Valid' } });

    // Try creating bookmark with invalid URL
    const res = await executeGraphQL(
      `
      mutation CreateInvalidBookmark($input: CreateBookmarkInput!) {
        createBookmark(input: $input) {
          id
        }
      }
    `,
      {
        input: {
          title: 'Valid Title',
          url: 'htp://broken-url',
          folderId: f.id,
        },
      }
    );

    expect(res.data).toBeNull();
    expect(res.errors).toBeDefined();
    expect(res.errors).toHaveLength(1);
    expect(res.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0]?.message).toMatch(/http or https protocol|Malformed or invalid URL/);
  });

  it('returns meaningful NOT_FOUND GraphQL error when target folder does not exist', async () => {
    const res = await executeGraphQL(
      `
      mutation CreateBookmarkInMissingFolder($input: CreateBookmarkInput!) {
        createBookmark(input: $input) {
          id
        }
      }
    `,
      {
        input: {
          title: 'Valid Title',
          url: 'https://valid.com',
          folderId: 'non-existent-folder-id',
        },
      }
    );

    expect(res.data).toBeNull();
    expect(res.errors).toBeDefined();
    expect(res.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
    expect(res.errors?.[0]?.message).toContain('Folder with ID "non-existent-folder-id" was not found.');
  });
});
