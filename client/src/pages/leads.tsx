import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search, Plus, Filter, RefreshCw, AlertTriangle,
  ChevronLeft, ChevronRight, UserCheck, ArrowUpDown,
  Building2, MapPin, Phone, Mail, Globe, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { StageBadge, SourceBadge } from "@/components/stage-badge";
import { fetchLeads, fetchUsers, LEAD_STAGES, LEAD_SOURCES } from "@/lib/api";
import { apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { Lead, InternalUser } from "@/lib/api";
import { format, formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

export default function LeadsPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showAddLead, setShowAddLead] = useState(false);
  const [bulkStage, setBulkStage] = useState("");
  const [newLead, setNewLead] = useState({
    clinicName: "", city: "", phone: "", email: "",
    source: "manual", interest: "", notes: "",
  });

  const queryParams: Record<string, string | number | undefined> = {
    page, pageSize: PAGE_SIZE,
    search: search || undefined,
    stage: stageFilter !== "all" ? stageFilter : undefined,
    source: sourceFilter !== "all" ? sourceFilter : undefined,
    owner: ownerFilter !== "all" ? ownerFilter : undefined,
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["/api/internal/leads", queryParams],
    queryFn: () => fetchLeads(queryParams),
  });

  const { data: users = [] } = useQuery<InternalUser[]>({
    queryKey: ["/api/internal/users"],
    queryFn: fetchUsers,
  });

  const leads = data?.leads ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const createLeadMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/leads", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads"] });
      setShowAddLead(false);
      setNewLead({ clinicName: "", city: "", phone: "", email: "", source: "manual", interest: "", notes: "" });
      toast({ title: "Lead created successfully" });
    },
    onError: () => toast({ title: "Failed to create lead", variant: "destructive" }),
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: ({ ids, data }: { ids: string[]; data: any }) =>
      apiRequest("POST", "/api/internal/leads/bulk", { ids, data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads"] });
      setSelectedIds(new Set());
      setBulkStage("");
      toast({ title: `Updated ${selectedIds.size} leads` });
    },
    onError: () => toast({ title: "Bulk update failed", variant: "destructive" }),
  });

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === leads.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(leads.map((l) => l.id)));
    }
  }

  function handleBulkAssign(ownerId: string) {
    if (!selectedIds.size) return;
    bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), data: { ownerUserId: ownerId } });
  }

  function handleBulkStage() {
    if (!selectedIds.size || !bulkStage) return;
    bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), data: { stage: bulkStage } });
  }

  const hasFilters = stageFilter !== "all" || sourceFilter !== "all" || ownerFilter !== "all" || search;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background sticky top-0 z-10">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Leads</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total.toLocaleString()} total lead{total !== 1 ? "s" : ""}
            {isFetching && <span className="ml-2 text-xs">Refreshing...</span>}
          </p>
        </div>
        <Button onClick={() => setShowAddLead(true)} data-testid="button-add-lead">
          <Plus className="w-4 h-4 mr-2" />
          Add Lead
        </Button>
      </div>

      {/* Filters */}
      <div className="px-6 py-3 border-b border-border bg-background/80 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search leads..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
              data-testid="input-search-leads"
            />
          </div>
          <Select value={stageFilter} onValueChange={(v) => { setStageFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[150px]" data-testid="select-stage-filter">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              {LEAD_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sourceFilter} onValueChange={(v) => { setSourceFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[130px]" data-testid="select-source-filter">
              <SelectValue placeholder="Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {LEAD_SOURCES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={ownerFilter} onValueChange={(v) => { setOwnerFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[150px]" data-testid="select-owner-filter">
              <SelectValue placeholder="Owner" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Owners</SelectItem>
              {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => {
              setSearch(""); setStageFilter("all"); setSourceFilter("all"); setOwnerFilter("all"); setPage(1);
            }} data-testid="button-clear-filters">
              <X className="w-3 h-3 mr-1" /> Clear
            </Button>
          )}
        </div>

        {/* Bulk actions */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-border">
            <span className="text-sm font-medium text-foreground">{selectedIds.size} selected</span>
            <Select onValueChange={handleBulkAssign}>
              <SelectTrigger className="w-[160px] h-8 text-xs" data-testid="select-bulk-assign">
                <UserCheck className="w-3 h-3 mr-1" />
                <SelectValue placeholder="Assign to..." />
              </SelectTrigger>
              <SelectContent>
                {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1">
              <Select value={bulkStage} onValueChange={setBulkStage}>
                <SelectTrigger className="w-[140px] h-8 text-xs" data-testid="select-bulk-stage">
                  <SelectValue placeholder="Change stage..." />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              {bulkStage && (
                <Button size="sm" variant="secondary" onClick={handleBulkStage} className="h-8 text-xs" data-testid="button-bulk-stage-apply">
                  Apply
                </Button>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="h-8 text-xs">
              Deselect all
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full min-w-[700px]">
          <thead className="bg-muted/50 sticky top-0 z-[1]">
            <tr className="border-b border-border">
              <th className="w-10 px-4 py-3">
                <Checkbox
                  checked={selectedIds.size > 0 && selectedIds.size === leads.length}
                  onCheckedChange={toggleSelectAll}
                  data-testid="checkbox-select-all"
                />
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Clinic</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Stage</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Source</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Owner</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">City</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="bg-background">
                  <td className="px-4 py-3"><Skeleton className="w-4 h-4" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-40" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-5 w-20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-5 w-16" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                </tr>
              ))
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                      <Search className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-medium text-foreground">No leads found</p>
                    <p className="text-sm text-muted-foreground">
                      {hasFilters ? "Try adjusting your filters" : "Add your first lead to get started"}
                    </p>
                    {!hasFilters && (
                      <Button size="sm" onClick={() => setShowAddLead(true)}>
                        <Plus className="w-3 h-3 mr-1" /> Add Lead
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              leads.map((lead) => {
                const owner = lead.ownerUserId ? userMap[lead.ownerUserId] : null;
                const isSelected = selectedIds.has(lead.id);
                return (
                  <tr
                    key={lead.id}
                    onClick={() => navigate(`/internal/leads/${lead.id}`)}
                    className={cn(
                      "cursor-pointer transition-colors hover-elevate",
                      isSelected ? "bg-accent/60" : "bg-background hover:bg-muted/40"
                    )}
                    data-testid={`row-lead-${lead.id}`}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelect(lead.id)}
                        data-testid={`checkbox-lead-${lead.id}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">{lead.clinicName}</span>
                          {lead.slaBreach && (
                            <AlertTriangle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {lead.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{lead.email}</span>}
                          {lead.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{lead.phone}</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StageBadge stage={lead.stage} /></td>
                    <td className="px-4 py-3"><SourceBadge source={lead.source} /></td>
                    <td className="px-4 py-3">
                      {owner ? (
                        <span className="text-sm text-foreground">{owner.fullName}</span>
                      ) : (
                        <span className="text-sm text-muted-foreground italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="w-3 h-3" />{lead.city}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(lead.createdAt), { addSuffix: true })}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-3 border-t border-border bg-background">
          <p className="text-sm text-muted-foreground">
            Showing {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline" size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              data-testid="button-prev-page"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-foreground px-2">{page} / {totalPages}</span>
            <Button
              variant="outline" size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              data-testid="button-next-page"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Add Lead Dialog */}
      <Dialog open={showAddLead} onOpenChange={setShowAddLead}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-add-lead">
          <DialogHeader>
            <DialogTitle>Add New Lead</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Clinic Name *</Label>
                <Input
                  value={newLead.clinicName}
                  onChange={(e) => setNewLead({ ...newLead, clinicName: e.target.value })}
                  placeholder="e.g. Sunrise Wellness Clinic"
                  data-testid="input-lead-clinic-name"
                />
              </div>
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input
                  value={newLead.city}
                  onChange={(e) => setNewLead({ ...newLead, city: e.target.value })}
                  placeholder="City"
                  data-testid="input-lead-city"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Source</Label>
                <Select value={newLead.source} onValueChange={(v) => setNewLead({ ...newLead, source: v })}>
                  <SelectTrigger data-testid="select-lead-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["website", "partner", "directory", "manual", "import", "ads"].map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input
                  value={newLead.email}
                  onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  placeholder="contact@clinic.com"
                  type="email"
                  data-testid="input-lead-email"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input
                  value={newLead.phone}
                  onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                  placeholder="+1 555 000 0000"
                  data-testid="input-lead-phone"
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Interest / Notes</Label>
                <Textarea
                  value={newLead.notes}
                  onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                  placeholder="What are they interested in?"
                  rows={3}
                  data-testid="input-lead-notes"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddLead(false)}>Cancel</Button>
            <Button
              onClick={() => createLeadMutation.mutate({
                ...newLead,
                ownerUserId: user?.id,
                actorUserId: user?.id,
              })}
              disabled={!newLead.clinicName || !newLead.city || createLeadMutation.isPending}
              data-testid="button-submit-lead"
            >
              {createLeadMutation.isPending ? "Creating..." : "Create Lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
