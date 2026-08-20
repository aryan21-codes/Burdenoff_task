import { createYoga, createSchema } from 'graphql-yoga';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolvers } from './resolvers/index.js';
import { createContext, type GraphQLContext } from './context.js';
import { AppError } from './errors/index.js';

// Resolve schema.graphql relative to current directory / module
const schemaPath = join(process.cwd(), 'src', 'schema.graphql');
const typeDefs = readFileSync(schemaPath, 'utf8');

export const schema = createSchema<GraphQLContext>({
  typeDefs,
  resolvers,
});

export function createYogaServer(customContext?: Partial<GraphQLContext>) {
  return createYoga<GraphQLContext>({
    schema,
    context: (initialContext) =>
      createContext({
        ...customContext,
        request: initialContext.request,
      }),
    graphqlEndpoint: '/graphql',
    landingPage: true,
    maskedErrors: process.env.NODE_ENV === 'production'
      ? {
          maskError(error: unknown, message: string) {
            if (error instanceof AppError) {
              return error;
            }
            return new Error(message);
          },
        }
      : false,
  });
}
