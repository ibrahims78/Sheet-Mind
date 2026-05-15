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
import { Plus, RefreshCw, Trash2, Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AiUser {
  id: number; fullName: string; phone: string; language: string;
  status: string; onKey: string; offKey: string; createdAt: string;
}

export default function AiUsersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AiUser | null>(null);
  const [form, setForm] = useState({ fullName: "", phone: "", language: "ar" });

  const { data: users = [], isLoading } = useQuery<AiUser[]>({
    queryKey: ["ai-users"],
    queryFn: () => api.get("/ai-users"),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => api.post<AiUser>("/ai-users", data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ai-users"] }); setOpen(false); toast({ title: "User created" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const patchMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<typeof form> }) => api.patch(`/ai-users/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ai-users"] }); setOpen(false); toast({ title: "User updated" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/ai-users/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ai-users"] }); toast({ title: "User deleted" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const regenMutation = useMutation({
    mutationFn: (id: number) => api.post(`/ai-users/${id}/regenerate-keys`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ai-users"] }); toast({ title: "Keys regenerated" }); },
  });

  const openCreate = () => { setEditing(null); setForm({ fullName: "", phone: "", language: "ar" }); setOpen(true); };
  const openEdit = (u: AiUser) => { setEditing(u); setForm({ fullName: u.fullName, phone: u.phone, language: u.language }); setOpen(true); };

  const handleSubmit = () => {
    if (editing) patchMutation.mutate({ id: editing.id, data: form });
    else createMutation.mutate(form);
  };

  const statusColor: Record<string, string> = { active: "default", suspended: "secondary", deleted: "destructive" };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">AI Users</h1>
        <Button size="sm" onClick={openCreate}><Plus size={14} className="mr-1" /> Add User</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">No users yet. Add the first one!</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Phone</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Lang</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">ON Key</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{u.fullName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{u.phone}</td>
                      <td className="px-4 py-3 uppercase text-xs">{u.language}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{u.onKey}</td>
                      <td className="px-4 py-3">
                        <Badge variant={(statusColor[u.status] ?? "outline") as any}>{u.status}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(u)} title="Edit"><Edit size={14} /></Button>
                          <Button size="icon" variant="ghost" onClick={() => regenMutation.mutate(u.id)} title="Regenerate keys"><RefreshCw size={14} /></Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(u.id)} title="Delete" className="text-destructive hover:text-destructive"><Trash2 size={14} /></Button>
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit AI User" : "Add AI User"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone (E.164)</Label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+966512345678" />
            </div>
            <div className="space-y-1.5">
              <Label>Language</Label>
              <Select value={form.language} onValueChange={v => setForm(f => ({ ...f, language: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ar">Arabic</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || patchMutation.isPending}>
              {editing ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
