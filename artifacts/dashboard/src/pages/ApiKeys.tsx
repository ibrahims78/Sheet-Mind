import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KeyRound } from "lucide-react";
import { format } from "date-fns";

interface ApiKey { id: number; name: string; prefix: string; status: string; lastUsedAt: string | null; createdAt: string; }

export default function ApiKeysPage() {
  const { data: keys = [], isLoading } = useQuery<ApiKey[]>({
    queryKey: ["api-keys"],
    queryFn: () => api.get("/api-keys").catch(() => []),
  });

  const statusColor: Record<string, string> = { active: "default", revoked: "destructive" };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">API Keys</h1>
      </div>
      <p className="text-sm text-muted-foreground">API keys are auto-generated per admin user. Manage them from the admin users page.</p>
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : keys.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              <KeyRound size={40} className="mx-auto mb-2 opacity-30" />
              <p>No API keys found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Prefix</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Last Used</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {keys.map(k => (
                    <tr key={k.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{k.name}</td>
                      <td className="px-4 py-3 font-mono text-xs">{k.prefix}...</td>
                      <td className="px-4 py-3"><Badge variant={(statusColor[k.status] ?? "outline") as any}>{k.status}</Badge></td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{k.lastUsedAt ? format(new Date(k.lastUsedAt), "MMM d, yyyy HH:mm") : "Never"}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{format(new Date(k.createdAt), "MMM d, yyyy")}</td>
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
