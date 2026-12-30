# AI Agent Builder — Frontend

Next.js dashboard. It needs the API from the sibling `backend-agents` project.

```bash
npm install
cp .env.example .env
npm run dev      # http://localhost:3000
```
Production: `npm run build && npm start`. Check types with `npm run typecheck`.

`packages/shared-types` and `packages/shared-validators` are copies. Edit them in `backend-agents`,
then run `npm run sync:shared` there.
