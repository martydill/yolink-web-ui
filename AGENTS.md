# Repository Guidelines

## Project Structure & Module Organization
- `backend/` holds the Go API server, MQTT client, WebSocket handlers, and YoLink API integration.
- `frontend/` is a Svelte + Vite app with Tailwind CSS; core UI lives in `frontend/src/`.
- `docker-compose.yml` and `DOCKER.md` describe containerized workflows and ports.

## Build, Test, and Development Commands
Frontend (run from `frontend/`):
- `npm install`: install dependencies.
- `npm run dev`: start the Vite dev server on `http://localhost:5173`.
- `npm run build`: produce the production build.
- `npm run preview`: serve the production build locally.
- `npm run check`: run `svelte-check`.

Backend (run from `backend/`):
- `go run .`: start the API server on `http://localhost:8080`.
- `go test ./...`: run Go tests (no tests currently present).

Docker (run from repo root):
- `docker compose up --build`: build and run frontend + backend.
- `docker compose down`: stop containers.

## Coding Style & Naming Conventions
- Go code follows `gofmt` (tabs, standard formatting); keep packages focused under `backend/`.
- Svelte/JS uses 2-space indentation; components are PascalCase (e.g., `DeviceDetails.svelte`).
- Tailwind utility classes live primarily in Svelte markup; keep CSS in `frontend/src/app.css` minimal and intentional.

## Testing Guidelines
- No automated tests are configured today. Add Go tests as `*_test.go` alongside the package under `backend/`.
- If adding frontend tests, document the framework and add a run script in `frontend/package.json`.

## Commit & Pull Request Guidelines
- Recent history uses short, sentence-style messages (imperative verbs like "Update", "Remove").
- Pull requests should include a clear summary, testing steps, and UI screenshots for frontend changes.

## Configuration & Secrets
- Runtime credentials are expected in `backend/.env` (see `DOCKER.md` for variables).
- Do not commit real tokens or secrets; keep local overrides out of Git.
