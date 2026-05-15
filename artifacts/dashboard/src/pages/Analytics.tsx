import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { Users, MessageSquare, Zap, Target } from "lucide-react";

interface Analytics {
  totalSessions: number;
  totalQueries: number;
  cacheHitRate: number;
  avgConfidence: number;
  confidenceDist: { name: string; value: number }[];
  queryTrend: { date: string; count: number }[];
}

const COLORS = ["#22c55e", "#f59e0b", "#ef4444"];

function StatCard({ title, value, sub, icon: Icon, color }: {
  title: string; value: string | number; sub?: string;
  icon: React.ElementType; color: string;
}) {
  return (
    <Card>
      <CardContent className="p-5 flex items-start gap-4">
        <div className={`mt-0.5 rounded-lg p-2 ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm font-medium text-foreground">{title}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery<Analytics>({
    queryKey: ["analytics"],
    queryFn: () => api.get("/dashboard/analytics"),
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-bold mb-6">Analytics</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}><CardContent className="p-5 h-24 animate-pulse bg-muted rounded" /></Card>
          ))}
        </div>
      </div>
    );
  }

  const d = data ?? { totalSessions: 0, totalQueries: 0, cacheHitRate: 0, avgConfidence: 0, confidenceDist: [], queryTrend: [] };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold">Analytics</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="AI Sessions"    value={d.totalSessions} icon={Users}         color="bg-blue-500" />
        <StatCard title="Total Queries"  value={d.totalQueries}  icon={MessageSquare}  color="bg-purple-500" />
        <StatCard title="Cache Hit Rate" value={`${d.cacheHitRate}%`} icon={Zap}      color="bg-green-500" sub="Last 30 days" />
        <StatCard title="Avg Confidence" value={`${(d.avgConfidence * 100).toFixed(0)}%`} icon={Target} color="bg-orange-500" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Query Trend — Last 7 Days</CardTitle>
          </CardHeader>
          <CardContent>
            {d.queryTrend.length === 0 ? (
              <p className="text-center text-muted-foreground py-10 text-sm">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={d.queryTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Confidence Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {d.confidenceDist.length === 0 ? (
              <p className="text-center text-muted-foreground py-10 text-sm">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={d.confidenceDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75}>
                    {d.confidenceDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
