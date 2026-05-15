import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, FileSpreadsheet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface FileRow { id: number; googleFileId: string; fileName: string; status: string; chunkCount: number; createdAt: string; }

export default function FilesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ googleFileId: "", fileName: "" });

  const { data: files = [], isLoading } = useQuery<FileRow[]>({
    queryKey: ["files"],
    queryFn: () => api.get("/files"),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => api.post<FileRow>("/files", data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["files"] }); setOpen(false); toast({ title: "File registered" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/files/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["files"] }); toast({ title: "File removed" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const statusColor: Record<string, string> = { active: "default", processing: "secondary", deleted: "destructive", error: "destructive" };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Excel Files</h1>
        <Button size="sm" onClick={() => { setForm({ googleFileId: "", fileName: "" }); setOpen(true); }}>
          <Plus size={14} className="mr-1" /> Register File
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : files.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <FileSpreadsheet size={40} className="mx-auto mb-2 opacity-30" />
              <p>No files registered yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">File Name</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Google Drive ID</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Chunks</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Registered</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {files.map(f => (
                    <tr key={f.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium flex items-center gap-2">
                        <FileSpreadsheet size={14} className="text-green-600 shrink-0" />{f.fileName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground max-w-[160px] truncate">{f.googleFileId}</td>
                      <td className="px-4 py-3 text-muted-foreground">{f.chunkCount ?? 0}</td>
                      <td className="px-4 py-3"><Badge variant={(statusColor[f.status] ?? "outline") as any}>{f.status}</Badge></td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{format(new Date(f.createdAt), "MMM d, yyyy")}</td>
                      <td className="px-4 py-3">
                        <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(f.id)} className="text-destructive hover:text-destructive"><Trash2 size={14} /></Button>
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
          <DialogHeader><DialogTitle>Register Excel File</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>File Name</Label>
              <Input value={form.fileName} onChange={e => setForm(f => ({ ...f, fileName: e.target.value }))} placeholder="sales_data.xlsx" />
            </div>
            <div className="space-y-1.5">
              <Label>Google Drive File ID</Label>
              <Input value={form.googleFileId} onChange={e => setForm(f => ({ ...f, googleFileId: e.target.value }))} placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>Register</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
