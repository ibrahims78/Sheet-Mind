import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Plus, Trash2, Download, ExternalLink, FormInput, Workflow,
  CheckCircle2, Copy, RefreshCw,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface FormWorkflow {
  id: number; name: string; orgName: string; status: string;
  config: string; webhookPath: string | null;
  submissionsCount: number; lastDownloadedAt: string | null; createdAt: string;
}

const STEPS = ["Basic Info", "Webhook", "Review"];

export default function FormGeneratorPage() {
  const qc        = useQueryClient();
  const { toast } = useToast();

  const [open, setOpen]         = useState(false);
  const [step, setStep]         = useState(0);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [form, setForm]         = useState({
    name: "", orgName: "", webhookPath: "", config: "{}",
  });

  const { data: workflows = [], isLoading } = useQuery<FormWorkflow[]>({
    queryKey: ["form-workflows"],
    queryFn : () => api.get("/form-workflows"),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) =>
      api.post<FormWorkflow>("/form-workflows", {
        name       : data.name,
        orgName    : data.orgName || data.name,
        config     : data.config || "{}",
        webhookPath: data.webhookPath || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["form-workflows"] });
      setOpen(false);
      resetForm();
      toast({ title: "Workflow created", description: "Your form workflow has been saved." });
    },
    onError: (e: any) =>
      toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/form-workflows/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["form-workflows"] });
      toast({ title: "Workflow deleted" });
    },
    onError: (e: any) =>
      toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  function resetForm() {
    setForm({ name: "", orgName: "", webhookPath: "", config: "{}" });
    setStep(0);
  }

  function openNew() {
    resetForm();
    setOpen(true);
  }

  const canNext = step === 0
    ? form.name.trim().length > 0
    : true;

  async function handleDownloadWorkflow(wf: FormWorkflow) {
    setDownloading(wf.id);
    try {
      const workflowJson = await api.get(`/form-workflows/${wf.id}/generate-workflow`);

      const blob = new Blob([JSON.stringify(workflowJson, null, 2)], {
        type: "application/json",
      });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `${wf.name.replace(/\s+/g, "_")}_n8n_workflow.json`;
      a.click();
      URL.revokeObjectURL(url);

      await api.post(`/form-workflows/${wf.id}/download`);
      qc.invalidateQueries({ queryKey: ["form-workflows"] });
      toast({
        title      : "Workflow downloaded",
        description: "Import the JSON file into n8n to activate your form.",
      });
    } catch (e: any) {
      toast({ title: "Download failed", description: e.message, variant: "destructive" });
    } finally {
      setDownloading(null);
    }
  }

  function copySubmissionUrl(wf: FormWorkflow) {
    const base = window.location.origin.replace(/\/dashboard\/?$/, "");
    navigator.clipboard.writeText(`${base}/api/form-workflows/${wf.id}/submission`);
    toast({ title: "Submission URL copied!", description: "Use this URL in your n8n Notify SheetMind node." });
  }

  const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    active  : "default",
    inactive: "secondary",
    deleted : "destructive",
  };

  return (
    <div className="p-6 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <FormInput size={20} className="text-primary" />
            Form Generator
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create form workflows — each generates a ready-to-import n8n JSON with Notify SheetMind included.
          </p>
        </div>
        <Button size="sm" onClick={openNew}>
          <Plus size={14} className="mr-1" /> New Workflow
        </Button>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Workflows", value: workflows.length },
          { label: "Active",          value: workflows.filter(w => w.status === "active").length },
          { label: "Total Submissions", value: workflows.reduce((a, w) => a + w.submissionsCount, 0) },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <RefreshCw size={20} className="animate-spin mx-auto mb-2" />
              Loading workflows...
            </div>
          ) : workflows.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground text-sm">
              <Workflow size={48} className="mx-auto mb-3 opacity-20" />
              <p className="font-medium">No workflows yet</p>
              <p className="mt-1">Create your first form workflow to get started.</p>
              <Button size="sm" className="mt-4" onClick={openNew}>
                <Plus size={14} className="mr-1" /> Create Workflow
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    {["Name", "Org", "Submissions", "Status", "Last Download", "Actions"].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {workflows.map(w => (
                    <tr key={w.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{w.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{w.orgName}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono font-semibold text-primary">
                          {w.submissionsCount}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant[w.status] ?? "outline"}>{w.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {w.lastDownloadedAt
                          ? format(new Date(w.lastDownloadedAt), "MMM d, yyyy HH:mm")
                          : <span className="italic">Never</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon" variant="ghost"
                            onClick={() => copySubmissionUrl(w)}
                            title="Copy Notify SheetMind URL"
                          >
                            <Copy size={14} />
                          </Button>
                          <Button
                            size="icon" variant="ghost"
                            onClick={() => handleDownloadWorkflow(w)}
                            disabled={downloading === w.id}
                            title="Download n8n workflow JSON"
                          >
                            {downloading === w.id
                              ? <RefreshCw size={14} className="animate-spin" />
                              : <Download size={14} />}
                          </Button>
                          <Button
                            size="icon" variant="ghost"
                            onClick={() => {
                              const base = window.location.origin.replace(/\/dashboard\/?$/, "");
                              window.open(`${base}/api/form-workflows/${w.id}`, "_blank");
                            }}
                            title="Open API endpoint"
                          >
                            <ExternalLink size={14} />
                          </Button>
                          <Button
                            size="icon" variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteMutation.mutate(w.id)}
                            title="Delete workflow"
                          >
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

      {/* Create Workflow Dialog */}
      <Dialog open={open} onOpenChange={v => { if (!v) { setOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Workflow size={18} />
              New Form Workflow
            </DialogTitle>
          </DialogHeader>

          {/* Step indicator */}
          <div className="flex items-center gap-2 py-1">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors
                  ${i < step ? "bg-primary text-primary-foreground" :
                    i === step ? "bg-primary text-primary-foreground" :
                    "bg-muted text-muted-foreground"}`}>
                  {i < step ? <CheckCircle2 size={14} /> : i + 1}
                </div>
                <span className={`text-xs ${i === step ? "font-medium" : "text-muted-foreground"}`}>{s}</span>
                {i < STEPS.length - 1 && <div className="h-px flex-1 bg-border" />}
              </div>
            ))}
          </div>

          {/* Step content */}
          <div className="space-y-4 py-2 min-h-[140px]">
            {step === 0 && (
              <>
                <div className="space-y-1.5">
                  <Label>Workflow Name <span className="text-destructive">*</span></Label>
                  <Input
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Leave Request Form"
                    autoFocus
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Organization Name</Label>
                  <Input
                    value={form.orgName}
                    onChange={e => setForm(f => ({ ...f, orgName: e.target.value }))}
                    placeholder="Acme Corp (defaults to workflow name)"
                  />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="space-y-1.5">
                  <Label>Webhook Path (optional)</Label>
                  <Input
                    value={form.webhookPath}
                    onChange={e => setForm(f => ({ ...f, webhookPath: e.target.value }))}
                    placeholder={`form-${Date.now().toString().slice(-4)}`}
                  />
                  <p className="text-xs text-muted-foreground">
                    This will be the n8n webhook path. Leave blank to auto-generate.
                  </p>
                </div>
                <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
                  <p className="font-medium text-foreground">What gets generated:</p>
                  <p>✅ n8n workflow JSON with 8 nodes</p>
                  <p>✅ <strong>Notify SheetMind</strong> node (always included)</p>
                  <p>✅ Google Sheets save + Gmail notifications</p>
                  <p>✅ Atomic submission counter in Dashboard</p>
                </div>
              </>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div className="rounded-md border p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{form.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Org</span>
                    <span className="font-medium">{form.orgName || form.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Webhook</span>
                    <span className="font-mono text-xs">{form.webhookPath || "auto-generated"}</span>
                  </div>
                </div>
                <div className="rounded-md bg-primary/5 border border-primary/20 p-3 text-xs">
                  <p className="font-medium text-primary mb-1">Next steps after creation:</p>
                  <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                    <li>Click <strong>Download</strong> to get the n8n workflow JSON</li>
                    <li>Import the JSON into your n8n instance</li>
                    <li>Configure Google Sheets & Gmail credentials</li>
                    <li>Build your HTML form pointing to the webhook</li>
                    <li>Submissions will appear in this Dashboard automatically</li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(s => s - 1)}>
                Back
              </Button>
            )}
            <Button variant="outline" onClick={() => { setOpen(false); resetForm(); }}>
              Cancel
            </Button>
            {step < STEPS.length - 1 ? (
              <Button onClick={() => setStep(s => s + 1)} disabled={!canNext}>
                Next
              </Button>
            ) : (
              <Button
                onClick={() => createMutation.mutate(form)}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? "Creating..." : "Create Workflow"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
