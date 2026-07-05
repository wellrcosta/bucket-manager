# Bucket Manager

Frontend for the [bucket-gateway](https://github.com/wellrcosta/bucket-manager):
a "database manager" for the collections exposed by the gateway. You connect by
providing the gateway URL, the Blip Key (`Authorization`) and the
`X-Organization-Id`, and it lets you list, filter, create, edit and delete
records.

## Stack

React + Vite + TypeScript, TanStack Query (data/cache) and TanStack Table
(grid), Tailwind v4 with shadcn/8-bit style components, and Tauri to package it
as a desktop app.

## How it works

- The **Blip Key is sensitive** and lives only in `sessionStorage` (gone when
  the tab closes), never in `localStorage`.
- The gateway **has no endpoint to list collections**, so you type the
  collection name; the ones used during the session stay under "Recent". (If a
  `GET /collections` is added to the gateway, this can be swapped for a
  collection tree.)
- Filtering uses the gateway query param: exact match on a top-level field.
- The editor shows the raw JSON: **PUT** replaces the whole record, **PATCH**
  merges.

## Run (web)

```bash
pnpm install
pnpm dev      # http://localhost:5173
```

The gateway must be up with CORS enabled (already added). Bring up Redis +
gateway as described in the gateway README.

## Run (desktop, Tauri)

Requires **Rust** installed (https://rustup.rs) and the Tauri system libraries
(webkit2gtk etc. on Linux).

```bash
pnpm desktop         # dev
pnpm desktop:build   # package (Windows/Linux/macOS on the current platform)
```
