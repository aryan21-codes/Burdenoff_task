# 📑 Bookmark Manager - GraphQL API

A clean, production-grade Bookmark Manager backend API built with **Bun**, **TypeScript** (Strict Mode, no `any`), **GraphQL Yoga** (Schema-First), **PostgreSQL**, **Prisma ORM**, and **Docker Compose**.

---

## 🚀 Quick Start (Local Setup)

Follow this streamlined 4-step workflow to get the server running locally:

```bash
# 1. Start PostgreSQL via Docker Compose
docker compose up -d postgres

# 2. Install dependencies
bun install

# 3. Generate Prisma client & apply database migrations
bun run gendb

# 4. Start the development server (with hot reload)
bun run dev
```

The GraphQL API and interactive GraphiQL playground will be accessible at:
👉 **[http://localhost:4000/graphql](http://localhost:4000/graphql)**

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime** | [Bun](https://bun.sh/) | High-performance JavaScript/TypeScript runtime & test runner |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | Strict static typing (`strict: true`, no `any`) |
| **API Layer** | [GraphQL Yoga](https://the-guild.dev/graphql/yoga-server) | Schema-first GraphQL server with custom error masking |
| **Database** | [PostgreSQL 16](https://www.postgresql.org/) | Relational database engine |
| **ORM** | [Prisma](https://www.prisma.io/) | Type-safe database queries, schema modeling & migrations |
| **Containers** | [Docker Compose](https://docs.docker.com/compose/) | Isolated local database and service orchestration |

---

## 📁 Project Structure

```
├── prisma/
│   ├── schema.prisma                  # Prisma data models, relations & indexes
│   └── migrations/                    # Automated Prisma SQL migrations
├── src/
│   ├── db/
│   │   └── client.ts                  # Prisma Client singleton
│   ├── errors/
│   │   └── index.ts                   # Custom GraphQLError classes & error codes
│   ├── resolvers/
│   │   ├── bookmark.resolvers.ts      # Bookmark queries, mutations & field resolvers
│   │   ├── folder.resolvers.ts        # Folder queries, mutations & field resolvers
│   │   └── index.ts                   # Root resolver aggregation
│   ├── services/
│   │   ├── bookmark.service.ts        # Bookmark business logic, filtering & pagination
│   │   └── folder.service.ts          # Folder business logic & nested aggregation
│   ├── types/
│   │   └── bun.d.ts                   # Bun global & test runner type declarations
│   ├── utils/
│   │   ├── pagination.ts              # Cursor encoding, decoding & Connection builder
│   │   └── validation.ts              # URL, string trimming & pagination validators
│   ├── context.ts                     # GraphQL Context dependency injection
│   ├── schema.graphql                 # Schema-First GraphQL type definitions
│   ├── server.ts                      # GraphQL Yoga instance configuration
│   └── index.ts                       # Server HTTP entrypoint
├── tests/
│   ├── mocks/
│   │   └── prisma.mock.ts             # In-memory Prisma mock for isolated testing
│   ├── unit/
│   │   ├── bookmark.service.test.ts   # Bookmark domain & CRUD tests
│   │   ├── folder.service.test.ts     # Folder domain tests
│   │   ├── pagination.test.ts         # Cursor pagination unit tests
│   │   └── validation.test.ts         # Validation rules unit tests
│   └── integration/
│       ├── graphql-api.test.ts        # Full GraphQL Yoga API integration test suite
│       └── postgres.integration.test.ts # Live PostgreSQL integration tests
├── .github/workflows/
│   └── ci.yml                         # Automated CI pipeline (lint, typecheck, test)
├── docker-compose.yml                 # Local PostgreSQL container service
├── Dockerfile                         # Production multi-stage container build
├── tsconfig.json                      # Strict TypeScript compiler options
└── package.json                       # Scripts and dependencies
```

---

## ⚙️ Environment Variables

Configuration is loaded from `.env`. An example file [`.env.example`](.env.example) is provided:

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | `number` | `4000` | Port for the GraphQL server |
| `NODE_ENV` | `string` | `development` | Application environment (`development` / `production` / `test`) |
| `DATABASE_URL` | `string` | `postgresql://postgres:postgres@localhost:5432/bookmark_manager?schema=public` | PostgreSQL connection string |

---

## 🗄️ Database Architecture & Migrations

### Data Model

```
+-----------------------------------+          +-----------------------------------+
|              Folder               |          |             Bookmark              |
+-----------------------------------+          +-----------------------------------+
| id: String (UUID) [PK]            | 1      * | id: String (UUID) [PK]            |
| name: String                      | <------- | title: String                     |
| created_at: DateTime [IDX]        |          | url: String                       |
| updated_at: DateTime              |          | tags: String[]                    |
+-----------------------------------+          | folder_id: String [FK, IDX]       |
                                               | created_at: DateTime [IDX]        |
                                               | updated_at: DateTime              |
                                               +-----------------------------------+
```

### Key Design Decisions:
1. **Indexes**:
   - `bookmarks(folder_id)`: Accelerates queries retrieving bookmarks for specific folders.
   - `bookmarks(title)`: Optimizes substring title searches.
   - `bookmarks(created_at)` & `folders(created_at)`: Optimizes deterministic cursor pagination and chronology.
2. **Cascade Deletes**:
   - `onDelete: Cascade` ensures deleting a folder cleans up its associated bookmarks without leaving orphaned records.
3. **Prisma Migrations**:
   - Migrations are tracked in `prisma/migrations/`.
   - Run `bun run migrate:dev` during development to generate new migrations.
   - Run `bun run gendb` to apply pending migrations in production or CI.

---

## 📄 Cursor-Based Pagination Approach

The `bookmarks` query implements standard cursor-based pagination:

### How It Works:
1. **Deterministic Ordering**: Queries are ordered by `[{ createdAt: 'desc' }, { id: 'desc' }]`.
2. **Opaque Cursors**: Record IDs are converted to base64-encoded opaque tokens (`cursor:<id>`).
3. **Efficient Slicing**: When `take: N` is requested:
   - The query fetches `N + 1` records starting after `cursor` (using Prisma's `cursor` + `skip: 1`).
   - If `records.length > N`, `pageInfo.hasNextPage` is set to `true`, and the extra record is trimmed.
   - `totalCount` is calculated matching the exact active filters (`folderId`, `search`).
4. **Relay-Compatible Output**:
   ```graphql
   type BookmarkConnection {
     edges: [BookmarkEdge!]!
     pageInfo: PageInfo!
     totalCount: Int!
   }
   ```

---

## 🧪 Testing Guide

The project includes unit tests for domain logic and integration tests against GraphQL Yoga and PostgreSQL.

```bash
# Run all unit and integration tests
bun test

# Run unit tests only
bun run test:unit

# Run integration tests only
bun run test:integration

# Run sanity check (typecheck + test suite)
bun run sanity
```

---

## 📖 GraphQL API Reference

### Queries

#### 1. Fetch All Folders
```graphql
query GetFolders {
  folders {
    id
    name
    createdAt
  }
}
```

#### 2. Fetch Single Folder with Nested Bookmarks
```graphql
query GetFolderWithBookmarks($id: ID!) {
  folder(id: $id) {
    id
    name
    createdAt
    bookmarks {
      id
      title
      url
      tags
      createdAt
    }
  }
}
```

#### 3. Paginated & Filtered Bookmarks
```graphql
query GetBookmarks($folderId: ID, $search: String, $take: Int, $cursor: String) {
  bookmarks(folderId: $folderId, search: $search, take: $take, cursor: $cursor) {
    totalCount
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
    edges {
      cursor
      node {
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
}
```

---

### Mutations

#### 1. Create Folder
```graphql
mutation CreateFolder($input: CreateFolderInput!) {
  createFolder(input: $input) {
    id
    name
    createdAt
  }
}
```

#### 2. Create Bookmark
```graphql
mutation CreateBookmark($input: CreateBookmarkInput!) {
  createBookmark(input: $input) {
    id
    title
    url
    tags
    folderId
  }
}
```

#### 3. Update Bookmark
```graphql
mutation UpdateBookmark($id: ID!, $input: UpdateBookmarkInput!) {
  updateBookmark(id: $id, input: $input) {
    id
    title
    url
    tags
    folderId
  }
}
```

#### 4. Move Bookmark Between Folders
```graphql
mutation MoveBookmark($id: ID!, $folderId: ID!) {
  moveBookmark(id: $id, folderId: $folderId) {
    id
    title
    folderId
    folder {
      id
      name
    }
  }
}
```

#### 5. Delete Bookmark
```graphql
mutation DeleteBookmark($id: ID!) {
  deleteBookmark(id: $id) {
    id
    title
  }
}
```

---

## 🛡️ Input Validation & Error Handling

All inputs are validated before execution, raising structured GraphQL errors:

- **Empty / Whitespace Titles & Folder Names**: Rejected with `BAD_USER_INPUT`.
- **Malformed URLs**: Validated using standard WHATWG URL parser (must use `http:` or `https:` protocol).
- **Missing Resources**: Accessing or moving to non-existent folders/bookmarks returns `NOT_FOUND`.

Example Error Response:
```json
{
  "errors": [
    {
      "message": "Folder with ID \"f-999\" was not found.",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["createBookmark"],
      "extensions": {
        "code": "NOT_FOUND",
        "resource": "Folder",
        "resourceId": "f-999",
        "timestamp": "2026-08-21T01:00:00.000Z"
      }
    }
  ],
  "data": null
}
```

---

## 🚀 How I'd Extend This (Production Roadmap)

If evolving this service into a high-scale production system, I would implement:

1. **Authentication & Multi-Tenancy**:
   - Integrate JWT-based authentication (OAuth2 / OIDC) extracting `userId` into the GraphQL context.
   - Enforce row-level tenant isolation so users only view and manage their own folders/bookmarks.
2. **Fine-Grained Authorization (RBAC & Sharing)**:
   - Add folder-level collaborator sharing with permissions (`VIEWER`, `EDITOR`, `ADMIN`).
3. **Caching & N+1 Prevention**:
   - Introduce **DataLoader** for batching and caching relational field resolutions (e.g. `Bookmark.folder` and `Folder.bookmarks`).
   - Add Redis caching for frequently queried folder trees with cache-invalidation tags.
4. **Enhanced Search**:
   - Utilize PostgreSQL Full-Text Search with `tsvector` and GIN indexing or integrate dedicated search engines like Meilisearch/Elasticsearch for fuzzy matching and typo tolerance.
5. **Observability & Telemetry**:
   - Instrument GraphQL Yoga with OpenTelemetry (OTel) for distributed tracing, Prometheus metrics (`query_duration_seconds`), and structured logging with correlation IDs.
6. **Rate Limiting & Protection**:
   - Add query complexity analysis (`graphql-query-complexity`) and depth limiting to defend against malicious deeply nested queries.
   - Implement IP/user-based token bucket rate limiting using Redis.
