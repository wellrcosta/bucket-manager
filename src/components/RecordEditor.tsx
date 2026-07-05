import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createRecord, deleteRecord, patchRecord, replaceRecord, type BucketRecord } from "@/lib/api"
import type { Connection } from "@/lib/connection"

type Props = {
  conn: Connection
  collection: string
  record: BucketRecord | null // null = create mode
  onClose: () => void
}

export function RecordEditor({ conn, collection, record, onClose }: Props) {
  const isEdit = record !== null
  const id = record?.id as string | undefined
  const [text, setText] = useState(() => JSON.stringify(record ?? {}, null, 2))
  const [jsonError, setJsonError] = useState<string | null>(null)
  const qc = useQueryClient()

  const parse = (): BucketRecord | null => {
    try {
      const v = JSON.parse(text)
      setJsonError(null)
      return v
    } catch (e) {
      setJsonError((e as Error).message)
      return null
    }
  }

  const invalidate = () => qc.invalidateQueries({ queryKey: ["records", conn.baseUrl, conn.auth, collection] })

  const mut = useMutation({
    mutationFn: async (action: "create" | "replace" | "patch" | "delete") => {
      if (action === "delete") return deleteRecord(conn, collection, id!)
      const body = parse()
      if (body === null) throw new Error("JSON inválido")
      if (action === "create") return createRecord(conn, collection, body)
      if (action === "replace") return replaceRecord(conn, collection, id!, body)
      return patchRecord(conn, collection, id!, body)
    },
    onSuccess: () => {
      invalidate()
      onClose()
    },
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar registro" : "Novo registro"}</DialogTitle>
        </DialogHeader>

        <p className="font-mono text-xs text-muted-foreground">
          {collection}
          {id ? ` / ${id}` : ""}
        </p>

        <div className="space-y-1.5">
          <Label>JSON</Label>
          <Textarea
           
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            rows={16}
            className="resize-y font-mono text-sm"
          />
          {jsonError && <p className="text-xs text-destructive">JSON inválido: {jsonError}</p>}
          {mut.isError && <p className="text-xs text-destructive">{(mut.error as Error).message}</p>}
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          {isEdit ? (
            <>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={mut.isPending}
                onClick={() => {
                  if (confirm(`Deletar ${collection}/${id}?`)) mut.mutate("delete")
                }}
              >
                Deletar
              </Button>
              <Button type="button" variant="secondary" size="sm" disabled={mut.isPending} onClick={() => mut.mutate("patch")}>
                Merge (PATCH)
              </Button>
              <Button type="button" size="sm" disabled={mut.isPending} onClick={() => mut.mutate("replace")}>
                Salvar (PUT)
              </Button>
            </>
          ) : (
            <Button type="button" size="sm" disabled={mut.isPending} onClick={() => mut.mutate("create")}>
              Criar (POST)
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
