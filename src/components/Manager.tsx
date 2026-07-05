import { useState, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Boxes,
  ChevronLeft,
  FolderOpen,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { deleteRecord, listCollections, listRecords, type BucketRecord } from "@/lib/api"
import {
  activeAlias,
  activeConnection,
  addKey,
  forgetCollection,
  keys as vaultKeys,
  recentCollections,
  rememberCollection,
  removeKey,
  switchKey,
  type Connection,
} from "@/lib/connection"
import { cn } from "@/lib/utils"
import { RecordsTable } from "./RecordsTable"
import { RecordEditor } from "./RecordEditor"

type View = "collections" | "keys"

type ManagerProps = {
  conn: Connection
  onConnChange: (c: Connection) => void
  onDisconnect: () => void
}

function maskKey(key: string): string {
  return key.length <= 8 ? key : `…${key.slice(-6)}`
}

// ── Shared chrome ──────────────────────────────────────────────────────────

function TopBar({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-6">
      <div className="flex items-center gap-3">{title}</div>
      <div className="flex items-center gap-2">{children}</div>
    </header>
  )
}

function NavItem({
  icon,
  label,
  active,
  onClick,
}: {
  icon: ReactNode
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active || undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-md border-l-2 px-4 py-2.5 text-sm transition-colors",
        active
          ? "border-primary bg-white/10 font-medium text-white"
          : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white",
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

// ── Sidebar ────────────────────────────────────────────────────────────────

function Sidebar({
  conn,
  view,
  setView,
  onCta,
  onDisconnect,
}: {
  conn: Connection
  view: View
  setView: (v: View) => void
  onCta: () => void
  onDisconnect: () => void
}) {
  const ctaLabel = view === "keys" ? "Nova key" : "Nova coleção"
  return (
    <aside className="flex w-[260px] shrink-0 flex-col bg-[#0f172a] py-6 text-slate-100">
      <div className="px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Boxes className="size-5" />
          </span>
          <h1 className="text-sm font-semibold tracking-tight text-white">Bucket Manager</h1>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-400" />
          <p className="truncate font-mono text-[11px] text-slate-400" title={conn.baseUrl}>
            {conn.baseUrl}
          </p>
        </div>
      </div>

      <nav className="mt-8 flex-1 space-y-1 px-3">
        <NavItem
          icon={<KeyRound className="size-5" />}
          label="Keys"
          active={view === "keys"}
          onClick={() => setView("keys")}
        />
        <NavItem
          icon={<FolderOpen className="size-5" />}
          label="Collections"
          active={view === "collections"}
          onClick={() => setView("collections")}
        />
      </nav>

      <div className="mt-auto space-y-4 px-6">
        <Button className="w-full" onClick={onCta}>
          <Plus className="size-4" /> {ctaLabel}
        </Button>
        <div className="border-t border-white/10 pt-4">
          <button
            onClick={onDisconnect}
            className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <Lock className="size-4" /> Bloquear
          </button>
        </div>
      </div>
    </aside>
  )
}

// ── Keys view ──────────────────────────────────────────────────────────────

function AddKeyForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [alias, setAlias] = useState("")
  const [key, setKey] = useState("")

  const add = useMutation({
    mutationFn: async () => {
      await listCollections({ baseUrl: activeConnection()!.baseUrl, auth: key.trim() }) // reject bad key upfront
      await addKey(alias.trim(), key.trim())
    },
    onSuccess: onDone,
  })

  return (
    <form
      className="space-y-3 rounded-xl border bg-card p-4 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault()
        add.mutate()
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="key-alias">Nome</Label>
          <Input id="key-alias" autoFocus value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="ex: produção" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="key-value">Key</Label>
          <Input id="key-value" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Key abc123…" />
        </div>
      </div>
      {add.isError && <p className="text-sm text-destructive">{(add.error as Error).message}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!alias.trim() || !key.trim() || add.isPending}>
          {add.isPending ? "Validando…" : "Adicionar"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

function KeyRow({
  alias,
  keyValue,
  active,
  onSelect,
  onRemove,
}: {
  alias: string
  keyValue: string
  active: boolean
  onSelect: () => void
  onRemove?: () => void
}) {
  return (
    <div className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent">
      <button onClick={onSelect} className="flex flex-1 items-center gap-3 text-left">
        <span className="flex size-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <KeyRound className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">{alias}</span>
            {active && (
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Ativa</Badge>
            )}
          </span>
          <span className="block truncate font-mono text-xs text-muted-foreground">{maskKey(keyValue)}</span>
        </span>
      </button>
      {onRemove && (
        <button
          onClick={onRemove}
          className="rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
          aria-label={`Remover key ${alias}`}
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

function KeysView({
  onConnChange,
  adding,
  setAdding,
}: {
  onConnChange: (c: Connection) => void
  adding: boolean
  setAdding: (v: boolean) => void
}) {
  const entries = vaultKeys()
  const active = activeAlias()
  const apply = () => onConnChange(activeConnection()!)

  const select = async (a: string) => {
    await switchKey(a)
    apply()
  }
  const remove = async (a: string) => {
    await removeKey(a)
    apply()
  }

  return (
    <>
      <TopBar title={<h2 className="text-lg font-semibold">Keys</h2>}>
        <Button size="sm" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Nova key
        </Button>
      </TopBar>
      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {adding && <AddKeyForm onDone={() => { setAdding(false); apply() }} onCancel={() => setAdding(false)} />}
          <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
            {entries.map((entry) => (
              <KeyRow
                key={entry.alias}
                alias={entry.alias}
                keyValue={entry.key}
                active={entry.alias === active}
                onSelect={() => select(entry.alias)}
                onRemove={entries.length > 1 ? () => remove(entry.alias) : undefined}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

// ── Collections view ───────────────────────────────────────────────────────

function CollectionsView({
  conn,
  recents,
  onOpen,
  onForget,
}: {
  conn: Connection
  recents: string[]
  onOpen: (name: string) => void
  onForget: (name: string) => void
}) {
  const [q, setQ] = useState("")

  const collectionsQuery = useQuery({
    queryKey: ["collections", conn.baseUrl, conn.auth],
    queryFn: () => listCollections(conn),
  })
  const known = [...new Set([...(collectionsQuery.data ?? []), ...recents])].sort()
  const filtered = q.trim() ? known.filter((n) => n.includes(q.trim())) : known

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    onOpen(q)
    setQ("")
  }

  return (
    <>
      <TopBar title={<h2 className="text-lg font-semibold">Collections</h2>} />
      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-4xl space-y-6">
          <form
            onSubmit={submit}
            className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar coleção ou digitar novo nome…"
                className="pl-9"
              />
            </div>
            <Button type="submit" disabled={!q.trim()}>
              <Plus className="size-4" /> Abrir
            </Button>
          </form>

          {collectionsQuery.isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
          {filtered.length === 0 && !collectionsQuery.isLoading && (
            <p className="text-sm text-muted-foreground">
              Nenhuma coleção. Digite um nome acima e clique em Abrir para criar.
            </p>
          )}
          {filtered.length > 0 && (
            <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
              {filtered.map((name) => (
                <div key={name} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent">
                  <button onClick={() => onOpen(name)} className="flex flex-1 items-center gap-3 text-left">
                    <span className="flex size-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <FolderOpen className="size-4" />
                    </span>
                    <span className="truncate font-mono text-sm">{name}</span>
                  </button>
                  {recents.includes(name) && (
                    <button
                      onClick={() => onForget(name)}
                      className="rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                      aria-label={`Remover ${name} dos recentes`}
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

// ── Records view (dashboard) ─────────────────────────────────────────────────

function RecordsView({
  conn,
  collection,
  onBack,
  onNew,
  onEdit,
}: {
  conn: Connection
  collection: string
  onBack: () => void
  onNew: () => void
  onEdit: (rec: BucketRecord) => void
}) {
  const [field, setField] = useState("")
  const [value, setValue] = useState("")
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: ["records", conn.baseUrl, conn.auth, collection, field, value],
    queryFn: () => listRecords(conn, collection, field ? { field, value } : undefined),
    enabled: collection !== "",
  })

  const del = useMutation({
    mutationFn: (rec: BucketRecord) => deleteRecord(conn, collection, rec.id as string),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["records", conn.baseUrl, conn.auth, collection] }),
  })

  const onDelete = (rec: BucketRecord) => {
    if (confirm(`Deletar ${collection}/${rec.id}?`)) del.mutate(rec)
  }

  return (
    <>
      <TopBar
        title={
          <>
            <Button variant="ghost" size="icon-sm" onClick={onBack} aria-label="Voltar">
              <ChevronLeft />
            </Button>
            <h2 className="text-lg font-semibold">
              Collection: <span className="font-mono">{collection}</span>
            </h2>
            {query.data && <Badge variant="secondary">{query.data.length}</Badge>}
          </>
        }
      >
        <Button variant="secondary" size="icon" onClick={() => query.refetch()} aria-label="Recarregar">
          <RefreshCw />
        </Button>
      </TopBar>

      <div className="flex flex-1 flex-col gap-6 overflow-auto p-6">
        <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-sm">
          <div className="space-y-1.5">
            <Label htmlFor="filter-field">Filtrar campo</Label>
            <Input id="filter-field" className="w-40" value={field} onChange={(e) => setField(e.target.value)} placeholder="campo" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="filter-value">Valor</Label>
            <Input id="filter-value" className="w-40" value={value} onChange={(e) => setValue(e.target.value)} placeholder="valor" />
          </div>
          <Button className="ml-auto" onClick={onNew}>
            <Plus className="size-4" /> Novo registro
          </Button>
        </div>

        <div className="flex-1 overflow-auto rounded-xl border bg-card shadow-sm">
          {query.isLoading && <p className="p-6 text-sm text-muted-foreground">Carregando…</p>}
          {query.isError && <p className="p-6 text-sm text-destructive">{(query.error as Error).message}</p>}
          {query.data && <RecordsTable records={query.data} onEdit={onEdit} onDelete={onDelete} />}
        </div>
      </div>
    </>
  )
}

// ── Manager ──────────────────────────────────────────────────────────────────

export function Manager({ conn, onConnChange, onDisconnect }: ManagerProps) {
  const [view, setView] = useState<View>("collections")
  const [collection, setCollection] = useState("")
  const [recents, setRecents] = useState<string[]>(recentCollections())
  const [keyAdding, setKeyAdding] = useState(false)
  const [editing, setEditing] = useState<{ record: BucketRecord | null } | null>(null)

  const openCollection = (name: string) => {
    const n = name.trim()
    if (!n) return
    setCollection(n)
    rememberCollection(n)
    setRecents(recentCollections())
    setView("collections")
  }

  const forget = (name: string) => {
    forgetCollection(name)
    setRecents(recentCollections())
  }

  const onCta = () => {
    if (view === "keys") setKeyAdding(true)
    else setCollection("") // volta pra lista onde o input de nova coleção fica
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar conn={conn} view={view} setView={setView} onCta={onCta} onDisconnect={onDisconnect} />

      <main className="flex flex-1 flex-col overflow-hidden bg-background">
        {view === "keys" ? (
          <KeysView onConnChange={onConnChange} adding={keyAdding} setAdding={setKeyAdding} />
        ) : collection === "" ? (
          <CollectionsView conn={conn} recents={recents} onOpen={openCollection} onForget={forget} />
        ) : (
          <RecordsView
            conn={conn}
            collection={collection}
            onBack={() => setCollection("")}
            onNew={() => setEditing({ record: null })}
            onEdit={(rec) => setEditing({ record: rec })}
          />
        )}
      </main>

      {editing && (
        <RecordEditor conn={conn} collection={collection} record={editing.record} onClose={() => setEditing(null)} />
      )}
    </div>
  )
}
