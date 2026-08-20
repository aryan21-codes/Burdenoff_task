import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: './src/schema.graphql',
  generates: {
    './src/generated/graphql.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        useIndexSignature: true,
        contextType: '../context#GraphQLContext',
        defaultMapper: 'any',
        mappers: {
          Folder: '@prisma/client#Folder as PrismaFolder',
          Bookmark: '@prisma/client#Bookmark as PrismaBookmark',
        },
        scalars: {
          DateTime: 'string',
        },
      },
    },
  },
};

export default config;
