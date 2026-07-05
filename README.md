# Bucket Manager

Frontend para o [bucket-gateway](../Bucket-Model): um "manager de database" para as
coleções expostas pelo gateway. Conecta informando a URL do gateway, a Blip Key
(`Authorization`) e o `X-Organization-Id`, e permite listar, filtrar, criar,
editar e apagar registros.

## Stack

React + Vite + TypeScript, TanStack Query (dados/cache) e TanStack Table
(grade), Tailwind v4 com componentes estilo shadcn/8-bit, e Tauri para empacotar
como app desktop.

## Como funciona

- A **Blip Key é sensível** e fica só em `sessionStorage` (some ao fechar a aba),
  nunca em `localStorage`.
- O gateway **não tem endpoint para listar coleções**, então você digita o nome
  da coleção; as usadas na sessão ficam em "Recentes". (Se um `GET /collections`
  for adicionado ao gateway, dá para trocar por uma árvore de coleções.)
- Filtro usa o query param do gateway: igualdade exata em um campo top-level.
- Editor mostra o JSON cru: **PUT** troca o registro inteiro, **PATCH** faz merge.

## Rodar (web)

```bash
pnpm install
pnpm dev      # http://localhost:5173
```

O gateway precisa estar no ar com CORS liberado (já adicionado). Suba Redis +
gateway conforme o README do Bucket-Model.

## Rodar (desktop, Tauri)

Precisa de **Rust** instalado (https://rustup.rs) e as libs de sistema do Tauri
(webkit2gtk etc. no Linux).

```bash
pnpm desktop         # dev
pnpm desktop:build   # empacota (Windows/Linux/macOS na plataforma atual)
```
