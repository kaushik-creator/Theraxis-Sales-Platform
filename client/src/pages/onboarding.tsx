import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Building2, CheckCircle2, Clock, AlertCircle, ExternalLink,
  Send, Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchProvisioning, fetchDeals } from "@/lib/api";
import type { Provisioning, Deal } from "@/lib/api";
import { format, formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  pending: { label: "Pending", icon: Clock, color: "text-amber-600 bg-amber-50 dark:bg-amber-900/20" },
  created: { label: "Created", icon: Loader2, color: "text-blue-600 bg-blue-50 dark:bg-blue-900/20" },
  invite_sent: { label: "Invite Sent", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20" },
  failed: { label: "Failed", icon: AlertCircle, color: "text-red-600 bg-red-50 dark:bg-red-900/20" },
};

export default function OnboardingPage() {
  const [, navigate] = useLocation();

  const { data: provisionings = [], isLoading } = useQuery<Provisioning[]>({
    queryKey: ["/api/internal/provisioning"],
    queryFn: fetchProvisioning,
  });

  const { data: wonDeals = [] } = useQuery<Deal[]>({
    queryKey: ["/api/internal/deals", { stage: "Won" }],
    queryFn: () => fetchDeals({ stage: "Won" }),
  });

  const provisionedDealIds = new Set(provisionings.map((p) => p.dealId));
  const unprovisioned = wonDeals.filter((d) => !provisionedDealIds.has(d.id));

  const stats = {
    total: provisionings.length,
    completed: provisionings.filter((p) => p.status === "invite_sent").length,
    pending: provisionings.filter((p) => p.status === "pending" || p.status === "created").length,
    failed: provisionings.filter((p) => p.status === "failed").length,
  };

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-background">
        <h1 className="text-xl font-semibold text-foreground">Onboarding</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Customer provisioning and onboarding status</p>
      </div>

      <div className="flex-1 p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Provisioned", value: stats.total, color: "text-foreground" },
            { label: "Active", value: stats.completed, color: "text-emerald-600" },
            { label: "In Progress", value: stats.pending, color: "text-amber-600" },
            { label: "Failed", value: stats.failed, color: "text-red-600" },
          ].map(({ label, value, color }) => (
            <Card key={label}>
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className={cn("text-2xl font-bold mt-1", color)}>{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Needs Provisioning */}
        {unprovisioned.length > 0 && (
          <Card className="border-amber-200 dark:border-amber-800/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Won Deals Awaiting Provisioning ({unprovisioned.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {unprovisioned.map((deal) => (
                  <div
                    key={deal.id}
                    className="flex items-center justify-between p-3 rounded-md bg-muted/50 border border-border"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{deal.planSelected || `Deal #${deal.id.slice(0, 8)}`}</p>
                      <p className="text-xs text-muted-foreground">
                        Won {deal.expectedValue ? `· $${Number(deal.expectedValue).toLocaleString()}` : ""}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/internal/deals/${deal.id}`)}
                      data-testid={`button-provision-deal-${deal.id}`}
                    >
                      <Building2 className="w-3 h-3 mr-1" /> Provision
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Provisioning Records */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">Provisioning History</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
          ) : provisionings.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">No provisioned customers yet</p>
                <p className="text-sm text-muted-foreground">
                  Win a deal and convert it to a customer to see it here
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {provisionings.map((prov) => {
                const config = STATUS_CONFIG[prov.status];
                const Icon = config.icon;
                return (
                  <Card key={prov.id} data-testid={`card-provisioning-${prov.id}`}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3 flex-wrap">
                            <h3 className="text-sm font-semibold text-foreground">{prov.tenantName}</h3>
                            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium", config.color)}>
                              <Icon className={cn("w-3 h-3", prov.status === "created" && "animate-spin")} />
                              {config.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-muted-foreground">
                            <div>
                              <span className="block text-muted-foreground">Center</span>
                              <span className="text-foreground">{prov.centerName}</span>
                            </div>
                            <div>
                              <span className="block text-muted-foreground">City</span>
                              <span className="text-foreground">{prov.city}</span>
                            </div>
                            <div>
                              <span className="block text-muted-foreground">Admin Email</span>
                              <span className="text-foreground">{prov.ownerAdminEmail}</span>
                            </div>
                            {prov.planSelected && (
                              <div>
                                <span className="block text-muted-foreground">Plan</span>
                                <span className="text-foreground">{prov.planSelected}</span>
                              </div>
                            )}
                          </div>
                          {prov.error && (
                            <p className="text-xs text-red-500 mt-1">Error: {prov.error}</p>
                          )}
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(prov.createdAt), { addSuffix: true })}
                          </p>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="mt-1 h-7 text-xs"
                            onClick={() => navigate(`/internal/deals/${prov.dealId}`)}
                            data-testid={`button-view-deal-${prov.dealId}`}
                          >
                            View Deal <ExternalLink className="w-3 h-3 ml-1" />
                          </Button>
                        </div>
                      </div>

                      {/* Checklist */}
                      <div className="mt-4 pt-3 border-t border-border">
                        <p className="text-xs font-medium text-muted-foreground mb-2">Onboarding Steps</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {[
                            { label: "Tenant Created", done: prov.status !== "pending" },
                            { label: "Center Setup", done: prov.status === "created" || prov.status === "invite_sent" },
                            { label: "Invite Sent", done: prov.status === "invite_sent" },
                            { label: "Active", done: prov.status === "invite_sent" },
                          ].map(({ label, done }) => (
                            <div key={label} className="flex items-center gap-1.5 text-xs">
                              {done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                              ) : (
                                <div className="w-3.5 h-3.5 rounded-full border border-border flex-shrink-0" />
                              )}
                              <span className={done ? "text-foreground" : "text-muted-foreground"}>{label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
