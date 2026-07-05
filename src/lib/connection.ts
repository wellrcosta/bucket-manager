// Keys to a bucket-gateway are sensitive. They live in an AES-GCM encrypted
// vault in localStorage, unlocked at launch with a passphrase (PBKDF2-derived
// key). The passphrase is never stored — only kept in memory while unlocked.
export type Connection = {
  baseUrl: string
  auth: string // active Blip Key; each key already encodes its own organization
}

export type KeyEntry = {
  alias: string // human label, unique per vault
  key: string
}

type Vault = {
  baseUrl: string
  keys: KeyEntry[]
  active: string // alias of the active key
}

const VAULT_KEY = "bm.vault"
const COLS_KEY = "bm.collections"
const PBKDF2_ITERS = 200_000

const encoder = new TextEncoder()
const decoder = new TextDecoder()

// Vault is a handful of keys, so spread-based base64 is safe here.
function toB64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}
function fromB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return arr
}

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"])
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  )
}

// In-memory only: cleared on lock() and never persisted.
let unlocked: { passphrase: string; vault: Vault } | null = null

export function hasVault(): boolean {
  return localStorage.getItem(VAULT_KEY) !== null
}

async function persist(passphrase: string, vault: Vault) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(passphrase, salt)
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(vault)))
  localStorage.setItem(
    VAULT_KEY,
    JSON.stringify({ v: 1, salt: toB64(salt.buffer), iv: toB64(iv.buffer), data: toB64(data) }),
  )
  unlocked = { passphrase, vault }
}

// Wrong passphrase throws (AES-GCM auth tag fails to verify).
export async function unlock(passphrase: string) {
  const raw = localStorage.getItem(VAULT_KEY)
  if (!raw) throw new Error("Nenhum cofre salvo")
  const { salt, iv, data } = JSON.parse(raw)
  const key = await deriveKey(passphrase, fromB64(salt))
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(iv) }, key, fromB64(data))
  unlocked = { passphrase, vault: JSON.parse(decoder.decode(plain)) }
}

export function lock() {
  unlocked = null
}

export function clearVault() {
  localStorage.removeItem(VAULT_KEY)
  unlocked = null
}

export function activeConnection(): Connection | null {
  const v = unlocked?.vault
  if (!v) return null
  const entry = v.keys.find((k) => k.alias === v.active)
  return entry ? { baseUrl: v.baseUrl, auth: entry.key } : null
}

export function keys(): KeyEntry[] {
  return unlocked?.vault.keys ?? []
}

export function activeAlias(): string {
  return unlocked?.vault.active ?? ""
}

// First run: create the encrypted vault with the gateway and first aliased key.
export async function createVault(passphrase: string, baseUrl: string, alias: string, key: string) {
  await persist(passphrase, { baseUrl, keys: [{ alias, key }], active: alias })
}

async function mutate(fn: (v: Vault) => void) {
  if (!unlocked) return
  fn(unlocked.vault)
  await persist(unlocked.passphrase, unlocked.vault)
}

export async function addKey(alias: string, key: string) {
  await mutate((v) => {
    const existing = v.keys.find((k) => k.alias === alias)
    if (existing) existing.key = key
    else v.keys.push({ alias, key })
    v.active = alias
  })
}

export async function switchKey(alias: string) {
  await mutate((v) => {
    if (v.keys.some((k) => k.alias === alias)) v.active = alias
  })
}

export async function removeKey(alias: string) {
  await mutate((v) => {
    v.keys = v.keys.filter((k) => k.alias !== alias)
    if (v.active === alias) v.active = v.keys[0]?.alias ?? ""
  })
}

// Recent collection names, most recent first. Not sensitive → sessionStorage.
export function recentCollections(): string[] {
  const raw = sessionStorage.getItem(COLS_KEY)
  return raw ? (JSON.parse(raw) as string[]) : []
}

export function rememberCollection(name: string) {
  const next = [name, ...recentCollections().filter((c) => c !== name)].slice(0, 20)
  sessionStorage.setItem(COLS_KEY, JSON.stringify(next))
}

export function forgetCollection(name: string) {
  const next = recentCollections().filter((c) => c !== name)
  sessionStorage.setItem(COLS_KEY, JSON.stringify(next))
}
