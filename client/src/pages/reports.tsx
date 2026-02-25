import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from "recharts";
import { TrendingUp, Users, DollarSign, Target, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchReportLeadsBySource, fetchReportLeadsByStage,
  fetchReportWinRate, fetchReportRevenuePipeline, fetchLeads,
} from "@/lib/api";
import { STAGE_COLORS } from "@/lib/api";
import { cn } from "@/lib/utils";

const CHART_COLORS = [
  "#2563eb", "#16a34a", "#9333ea", "#ea580c", "#db2777", "#0891b2",
];

const SOURCE_CHART_COLORS: Record<string, string> = {
  website: "#0891b2",
  partner: "#9333ea",
  directory: "#2563eb",
  manual: "#64748b",
  import: "#d97706",
  ads: "#ec4899",
};

export default function ReportsPage() {
  const { data: leadsBySource = [], isLoading: loadingSource } = useQuery({
    queryKey: ["/api/internal/reports/leads-by-source"],
    queryFn: fetchReportLeadsBySource,
  });

  const { data: leadsByStage = [], isLoading: loadingStage } = useQuery({
    queryKey: ["/api/internal/reports/leads-by-stage"],
    queryFn: fetchReportLeadsByStage,
  });

  const { data: winRate = [], isLoading: loadingWinRate } = useQuery({
    queryKey: ["/api/internal/reports/win-rate"],
    queryFn: fetchReportWinRate,
  });

  const { data: revenuePipeline = [], isLoading: loadingRevenue } = useQuery({
    queryKey: ["/api/internal/reports/revenue-pipeline"],
    queryFn: fetchReportRevenuePipeline,
  });

  const { data: leadsData } = useQuery({
    queryKey: ["/api/internal/leads", {}],
    queryFn: () => fetchLeads({ pageSize: 1000 }),
  });

  const totalLeads = leadsData?.total ?? 0;
  const totalRevenue = revenuePipeline.filter((r) => r.stage !== "Lost").reduce((s, r) => s + r.value, 0);
  const wonRevenue = revenuePipeline.find((r) => r.stage === "Won")?.value ?? 0;
  const avgWinRate = winRate.length > 0
    ? Math.round(winRate.reduce((s, r) => s + (r.total > 0 ? r.won / r.total : 0), 0) / winRate.length * 100)
    : 0;

  const funnelData = [
    "New", "Contacted", "Qualified", "Demo Scheduled",
    "Demo Completed", "Proposal Sent", "Negotiation", "Won",
  ].map((stage) => ({
    stage,
    count: leadsByStage.find((s) => s.stage === stage)?.count ?? 0,
  }));

  const winRateData = winRate.map((r) => ({
    name: r.rep.split(" ")[0],
    rate: r.total > 0 ? Math.round((r.won / r.total) * 100) : 0,
    won: r.won,
    total: r.total,
  }));

  const revenueData = [
    "New", "Contacted", "Qualified", "Demo Scheduled",
    "Demo Completed", "Proposal Sent", "Negotiation", "Won",
  ].map((stage) => ({
    stage: stage.length > 10 ? stage.slice(0, 10) + "…" : stage,
    value: revenuePipeline.find((r) => r.stage === stage)?.value ?? 0,
  })).filter((r) => r.value > 0);

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-background">
        <h1 className="text-xl font-semibold text-foreground">Reports</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Sales performance and pipeline metrics</p>
      </div>

      <div className="flex-1 p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Leads", value: totalLeads.toLocaleString(), icon: Users, color: "text-blue-600" },
            { label: "Pipeline Value", value: `$${totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-emerald-600" },
            { label: "Won Revenue", value: `$${wonRevenue.toLocaleString()}`, icon: TrendingUp, color: "text-purple-600" },
            { label: "Avg Win Rate", value: `${avgWinRate}%`, icon: Target, color: "text-orange-600" },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className={cn("text-2xl font-bold mt-1", color)}>{value}</p>
                  </div>
                  <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center">
                    <Icon className={cn("w-5 h-5", color)} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Leads by Source */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Leads by Source</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {loadingSource ? (
                <Skeleton className="h-48" />
              ) : leadsBySource.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={leadsBySource}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      dataKey="count"
                      nameKey="source"
                    >
                      {leadsBySource.map((entry, index) => (
                        <Cell
                          key={entry.source}
                          fill={SOURCE_CHART_COLORS[entry.source] || CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--popover-border))", borderRadius: "6px", fontSize: "12px" }}
                      formatter={(value: any, name: any) => [value, name]}
                      labelFormatter={(label) => label}
                    />
                    <Legend
                      formatter={(value) => <span className="text-xs capitalize">{value}</span>}
                      wrapperStyle={{ fontSize: "11px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Win Rate by Rep */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Win Rate by Rep</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {loadingWinRate ? (
                <Skeleton className="h-48" />
              ) : winRateData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No deal data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={winRateData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} unit="%" />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--popover-border))", borderRadius: "6px", fontSize: "12px" }}
                      formatter={(value: any) => [`${value}%`, "Win Rate"]}
                    />
                    <Bar dataKey="rate" fill="#2563eb" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Funnel */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Lead Funnel by Stage</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {loadingStage ? (
                <Skeleton className="h-48" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 20, left: 60, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="stage" type="category" tick={{ fontSize: 10 }} width={60} />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--popover-border))", borderRadius: "6px", fontSize: "12px" }}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[0, 3, 3, 0]}>
                      {funnelData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[Math.min(i, CHART_COLORS.length - 1)]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Revenue Pipeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Revenue Pipeline by Stage</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {loadingRevenue ? (
                <Skeleton className="h-48" />
              ) : revenueData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No revenue data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={revenueData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--popover-border))", borderRadius: "6px", fontSize: "12px" }}
                      formatter={(value: any) => [`$${Number(value).toLocaleString()}`, "Value"]}
                    />
                    <Bar dataKey="value" fill="#16a34a" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Stage breakdown table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Stage Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {loadingStage ? (
                [...Array(5)].map((_, i) => <Skeleton key={i} className="h-8" />)
              ) : (
                (() => {
                  const total = leadsByStage.reduce((s, r) => s + r.count, 0);
                  return [...leadsByStage].sort((a, b) => b.count - a.count).map((row) => (
                    <div key={row.stage} className="flex items-center gap-3">
                      <div className="w-28 flex-shrink-0">
                        <span className="text-xs text-foreground">{row.stage}</span>
                      </div>
                      <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: total > 0 ? `${(row.count / total) * 100}%` : "0%" }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-12 text-right">
                        {row.count} ({total > 0 ? Math.round((row.count / total) * 100) : 0}%)
                      </span>
                    </div>
                  ));
                })()
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
