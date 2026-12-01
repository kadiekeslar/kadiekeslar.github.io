# CodeLens frontend scaffold

Only the TypeScript trace contract, API client, and future component directories exist in this stage. There is no interface, React entry point, renderer, development server, or production build yet. React and SVG implementation will follow the working engine.

Run `npm ci` and `npm run typecheck` here to check the API boundary. The backend runs separately on localhost port 5001. When a development server is added, proxy `/api` to Flask; do not enable unrestricted CORS.
