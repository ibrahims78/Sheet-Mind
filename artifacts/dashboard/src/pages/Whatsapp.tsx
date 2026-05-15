import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, RefreshCw, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface WaSession { id: number; sessionId: string; phone: string | null; status: string; qrCode: string | null; createdAt: string; }
interface WaMessage { id: number; sessionId: number; direction: string; content: string; createdAt: string; }

export default function WhatsappPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ sessionId: "", phone: "" });

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery<WaSession[]>({
    queryKey: ["whatsapp-sessions"],
    queryFn: () => api.get("/whatsapp/sessions"),
    refetchInterval: 10_000,
  });

  const { data: messages = [] } = useQuery<WaMessage[]>({
    queryKey: ["whatsapp-messages"],
    queryFn: () => api.get("/whatsapp/messages"),
    refetchInterval: 10_000,
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => api.post("/whatsapp/sessions", data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["whatsapp-sessions"] }); setOpen(false); toast({ title: "Session created" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/whatsapp/sessions/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["whatsapp-sessions"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/whatsapp/sessions/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["whatsapp-sessions"] }); toast({ title: "Session deleted" }); },
  });

  const statusColor: Record<string, string> = { connected: "default", disconnected: "secondary", pending: "outline", error: "destructive" };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">WhatsApp Sessions</h1>
        <Button size="sm" onClick={() => { setForm({ sessionId: "", phone: "" }); setOpen(true); }}>
          <Plus size={14} className="mr-1" /> New Session
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {sessionsLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : sessions.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <MessageSquare size={40} className="mx-auto mb-2 opacity-30" />
              <p>No WhatsApp sessions yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Session ID</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Phone</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Created</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sessions.map(s => (
                    <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs">{s.sessionId}</td>
                      <td className="px-4 py-3 text-muted-foreground">{s.phone ?? "—"}</td>
                      <td className="px-4 py-3"><Badge variant={(statusColor[s.status] ?? "outline") as any}>{s.status}</Badge></td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{format(new Date(s.createdAt), "MMM d, HH:mm")}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="ghost" title="Reconnect"
                            onClick={() => statusMutation.mutate({ id: s.sessionId, status: "connected" })}>
                            <RefreshCw size={14} />
                          </Button>
                          <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive"
                            onClick={() => deleteMutation.mutate(s.sessionId)} title="Delete">
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {messages.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Recent Messages</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Time</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Direction</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Content</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {messages.slice(0, 20).map(m => (
                    <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{format(new Date(m.createdAt), "HH:mm:ss")}</td>
                      <td className="px-4 py-3">
                        <Badge variant={m.direction === "inbound" ? "default" : "secondary"}>{m.direction}</Badge>
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-xs">{m.content}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New WhatsApp Session</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Session ID</Label>
              <Input value={form.sessionId} onChange={e => setForm(f => ({ ...f, sessionId: e.target.value }))} placeholder="session_001" />
            </div>
            <div className="space-y-1.5">
              <Label>Phone (optional)</Label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+966512345678" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
