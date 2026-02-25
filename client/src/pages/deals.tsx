import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LayoutGrid, List, Search, Filter, ChevronRight,
  DollarSign, Calendar, User, TrendingUp, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StageBadge } from "@/components/stage-badge";
import { fetchDeals, fetchUsers, LEAD_STAGES, STAGE_COLORS } from "@/lib/api";
import { apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { Deal, InternalUser } from "@/lib/api";
import { format, formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

type ViewMode = "kanban" | "list";

export default function DealsPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const [view, setView] = useState<ViewMode>("kanban");
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("all");

  const params: Record<string, string | undefined> = {
    owner: ownerFilter !== "all" ? ownerFilter : undefined,
  };

  const { data: deals = [], isLoading } = useQuery<Deal[]>({
    queryKey: ["/api/internal/deals", params],
    queryFn: () => fetchDeals(params),
  });

  const { data: users = [] } = useQuery<InternalUser[]>({
    queryKey: ["/api/internal/users"],
    queryFn: fetchUsers,
  });

  const updateDealMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: string }) =>
      apiRequest("PATCH", `/api/internal/deals/${id}`, { stage, actorUserId: user?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals"] });
    },
  });

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  const filteredDeals = deals.filter((d) => {
    if (!search) return true;
    const lead = d as any;
    return d.planSelected?.toLowerCase().includes(search.toLowerCase()) ||
      d.stage.toLowerCase().includes(search.toLowerCase());
  });

  const dealsByStage = Object.fromEntries(
    LEAD_STAGES.map((stage) => [
      stage,
      filteredDeals.filter((d) => d.stage === stage),
    ])
  );

  const totalValue = filteredDeals
    .filter((d) => d.stage !== "Lost")
    .reduce((sum, d) => sum + Number(d.expectedValue || 0), 0);

  const wonDeals = filteredDeals.filter((d) => d.stage === "Won");
  const wonValue = wonDeals.reduce((sum, d) => sum + Number(d.expectedValue || 0), 0);

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="flex gap-4">
          {LEAD_STAGES.slice(0, 4).map((s) => (
            <div key={s} className="flex-1">
              <Skeleton className="h-6 w-24 mb-3" />
              <Skeleton className="h-32" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background sticky top-0 z-10">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Deals Pipeline</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filteredDeals.length} deals · ${totalValue.toLocaleString()} pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={view === "kanban" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => setView("kanban")}
            data-testid="button-kanban-view"
          >
            <LayoutGrid className="w-4 h-4" />
          </Button>
          <Button
            variant={view === "list" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => setView("list")}
            data-testid="button-list-view"
          >
            <List className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="flex gap-4 px-6 py-3 border-b border-border bg-muted/30 overflow-x-auto">
        <div className="flex-shrink-0 text-center">
          <p className="text-xs text-muted-foreground">Pipeline Value</p>
          <p className="text-sm font-semibold text-foreground">${totalValue.toLocaleString()}</p>
        </div>
        <div className="w-px bg-border" />
        <div className="flex-shrink-0 text-center">
          <p className="text-xs text-muted-foreground">Won Value</p>
          <p className="text-sm font-semibold text-emerald-600">${wonValue.toLocaleString()}</p>
        </div>
        <div className="w-px bg-border" />
        <div className="flex-shrink-0 text-center">
          <p className="text-xs text-muted-foreground">Win Rate</p>
          <p className="text-sm font-semibold text-foreground">
            {filteredDeals.length > 0
              ? `${Math.round((wonDeals.length / filteredDeals.length) * 100)}%`
              : "—"}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 px-6 py-3 border-b border-border">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search deals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-deals"
          />
        </div>
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="w-[150px]" data-testid="select-deals-owner-filter">
            <SelectValue placeholder="Owner" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Owners</SelectItem>
            {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
          </SelectContent>
        </Select>
        {(ownerFilter !== "all" || search) && (
          <Button variant="ghost" size="sm" onClick={() => { setOwnerFilter("all"); setSearch(""); }}>
            <X className="w-3 h-3 mr-1" /> Clear
          </Button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {view === "kanban" ? (
          <div className="flex gap-3 p-4 h-full min-w-max">
            {LEAD_STAGES.map((stage) => {
              const stageDeals = dealsByStage[stage] || [];
              const stageValue = stageDeals.reduce((sum, d) => sum + Number(d.expectedValue || 0), 0);
              return (
                <div
                  key={stage}
                  className="flex flex-col w-72 flex-shrink-0"
                  data-testid={`kanban-column-${stage.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <StageBadge stage={stage} />
                      <Badge variant="secondary" className="text-xs">{stageDeals.length}</Badge>
                    </div>
                    {stageValue > 0 && (
                      <span className="text-xs text-muted-foreground">${stageValue.toLocaleString()}</span>
                    )}
                  </div>
                  <div
                    className="flex-1 min-h-[200px] space-y-2 rounded-md bg-muted/30 p-2"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      const dealId = e.dataTransfer.getData("dealId");
                      if (dealId) updateDealMutation.mutate({ id: dealId, stage });
                    }}
                  >
                    {stageDeals.length === 0 ? (
                      <div className="flex items-center justify-center h-20 text-xs text-muted-foreground">
                        Drop here
                      </div>
                    ) : (
                      stageDeals.map((deal) => {
                        const owner = deal.ownerUserId ? userMap[deal.ownerUserId] : null;
                        return (
                          <div
                            key={deal.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData("dealId", deal.id)}
                            onClick={() => navigate(`/internal/deals/${deal.id}`)}
                            className="bg-card border border-card-border rounded-md p-3 cursor-pointer hover-elevate"
                            data-testid={`card-deal-${deal.id}`}
                          >
                            <div className="space-y-2">
                              {deal.planSelected && (
                                <p className="text-sm font-medium text-foreground line-clamp-2">
                                  {deal.planSelected}
                                </p>
                              )}
                              {deal.expectedValue && (
                                <div className="flex items-center gap-1 text-sm font-semibold text-foreground">
                                  <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                                  {Number(deal.expectedValue).toLocaleString()}
                                </div>
                              )}
                              <div className="flex items-center justify-between text-xs text-muted-foreground">
                                {deal.expectedCloseDate && (
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {format(new Date(deal.expectedCloseDate), "MMM d")}
                                  </span>
                                )}
                                {deal.probability != null && (
                                  <span className="flex items-center gap-1">
                                    <TrendingUp className="w-3 h-3" />{deal.probability}%
                                  </span>
                                )}
                              </div>
                              {owner && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <User className="w-3 h-3" />{owner.fullName}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-muted/50 sticky top-0">
              <tr className="border-b border-border">
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Deal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Stage</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Value</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Probability</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Owner</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Close Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredDeals.map((deal) => {
                const owner = deal.ownerUserId ? userMap[deal.ownerUserId] : null;
                return (
                  <tr
                    key={deal.id}
                    onClick={() => navigate(`/internal/deals/${deal.id}`)}
                    className="cursor-pointer bg-background hover:bg-muted/40 hover-elevate transition-colors"
                    data-testid={`row-deal-${deal.id}`}
                  >
                    <td className="px-6 py-3">
                      <span className="text-sm font-medium text-foreground">
                        {deal.planSelected || `Deal #${deal.id.slice(0, 8)}`}
                      </span>
                    </td>
                    <td className="px-6 py-3"><StageBadge stage={deal.stage} /></td>
                    <td className="px-6 py-3 text-sm text-foreground">
                      {deal.expectedValue ? `$${Number(deal.expectedValue).toLocaleString()}` : "—"}
                    </td>
                    <td className="px-6 py-3 text-sm text-foreground">
                      {deal.probability != null ? `${deal.probability}%` : "—"}
                    </td>
                    <td className="px-6 py-3 text-sm text-foreground">
                      {owner?.fullName ?? <span className="text-muted-foreground italic">Unassigned</span>}
                    </td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">
                      {deal.expectedCloseDate ? format(new Date(deal.expectedCloseDate), "MMM d, yyyy") : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
