import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, DollarSign, Calendar, TrendingUp, User,
  Plus, FileText, CheckCircle2, XCircle, PhoneCall,
  MessageCircle, Mail, Users, Monitor, Check,
  Clock, AlertCircle, Building2, Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { StageBadge } from "@/components/stage-badge";
import {
  fetchDeal, fetchUsers, fetchLead, fetchDealActivities, fetchDealTasks,
  fetchDealProvisioning, LEAD_STAGES, ACTIVITY_TYPES,
} from "@/lib/api";
import { apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { Deal, Activity, Task, InternalUser, Lead, Provisioning } from "@/lib/api";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { cn } from "@/lib/utils";

const ACTIVITY_ICON_MAP: Record<string, any> = {
  call: PhoneCall, whatsapp: MessageCircle, email: Mail,
  meeting: Users, demo: Monitor, note: FileText,
};

export default function DealDetailPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();

  const dealId = params.id;
  const [showActivityDialog, setShowActivityDialog] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showConvertDialog, setShowConvertDialog] = useState(false);
  const [showLostDialog, setShowLostDialog] = useState(false);
  const [activityForm, setActivityForm] = useState({ type: "note", summary: "" });
  const [taskForm, setTaskForm] = useState({ title: "", dueAt: "", assignedTo: "" });
  const [convertForm, setConvertForm] = useState({
    tenantName: "", centerName: "", city: "", ownerAdminEmail: "",
  });
  const [lostReason, setLostReason] = useState("");
  const [editingProposal, setEditingProposal] = useState(false);
  const [proposalContent, setProposalContent] = useState("");

  const { data: deal, isLoading } = useQuery<Deal>({
    queryKey: ["/api/internal/deals", dealId],
    queryFn: () => fetchDeal(dealId),
    enabled: !!dealId,
  });

  const { data: users = [] } = useQuery<InternalUser[]>({
    queryKey: ["/api/internal/users"],
    queryFn: fetchUsers,
  });

  const { data: lead } = useQuery<Lead>({
    queryKey: ["/api/internal/leads", deal?.leadId],
    queryFn: () => fetchLead(deal!.leadId),
    enabled: !!deal?.leadId,
  });

  const { data: activities = [] } = useQuery<Activity[]>({
    queryKey: ["/api/internal/deals", dealId, "activities"],
    queryFn: () => fetchDealActivities(dealId),
    enabled: !!dealId,
  });

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/internal/deals", dealId, "tasks"],
    queryFn: () => fetchDealTasks(dealId),
    enabled: !!dealId,
  });

  const { data: provisioning } = useQuery<Provisioning | null>({
    queryKey: ["/api/internal/deals", dealId, "provisioning"],
    queryFn: () => fetchDealProvisioning(dealId),
    enabled: !!dealId,
  });

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  const updateDealMutation = useMutation({
    mutationFn: (data: any) => apiRequest("PATCH", `/api/internal/deals/${dealId}`, { ...data, actorUserId: user?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals", dealId] });
      toast({ title: "Deal updated" });
    },
  });

  const createActivityMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/activities", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals", dealId, "activities"] });
      setShowActivityDialog(false);
      setActivityForm({ type: "note", summary: "" });
      toast({ title: "Activity logged" });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/tasks", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals", dealId, "tasks"] });
      setShowTaskDialog(false);
      setTaskForm({ title: "", dueAt: "", assignedTo: "" });
      toast({ title: "Task created" });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest("PATCH", `/api/internal/tasks/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/internal/deals", dealId, "tasks"] }),
  });

  const convertMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/provisioning/convert", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals", dealId] });
      queryClient.invalidateQueries({ queryKey: ["/api/internal/deals", dealId, "provisioning"] });
      queryClient.invalidateQueries({ queryKey: ["/api/internal/provisioning"] });
      setShowConvertDialog(false);
      toast({ title: "Customer provisioned successfully!" });
    },
    onError: () => toast({ title: "Provisioning failed", variant: "destructive" }),
  });

  if (isLoading || !deal) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48 col-span-2" />
        </div>
      </div>
    );
  }

  const owner = deal.ownerUserId ? userMap[deal.ownerUserId] : null;

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div className="flex items-start justify-between px-6 py-4 border-b border-border bg-background sticky top-0 z-10">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/internal/deals")} data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-semibold text-foreground">
                {deal.planSelected || `Deal #${deal.id.slice(0, 8)}`}
              </h1>
              <StageBadge stage={deal.stage} />
            </div>
            {lead && (
              <button
                onClick={() => navigate(`/internal/leads/${lead.id}`)}
                className="text-sm text-primary hover:underline mt-0.5"
                data-testid="link-lead"
              >
                {lead.clinicName} · {lead.city}
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={() => setShowActivityDialog(true)} data-testid="button-log-activity">
            <Plus className="w-3 h-3 mr-1" /> Log Activity
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowTaskDialog(true)} data-testid="button-create-task">
            <Calendar className="w-3 h-3 mr-1" /> Add Task
          </Button>
          {deal.stage !== "Won" && deal.stage !== "Lost" && (
            <Button
              variant="outline" size="sm"
              onClick={() => { setLostReason(""); setShowLostDialog(true); }}
              className="text-destructive border-destructive/30"
              data-testid="button-mark-lost"
            >
              <XCircle className="w-3 h-3 mr-1" /> Mark Lost
            </Button>
          )}
          {deal.stage !== "Won" && deal.stage !== "Lost" && (
            <Button size="sm" onClick={() => updateDealMutation.mutate({ stage: "Won" })} data-testid="button-mark-won">
              <CheckCircle2 className="w-3 h-3 mr-1" /> Mark Won
            </Button>
          )}
          {deal.stage === "Won" && !provisioning && (
            <Button size="sm" onClick={() => setShowConvertDialog(true)} data-testid="button-convert-customer">
              <Building2 className="w-3 h-3 mr-1" /> Convert to Customer
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-0 divide-x divide-border">
        {/* Left panel */}
        <div className="lg:col-span-1 p-5 space-y-4 overflow-auto">
          {/* Stage */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Stage</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Select value={deal.stage} onValueChange={(v) => updateDealMutation.mutate({ stage: v })}>
                <SelectTrigger data-testid="select-deal-stage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Key metrics */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Deal Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {[
                { label: "Expected Value", value: deal.expectedValue ? `$${Number(deal.expectedValue).toLocaleString()}` : "—", icon: DollarSign },
                { label: "Plan", value: deal.planSelected || "—", icon: FileText },
                { label: "Probability", value: deal.probability != null ? `${deal.probability}%` : "—", icon: TrendingUp },
                { label: "Close Date", value: deal.expectedCloseDate ? format(new Date(deal.expectedCloseDate), "MMM d, yyyy") : "—", icon: Calendar },
                { label: "Owner", value: owner?.fullName || "Unassigned", icon: User },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-sm text-foreground truncate">{value}</p>
                  </div>
                </div>
              ))}
              {deal.lostReason && (
                <div className="p-2 rounded bg-destructive/10 border border-destructive/20">
                  <p className="text-xs text-muted-foreground">Lost Reason</p>
                  <p className="text-sm text-foreground">{deal.lostReason}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Owner selector */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Owner</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Select value={deal.ownerUserId || "unassigned"} onValueChange={(v) => updateDealMutation.mutate({ ownerUserId: v === "unassigned" ? null : v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Assign owner..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Provisioning status */}
          {provisioning && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Building2 className="w-4 h-4" /> Provisioning
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className={cn("px-2 py-0.5 rounded text-xs font-medium", {
                    "bg-emerald-100 text-emerald-700": provisioning.status === "invite_sent",
                    "bg-amber-100 text-amber-700": provisioning.status === "pending" || provisioning.status === "created",
                    "bg-red-100 text-red-700": provisioning.status === "failed",
                  })}>
                    {provisioning.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-muted-foreground text-xs">Tenant: {provisioning.tenantName}</p>
                <p className="text-muted-foreground text-xs">Admin: {provisioning.ownerAdminEmail}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Tabs */}
        <div className="lg:col-span-2 overflow-auto">
          <Tabs defaultValue="timeline" className="flex flex-col h-full">
            <TabsList className="m-4 mb-0 self-start">
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="tasks">Tasks {tasks.filter((t) => t.status === "open").length > 0 && <span className="ml-1 text-xs">({tasks.filter((t) => t.status === "open").length})</span>}</TabsTrigger>
              <TabsTrigger value="proposal">Proposal</TabsTrigger>
            </TabsList>

            <TabsContent value="timeline" className="flex-1 p-4 space-y-3 overflow-auto">
              {activities.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                    <FileText className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">No activity yet</p>
                  <Button size="sm" variant="outline" onClick={() => setShowActivityDialog(true)}>
                    <Plus className="w-3 h-3 mr-1" /> Log Activity
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
                  <div className="space-y-4">
                    {activities.map((activity) => {
                      const Icon = ACTIVITY_ICON_MAP[activity.type] ?? FileText;
                      const actor = userMap[activity.createdBy];
                      return (
                        <div key={activity.id} className="flex gap-4 pl-10 relative">
                          <div className="absolute left-0 w-8 h-8 rounded-full bg-background border-2 border-border flex items-center justify-center">
                            <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 pb-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-medium capitalize text-foreground">{activity.type}</span>
                              <span className="text-xs text-muted-foreground">by {actor?.fullName ?? "Unknown"}</span>
                              <span className="text-xs text-muted-foreground ml-auto">
                                {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                              </span>
                            </div>
                            <p className="text-sm text-foreground mt-1">{activity.summary}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="tasks" className="flex-1 p-4 space-y-3 overflow-auto">
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => setShowTaskDialog(true)}>
                  <Plus className="w-3 h-3 mr-1" /> Add Task
                </Button>
              </div>
              {tasks.map((task) => {
                const isOverdue = task.status === "open" && isPast(new Date(task.dueAt));
                const assignee = userMap[task.assignedTo];
                return (
                  <div
                    key={task.id}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-md border",
                      task.status === "done" ? "opacity-60 bg-muted/30" : "bg-card border-card-border",
                      isOverdue && "border-destructive/30 bg-destructive/5"
                    )}
                  >
                    <button onClick={() => updateTaskMutation.mutate({ id: task.id, status: task.status === "done" ? "open" : "done" })}>
                      <div className={cn("w-4 h-4 rounded border-2 flex items-center justify-center mt-0.5 transition-colors",
                        task.status === "done" ? "bg-primary border-primary" : "border-border")}>
                        {task.status === "done" && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                      </div>
                    </button>
                    <div className="flex-1">
                      <p className={cn("text-sm font-medium", task.status === "done" && "line-through text-muted-foreground")}>{task.title}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className={cn("flex items-center gap-1", isOverdue && "text-destructive")}>
                          <Clock className="w-3 h-3" />{format(new Date(task.dueAt), "MMM d, yyyy")}
                        </span>
                        {assignee && <span className="flex items-center gap-1"><User className="w-3 h-3" />{assignee.fullName}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </TabsContent>

            <TabsContent value="proposal" className="flex-1 p-4 overflow-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-foreground">Proposal</h3>
                {!editingProposal ? (
                  <Button size="sm" variant="outline" onClick={() => {
                    setProposalContent(deal.proposalContent || "");
                    setEditingProposal(true);
                  }} data-testid="button-edit-proposal">
                    <FileText className="w-3 h-3 mr-1" /> {deal.proposalContent ? "Edit" : "Create"} Proposal
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditingProposal(false)}>Cancel</Button>
                    <Button size="sm" onClick={() => {
                      updateDealMutation.mutate({
                        proposalContent,
                        proposalUpdatedAt: new Date(),
                      });
                      setEditingProposal(false);
                    }} data-testid="button-save-proposal">
                      Save Proposal
                    </Button>
                  </div>
                )}
              </div>
              {editingProposal ? (
                <Textarea
                  value={proposalContent}
                  onChange={(e) => setProposalContent(e.target.value)}
                  placeholder="Write your proposal here..."
                  className="min-h-[400px] font-mono text-sm"
                  data-testid="input-proposal-content"
                />
              ) : deal.proposalContent ? (
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <pre className="whitespace-pre-wrap text-sm text-foreground bg-muted/30 p-4 rounded-md">
                    {deal.proposalContent}
                  </pre>
                  {deal.proposalUpdatedAt && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Last updated {formatDistanceToNow(new Date(deal.proposalUpdatedAt), { addSuffix: true })}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                    <Send className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">No proposal yet</p>
                  <p className="text-sm text-muted-foreground">Create a proposal to share with your prospect</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Log Activity */}
      <Dialog open={showActivityDialog} onOpenChange={setShowActivityDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Log Activity</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={activityForm.type} onValueChange={(v) => setActivityForm({ ...activityForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Summary *</Label>
              <Textarea value={activityForm.summary} onChange={(e) => setActivityForm({ ...activityForm, summary: e.target.value })} rows={4} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowActivityDialog(false)}>Cancel</Button>
            <Button onClick={() => createActivityMutation.mutate({
              dealId, type: activityForm.type, summary: activityForm.summary,
              createdBy: user?.id || "00000000-0000-0000-0000-000000000000",
            })} disabled={!activityForm.summary || createActivityMutation.isPending}>
              {createActivityMutation.isPending ? "Logging..." : "Log Activity"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Task */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create Task</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="Follow up call" />
            </div>
            <div className="space-y-1.5">
              <Label>Due Date *</Label>
              <Input type="datetime-local" value={taskForm.dueAt} onChange={(e) => setTaskForm({ ...taskForm, dueAt: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Assign To</Label>
              <Select value={taskForm.assignedTo || user?.id || ""} onValueChange={(v) => setTaskForm({ ...taskForm, assignedTo: v })}>
                <SelectTrigger><SelectValue placeholder="Select assignee" /></SelectTrigger>
                <SelectContent>
                  {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTaskDialog(false)}>Cancel</Button>
            <Button onClick={() => createTaskMutation.mutate({
              dealId, title: taskForm.title, dueAt: new Date(taskForm.dueAt),
              assignedTo: taskForm.assignedTo || user?.id || "00000000-0000-0000-0000-000000000000",
              createdBy: user?.id || "00000000-0000-0000-0000-000000000000", status: "open",
            })} disabled={!taskForm.title || !taskForm.dueAt || createTaskMutation.isPending}>
              {createTaskMutation.isPending ? "Creating..." : "Create Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mark Lost */}
      <Dialog open={showLostDialog} onOpenChange={setShowLostDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Mark as Lost</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Lost Reason</Label>
              <Textarea value={lostReason} onChange={(e) => setLostReason(e.target.value)} placeholder="Why was this deal lost?" rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLostDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => {
              updateDealMutation.mutate({ stage: "Lost", lostReason });
              setShowLostDialog(false);
            }} data-testid="button-confirm-lost">
              Mark Lost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert to Customer */}
      <Dialog open={showConvertDialog} onOpenChange={setShowConvertDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Convert to Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Tenant Name *</Label>
              <Input value={convertForm.tenantName} onChange={(e) => setConvertForm({ ...convertForm, tenantName: e.target.value })} placeholder="Acme Wellness" data-testid="input-tenant-name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Center Name *</Label>
                <Input value={convertForm.centerName} onChange={(e) => setConvertForm({ ...convertForm, centerName: e.target.value })} placeholder="Main Center" data-testid="input-center-name" />
              </div>
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input value={convertForm.city} onChange={(e) => setConvertForm({ ...convertForm, city: e.target.value })} placeholder="City" data-testid="input-provision-city" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Admin Email *</Label>
              <Input type="email" value={convertForm.ownerAdminEmail} onChange={(e) => setConvertForm({ ...convertForm, ownerAdminEmail: e.target.value })} placeholder="admin@clinic.com" data-testid="input-admin-email" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConvertDialog(false)}>Cancel</Button>
            <Button
              onClick={() => convertMutation.mutate({
                dealId, ...convertForm, planSelected: deal.planSelected,
                actorUserId: user?.id || "00000000-0000-0000-0000-000000000000",
              })}
              disabled={!convertForm.tenantName || !convertForm.centerName || !convertForm.city || !convertForm.ownerAdminEmail || convertMutation.isPending}
              data-testid="button-confirm-convert"
            >
              {convertMutation.isPending ? "Provisioning..." : "Convert to Customer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
