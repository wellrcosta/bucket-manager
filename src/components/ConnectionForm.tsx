import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Lock, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { listCollections } from "@/lib/api"
import { activeConnection, createVault, type Connection } from "@/lib/connection"

export function ConnectionForm({ onConnected }: { onConnected: (c: Connection) => void }) {
  const [baseUrl, setBaseUrl] = useState("http://localhost:8080")
  const [alias, setAlias] = useState("")
  const [key, setKey] = useState("")
  const [passphrase, setPassphrase] = useState("")
  const urlReady = baseUrl.trim() !== ""

  const connect = useMutation({
    mutationFn: async () => {
      const conn: Connection = { baseUrl: baseUrl.trim(), auth: key.trim() }
      await listCollections(conn) // authenticated call: fails fast on bad URL/key
      await createVault(passphrase, conn.baseUrl, alias.trim(), conn.auth)
    },
    onSuccess: () => onConnected(activeConnection()!),
  })

  const canSubmit = urlReady && alias.trim() && key.trim() && passphrase && !connect.isPending

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form
        className="w-full max-w-md"
        onSubmit={(e) => {
          e.preventDefault()
          connect.mutate()
        }}
      >
        <Card>
          <CardHeader className="justify-items-center text-center">
            <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Lock className="size-6" />
            </span>
            <CardTitle className="text-lg">Bucket Manager</CardTitle>
            <CardDescription>Connect to a bucket-gateway and create your key vault.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="url">Gateway URL</Label>
              <Input id="url" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="http://localhost:8080" />
            </div>
            {urlReady && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="alias">Key name</Label>
                  <Input id="alias" autoFocus value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="e.g. production" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="auth">Authorization (Blip Key)</Label>
                  <Input id="auth" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Key abc123..." />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pass">Vault passphrase</Label>
                  <Input id="pass" type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="used to encrypt your keys" />
                </div>
              </>
            )}
            {connect.isError && (
              <p className="text-sm text-destructive">Failed to connect: {(connect.error as Error).message}</p>
            )}
          </CardContent>
          <CardFooter className="flex-col gap-4">
            <Button type="submit" className="w-full" disabled={!canSubmit}>
              {connect.isPending ? "Connecting..." : "Connect"}
            </Button>
            <div className="flex items-center justify-center gap-1.5 border-t pt-4 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              <span className="font-medium uppercase tracking-wider">Secure Encrypted Connection</span>
            </div>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
