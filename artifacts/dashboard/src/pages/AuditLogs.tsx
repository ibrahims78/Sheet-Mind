import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen } from "lucide-react";
import { format } from "date-fns";

interface AuditLog { id: number; adminId: number; action: string; entity: string; entityId: string | null; details: string | null; createdAt: string; }

export default function AuditLogsPage() {
  const { data: logs = [], isLoading } = useQuery<AuditLog[]>({
    queryKey: ["audit-logs"],
    queryFn: () => api.get("/audit-logs").catch(() => []),
    refetchInterval: 15_000,
  });

  const actionColor = (action: string) => {
    if (action.includes("DELETE")) return "destructive";
    if (action.includes("CREATE") || action.includes("POST")) return "default";
    return "secondary";
  };

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-bold">Audit Logs</h1>
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <BookOpen size={40} className="mx-auto mb-2 opacity-30" />
              <p>No audit log entries yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Timestamp</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Action</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Entity</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Entity ID</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map(l => (
                    <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{format(new Date(l.createdAt), "MMM d, HH:mm:ss")}</td>
                      <td className="px-4 py-3"><Badge variant={actionColor(l.action) as any}>{l.action}</Badge></td>
                      <td className="px-4 py-3 font-mono text-xs">{l.entity}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{l.entityId ?? "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs truncate">{l.details ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
