import { useReducer, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Lock } from "lucide-react"
import { ConnectionForm } from "@/components/ConnectionForm"
import { Manager } from "@/components/Manager"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { activeConnection, clearVault, hasVault, lock, unlock, type Connection } from "@/lib/connection"

function UnlockScreen({ onUnlocked, onForget }: { onUnlocked: (c: Connection) => void; onForget: () => void }) {
  const [passphrase, setPassphrase] = useState("")

  const open = useMutation({
    mutationFn: () => unlock(passphrase),
    onSuccess: () => onUnlocked(activeConnection()!),
  })

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form
        className="w-full max-w-sm"
        onSubmit={(e) => {
          e.preventDefault()
          open.mutate()
        }}
      >
        <Card>
          <CardHeader className="justify-items-center text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-secondary text-primary ring-4 ring-muted">
              <Lock className="size-6" />
            </span>
            <CardTitle className="text-lg">Desbloquear cofre</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="pass">Senha do cofre</Label>
              <Input id="pass" type="password" autoFocus value={passphrase} onChange={(e) => setPassphrase(e.target.value)} />
            </div>
            {open.isError && <p className="text-sm text-destructive">Senha incorreta.</p>}
            <button
              type="button"
              onClick={onForget}
              className="text-xs text-muted-foreground underline hover:text-destructive"
            >
              Esquecer cofre e recomeçar
            </button>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={!passphrase || open.isPending}>
              {open.isPending ? "Abrindo..." : "Desbloquear"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}

export default function App() {
  const [conn, setConn] = useState<Connection | null>(null)
  const [, refresh] = useReducer((x) => x + 1, 0)

  if (!conn) {
    return hasVault() ? (
      <UnlockScreen
        onUnlocked={setConn}
        onForget={() => {
          clearVault()
          refresh() // re-render → hasVault() agora false → mostra ConnectionForm
        }}
      />
    ) : (
      <ConnectionForm onConnected={setConn} />
    )
  }
  return (
    <Manager
      conn={conn}
      onConnChange={setConn}
      onDisconnect={() => {
        lock()
        setConn(null)
      }}
    />
  )
}
