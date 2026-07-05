import type { Connection } from "./connection"

export type BucketRecord = { [key: string]: unknown; id?: string }

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function headers(conn: Connection): HeadersInit {
  return {
    Authorization: conn.auth,
    "Content-Type": "application/json",
  }
}

async function request<T>(conn: Connection, method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${conn.baseUrl.replace(/\/$/, "")}${path}`, {
    method,
    headers: headers(conn),
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status === 204) return undefined as T
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? res.statusText)
  }
  return data as T
}

export function listCollections(conn: Connection) {
  return request<string[]>(conn, "GET", "/collections")
}

export function listRecords(conn: Connection, collection: string, filter?: { field: string; value: string }) {
  const qs = filter?.field ? `?${encodeURIComponent(filter.field)}=${encodeURIComponent(filter.value)}` : ""
  return request<BucketRecord[]>(conn, "GET", `/collections/${encodeURIComponent(collection)}${qs}`)
}

export function getRecord(conn: Connection, collection: string, id: string) {
  return request<BucketRecord>(conn, "GET", `/collections/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`)
}

export function createRecord(conn: Connection, collection: string, rec: BucketRecord) {
  return request<BucketRecord>(conn, "POST", `/collections/${encodeURIComponent(collection)}`, rec)
}

export function replaceRecord(conn: Connection, collection: string, id: string, rec: BucketRecord) {
  return request<BucketRecord>(conn, "PUT", `/collections/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, rec)
}

export function patchRecord(conn: Connection, collection: string, id: string, patch: BucketRecord) {
  return request<BucketRecord>(conn, "PATCH", `/collections/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, patch)
}

export function deleteRecord(conn: Connection, collection: string, id: string) {
  return request<void>(conn, "DELETE", `/collections/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`)
}

export function health(conn: Connection) {
  return request<{ status: string }>(conn, "GET", "/healthz")
}
