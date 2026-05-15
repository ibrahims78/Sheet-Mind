import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Download, ExternalLink, FormInput } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface FormWorkflow {
  id: number; name: string; orgName: string; status: string;
  submissionsCount: number; lastDownloadedAt: string | null; createdAt: string;
}

export default function FormGeneratorPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", orgName: "", config: "{}" });

  const { data: workflows = [], isLoading } = useQuery<FormWorkflow[]>({
    queryKey: ["form-workflows"],
    queryFn: () => api.get("/form-workflows"),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => api.post<FormWorkflow>("/form-workflows", data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["form-workflows"] }); setOpen(false); toast({ title: "Form workflow created" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/form-workflows/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["form-workflows"] }); toast({ title: "Workflow deleted" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const downloadMutation = useMutation({
    mutationFn: (id: number) => api.post(`/form-workflows/${id}/download`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["form-workflows"] }); toast({ title: "Download recorded" }); },
  });

  const copyLink = (id: number) => {
    navigator.clipboard.writeText(`${window.location.origin}/api/form-workflows/${id}/submission`);
    toast({ title: "Submission URL copied!" });
  };

  const statusColor: Record<string, string> = { active: "default", inactive: "secondary", deleted: "destructive" };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Form Generator</h1>
        <Button size="sm" onClick={() => { setForm({ name: "", orgName: "", config: "{}" }); setOpen(true); }}>
          <Plus size={14} className="mr-1" /> New Workflow
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : workflows.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <FormInput size={40} className="mx-auto mb-2 opacity-30" />
              <p>No form workflows yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Org</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Submissions</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Last Download</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {workflows.map(w => (
                    <tr key={w.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{w.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{w.orgName}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono font-semibold">{w.submissionsCount}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={(statusColor[w.status] ?? "outline") as any}>{w.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {w.lastDownloadedAt ? format(new Date(w.lastDownloadedAt), "MMM d, yyyy HH:mm") : "Never"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="ghost" onClick={() => copyLink(w.id)} title="Copy submission URL"><ExternalLink size={14} /></Button>
                          <Button size="icon" variant="ghost" onClick={() => downloadMutation.mutate(w.id)} title="Record download"><Download size={14} /></Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(w.id)} className="text-destructive hover:text-destructive" title="Delete"><Trash2 size={14} /></Button>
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
          <DialogHeader><DialogTitle>New Form Workflow</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Workflow Name</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Onboarding Form" />
            </div>
            <div className="space-y-1.5">
              <Label>Organization Name</Label>
              <Input value={form.orgName} onChange={e => setForm(f => ({ ...f, orgName: e.target.value }))} placeholder="Acme Corp" />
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
