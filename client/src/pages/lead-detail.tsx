import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Phone, Mail, Globe, MapPin, Building2,
  Plus, Calendar, User, Clock, ChevronDown, CheckCircle2,
  PhoneCall, MessageCircle, Users, Monitor, FileText, Check,
  Briefcase, AlertCircle, Edit2, X, Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { StageBadge, SourceBadge } from "@/components/stage-badge";
import {
  fetchLead, fetchUsers, fetchLeadActivities, fetchLeadTasks, fetchLeadDeals,
  LEAD_STAGES, ACTIVITY_TYPES,
} from "@/lib/api";
import { apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { Lead, Activity, Task, Deal, InternalUser } from "@/lib/api";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { cn } from "@/lib/utils";

const ACTIVITY_ICON_MAP: Record<string, any> = {
  call: PhoneCall, whatsapp: MessageCircle, email: Mail,
  meeting: Users, demo: Monitor, note: FileText,
};

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();

  const [showActivityDialog, setShowActivityDialog] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showDealDialog, setShowDealDialog] = useState(false);
  const [activityForm, setActivityForm] = useState({ type: "note", summary: "" });
  const [taskForm, setTaskForm] = useState({ title: "", dueAt: "", assignedTo: "" });
  const [dealForm, setDealForm] = useState({
    stage: "New", expectedValue: "", planSelected: "", expectedCloseDate: "", probability: "50",
  });
  const [editingStage, setEditingStage] = useState(false);

  const leadId = params.id;

  const { data: lead, isLoading } = useQuery<Lead>({
    queryKey: ["/api/internal/leads", leadId],
    queryFn: () => fetchLead(leadId),
    enabled: !!leadId,
  });

  const { data: users = [] } = useQuery<InternalUser[]>({
    queryKey: ["/api/internal/users"],
    queryFn: fetchUsers,
  });

  const { data: activities = [] } = useQuery<Activity[]>({
    queryKey: ["/api/internal/leads", leadId, "activities"],
    queryFn: () => fetchLeadActivities(leadId),
    enabled: !!leadId,
  });

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/internal/leads", leadId, "tasks"],
    queryFn: () => fetchLeadTasks(leadId),
    enabled: !!leadId,
  });

  const { data: deals = [] } = useQuery<Deal[]>({
    queryKey: ["/api/internal/leads", leadId, "deals"],
    queryFn: () => fetchLeadDeals(leadId),
    enabled: !!leadId,
  });

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  const updateLeadMutation = useMutation({
    mutationFn: (data: any) => apiRequest("PATCH", `/api/internal/leads/${leadId}`, { ...data, actorUserId: user?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads", leadId] });
      setEditingStage(false);
      toast({ title: "Lead updated" });
    },
    onError: () => toast({ title: "Failed to update lead", variant: "destructive" }),
  });

  const createActivityMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/activities", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads", leadId, "activities"] });
      setShowActivityDialog(false);
      setActivityForm({ type: "note", summary: "" });
      toast({ title: "Activity logged" });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/tasks", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads", leadId, "tasks"] });
      setShowTaskDialog(false);
      setTaskForm({ title: "", dueAt: "", assignedTo: "" });
      toast({ title: "Task created" });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest("PATCH", `/api/internal/tasks/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads", leadId, "tasks"] });
    },
  });

  const createDealMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/deals", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/leads", leadId, "deals"] });
      setShowDealDialog(false);
      setDealForm({ stage: "New", expectedValue: "", planSelected: "", expectedCloseDate: "", probability: "50" });
      toast({ title: "Deal created" });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="grid grid-cols-3 gap-4 mt-6">
          <Skeleton className="h-32 col-span-1" />
          <Skeleton className="h-64 col-span-2" />
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <AlertCircle className="w-10 h-10 text-muted-foreground" />
        <p className="text-muted-foreground">Lead not found</p>
        <Button variant="outline" onClick={() => navigate("/internal/leads")}>Back to Leads</Button>
      </div>
    );
  }

  const owner = lead.ownerUserId ? userMap[lead.ownerUserId] : null;
  const openTasks = tasks.filter((t) => t.status === "open");

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div className="flex items-start justify-between px-6 py-4 border-b border-border bg-background sticky top-0 z-10">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/internal/leads")} data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-semibold text-foreground">{lead.clinicName}</h1>
              <StageBadge stage={lead.stage} />
              <SourceBadge source={lead.source} />
            </div>
            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{lead.city}</span>
              {lead.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{lead.email}</span>}
              {lead.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{lead.phone}</span>}
              {lead.website && <span className="flex items-center gap-1"><Globe className="w-3 h-3" />{lead.website}</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={() => setShowActivityDialog(true)} data-testid="button-log-activity">
            <Plus className="w-3 h-3 mr-1" /> Log Activity
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowTaskDialog(true)} data-testid="button-create-task">
            <Calendar className="w-3 h-3 mr-1" /> Add Task
          </Button>
          {lead.stage !== "Won" && (
            <Button size="sm" onClick={() => setShowDealDialog(true)} data-testid="button-create-deal">
              <Briefcase className="w-3 h-3 mr-1" /> Create Deal
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-0 divide-x divide-border">
        {/* Left: Profile & Quick Actions */}
        <div className="lg:col-span-1 p-5 space-y-4 overflow-auto">
          {/* Stage changer */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Stage</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Select
                value={lead.stage}
                onValueChange={(v) => updateLeadMutation.mutate({ stage: v })}
              >
                <SelectTrigger data-testid="select-lead-stage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Owner */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Owner</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Select
                value={lead.ownerUserId || "unassigned"}
                onValueChange={(v) => updateLeadMutation.mutate({ ownerUserId: v === "unassigned" ? null : v })}
              >
                <SelectTrigger data-testid="select-lead-owner">
                  <SelectValue placeholder="Assign owner..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Lead info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Lead Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3 text-sm">
              {lead.interest && (
                <div>
                  <span className="text-muted-foreground text-xs">Interest</span>
                  <p className="text-foreground">{lead.interest}</p>
                </div>
              )}
              {lead.therapistsRange && (
                <div>
                  <span className="text-muted-foreground text-xs">Therapists</span>
                  <p className="text-foreground">{lead.therapistsRange}</p>
                </div>
              )}
              {lead.studentsRange && (
                <div>
                  <span className="text-muted-foreground text-xs">Students</span>
                  <p className="text-foreground">{lead.studentsRange}</p>
                </div>
              )}
              {lead.multiLocation && (
                <div>
                  <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                    Multi-location
                  </span>
                </div>
              )}
              <Separator />
              <div>
                <span className="text-muted-foreground text-xs">Created</span>
                <p className="text-foreground">{format(new Date(lead.createdAt), "MMM d, yyyy")}</p>
              </div>
              <div>
                <span className="text-muted-foreground text-xs">Last Updated</span>
                <p className="text-foreground">{formatDistanceToNow(new Date(lead.updatedAt), { addSuffix: true })}</p>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          {lead.notes && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Notes</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-foreground whitespace-pre-wrap">{lead.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Deals */}
          {deals.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center justify-between">
                  Deals
                  <Badge variant="secondary">{deals.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-2">
                {deals.map((deal) => (
                  <button
                    key={deal.id}
                    onClick={() => navigate(`/internal/deals/${deal.id}`)}
                    className="w-full text-left p-2 rounded-md bg-muted/50 hover-elevate transition-colors"
                    data-testid={`card-deal-${deal.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <StageBadge stage={deal.stage} />
                      {deal.expectedValue && (
                        <span className="text-xs font-medium text-foreground">
                          ${Number(deal.expectedValue).toLocaleString()}
                        </span>
                      )}
                    </div>
                    {deal.planSelected && (
                      <p className="text-xs text-muted-foreground mt-1">{deal.planSelected}</p>
                    )}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Timeline & Tasks */}
        <div className="lg:col-span-2 overflow-auto">
          <Tabs defaultValue="timeline" className="h-full flex flex-col">
            <TabsList className="m-4 mb-0 self-start">
              <TabsTrigger value="timeline" data-testid="tab-timeline">Timeline</TabsTrigger>
              <TabsTrigger value="tasks" data-testid="tab-tasks">
                Tasks {openTasks.length > 0 && <Badge variant="secondary" className="ml-1">{openTasks.length}</Badge>}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="timeline" className="flex-1 p-4 space-y-3 overflow-auto">
              {activities.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                    <FileText className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">No activity yet</p>
                  <p className="text-sm text-muted-foreground">Log your first interaction with this lead</p>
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
                        <div key={activity.id} className="flex gap-4 pl-10 relative" data-testid={`activity-${activity.id}`}>
                          <div className="absolute left-0 w-8 h-8 rounded-full bg-background border-2 border-border flex items-center justify-center">
                            <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0 pb-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-medium capitalize text-foreground">{activity.type}</span>
                              <span className="text-xs text-muted-foreground">
                                by {actor?.fullName ?? "Unknown"}
                              </span>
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
              {tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">No tasks yet</p>
                  <Button size="sm" variant="outline" onClick={() => setShowTaskDialog(true)}>
                    <Plus className="w-3 h-3 mr-1" /> Add Task
                  </Button>
                </div>
              ) : (
                tasks.map((task) => {
                  const isOverdue = task.status === "open" && isPast(new Date(task.dueAt));
                  const assignee = userMap[task.assignedTo];
                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-md border transition-colors",
                        task.status === "done" ? "opacity-60 bg-muted/30" : "bg-card border-card-border",
                        isOverdue && "border-destructive/30 bg-destructive/5"
                      )}
                      data-testid={`task-${task.id}`}
                    >
                      <button
                        onClick={() => updateTaskMutation.mutate({ id: task.id, status: task.status === "done" ? "open" : "done" })}
                        className="mt-0.5 flex-shrink-0"
                        data-testid={`checkbox-task-${task.id}`}
                      >
                        <div className={cn(
                          "w-4 h-4 rounded border-2 flex items-center justify-center transition-colors",
                          task.status === "done" ? "bg-primary border-primary" : "border-border"
                        )}>
                          {task.status === "done" && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                        </div>
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-medium", task.status === "done" && "line-through text-muted-foreground")}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                          <span className={cn("flex items-center gap-1", isOverdue && "text-destructive")}>
                            <Clock className="w-3 h-3" />
                            {format(new Date(task.dueAt), "MMM d, yyyy")}
                            {isOverdue && " (overdue)"}
                          </span>
                          {assignee && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />{assignee.fullName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Log Activity Dialog */}
      <Dialog open={showActivityDialog} onOpenChange={setShowActivityDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Activity Type</Label>
              <Select value={activityForm.type} onValueChange={(v) => setActivityForm({ ...activityForm, type: v })}>
                <SelectTrigger data-testid="select-activity-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Summary *</Label>
              <Textarea
                value={activityForm.summary}
                onChange={(e) => setActivityForm({ ...activityForm, summary: e.target.value })}
                placeholder="What happened?"
                rows={4}
                data-testid="input-activity-summary"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowActivityDialog(false)}>Cancel</Button>
            <Button
              onClick={() => createActivityMutation.mutate({
                leadId, type: activityForm.type, summary: activityForm.summary,
                createdBy: user?.id || "00000000-0000-0000-0000-000000000000",
              })}
              disabled={!activityForm.summary || createActivityMutation.isPending}
              data-testid="button-submit-activity"
            >
              {createActivityMutation.isPending ? "Logging..." : "Log Activity"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Task Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="Follow up call"
                data-testid="input-task-title"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Due Date *</Label>
              <Input
                type="datetime-local"
                value={taskForm.dueAt}
                onChange={(e) => setTaskForm({ ...taskForm, dueAt: e.target.value })}
                data-testid="input-task-due"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Assign To</Label>
              <Select value={taskForm.assignedTo || user?.id || ""} onValueChange={(v) => setTaskForm({ ...taskForm, assignedTo: v })}>
                <SelectTrigger data-testid="select-task-assignee">
                  <SelectValue placeholder="Select assignee" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTaskDialog(false)}>Cancel</Button>
            <Button
              onClick={() => createTaskMutation.mutate({
                leadId, title: taskForm.title,
                dueAt: new Date(taskForm.dueAt),
                assignedTo: taskForm.assignedTo || user?.id || "00000000-0000-0000-0000-000000000000",
                createdBy: user?.id || "00000000-0000-0000-0000-000000000000",
                status: "open",
              })}
              disabled={!taskForm.title || !taskForm.dueAt || createTaskMutation.isPending}
              data-testid="button-submit-task"
            >
              {createTaskMutation.isPending ? "Creating..." : "Create Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Deal Dialog */}
      <Dialog open={showDealDialog} onOpenChange={setShowDealDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Deal</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Stage</Label>
                <Select value={dealForm.stage} onValueChange={(v) => setDealForm({ ...dealForm, stage: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Expected Value ($)</Label>
                <Input
                  type="number"
                  value={dealForm.expectedValue}
                  onChange={(e) => setDealForm({ ...dealForm, expectedValue: e.target.value })}
                  placeholder="0"
                  data-testid="input-deal-value"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Plan Selected</Label>
                <Input
                  value={dealForm.planSelected}
                  onChange={(e) => setDealForm({ ...dealForm, planSelected: e.target.value })}
                  placeholder="e.g. Pro Plan"
                  data-testid="input-deal-plan"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Close Date</Label>
                <Input
                  type="date"
                  value={dealForm.expectedCloseDate}
                  onChange={(e) => setDealForm({ ...dealForm, expectedCloseDate: e.target.value })}
                  data-testid="input-deal-close-date"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Probability (%)</Label>
                <Input
                  type="number" min="0" max="100"
                  value={dealForm.probability}
                  onChange={(e) => setDealForm({ ...dealForm, probability: e.target.value })}
                  data-testid="input-deal-probability"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDealDialog(false)}>Cancel</Button>
            <Button
              onClick={() => createDealMutation.mutate({
                leadId,
                stage: dealForm.stage,
                expectedValue: dealForm.expectedValue ? parseFloat(dealForm.expectedValue) : null,
                planSelected: dealForm.planSelected || null,
                expectedCloseDate: dealForm.expectedCloseDate || null,
                probability: dealForm.probability ? parseInt(dealForm.probability) : null,
                ownerUserId: user?.id || null,
                actorUserId: user?.id,
              })}
              disabled={createDealMutation.isPending}
              data-testid="button-submit-deal"
            >
              {createDealMutation.isPending ? "Creating..." : "Create Deal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
