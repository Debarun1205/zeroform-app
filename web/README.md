# ZeroForm AI — Phase 2 Web App (`web/`)

React 18 + Vite + TypeScript (`strict`) strangler-migration shell for Track C Phase 2 (`docs/UI_REHAUL_SPEC.md`).

- Shares the exact CSS design tokens (`public/tokens.css`) and `/api/*` contracts with the live Node server.
- Kept isolated from the root `package.json` so Render's production build (`npm install --omit=optional --omit=dev`) stays fast and zero-risk.

## Local development
```bash
cd web
npm install
npm run dev      # http://localhost:5173 (proxies /api to http://localhost:8000)
npm run build    # tsc --noEmit && vite build -> web/dist
```
