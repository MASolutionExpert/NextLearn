# NextLearn web

The frontend uses React Router 7 in framework mode with Vite. Server-side rendering is disabled. Run the following commands at the repository root with Node 24 and pnpm.

- `pnpm --filter web dev` starts the development server.
- `pnpm --filter web exec react-router routes` lists the route tree.
- `pnpm --filter web test routeAccessConfig.test checkRouteAccess.test` checks the route inventory against role permissions.
- `pnpm --filter web build` generates `apps/web/build/client` for Nginx.

Define shared routes in `routes.ts`. The app entry and permission tests consume this same tree. Keep developer tools out of production. The API remains responsible for authorization.

Use the Docker deployment instructions in the repository README. Serve hashed assets from `/assets/` and return a 404 for missing assets. Other frontend paths fall back to `index.html`.
