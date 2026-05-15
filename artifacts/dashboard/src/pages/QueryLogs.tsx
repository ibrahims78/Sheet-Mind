import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import { format } from "date-fns";

interface QueryLog {
  id: number; sessionId: number; question: string; answer: string | null;
  confidenceScore: number | null; latencyMs: number | null; cacheHit: boolean;
  tokensUsed: number | null; timestamp: string;
}

export default function QueryLogsPage() {
  const { data: logs = [], isLoading } = useQuery<QueryLog[]>({
    queryKey: ["query-logs"],
    queryFn: () => api.get("/query-logs").catch(() => []),
    refetchInterval: 20_000,
  });

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-bold">Query Logs</h1>
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <Search size={40} className="mx-auto mb-2 opacity-30" />
              <p>No query logs yet. Queries from WhatsApp/Telegram will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Time</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Question</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Confidence</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Latency</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Cache</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tokens</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map(l => (
                    <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{format(new Date(l.timestamp), "MMM d, HH:mm:ss")}</td>
                      <td className="px-4 py-3 max-w-xs truncate" title={l.question}>{l.question}</td>
                      <td className="px-4 py-3">
                        {l.confidenceScore != null ? (
                          <Badge variant={l.confidenceScore > 0.85 ? "default" : l.confidenceScore > 0.6 ? "secondary" : "destructive"}>
                            {(l.confidenceScore * 100).toFixed(0)}%
                          </Badge>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{l.latencyMs != null ? `${l.latencyMs}ms` : "—"}</td>
                      <td className="px-4 py-3">{l.cacheHit ? <Badge variant="default">HIT</Badge> : <Badge variant="outline">MISS</Badge>}</td>
                      <td className="px-4 py-3 text-muted-foreground">{l.tokensUsed ?? "—"}</td>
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
