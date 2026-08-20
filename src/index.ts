import { createYogaServer } from './server.js';
import { createServer } from 'node:http';

const port = Number(process.env.PORT || 4000);
const yoga = createYogaServer();

// Check if running in Bun runtime
if (typeof Bun !== 'undefined' && typeof Bun.serve === 'function') {
  const server = Bun.serve({
    port,
    fetch: yoga.fetch,
  });

  console.log(`🚀 Bookmark Manager GraphQL API is running at http://localhost:${server.port}/graphql`);
} else {
  // Node.js fallback server
  const server = createServer(yoga);
  server.listen(port, () => {
    console.log(`🚀 Bookmark Manager GraphQL API is running at http://localhost:${port}/graphql`);
  });
}
