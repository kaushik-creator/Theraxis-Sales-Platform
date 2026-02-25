import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Shield, Users, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { fetchUsers, INTERNAL_ROLES } from "@/lib/api";
import { apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { InternalUser } from "@/lib/api";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const ROLE_BADGE_COLORS: Record<string, string> = {
  internal_admin: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  sales_manager: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  sales_rep: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  ops: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  finance: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  support_internal: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export default function SettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user: currentUser, setCurrentUser } = useCurrentUser();
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({ fullName: "", email: "", role: "sales_rep" });

  const { data: users = [], isLoading } = useQuery<InternalUser[]>({
    queryKey: ["/api/internal/users"],
    queryFn: fetchUsers,
  });

  const createUserMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/internal/users", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/users"] });
      setShowAddUser(false);
      setNewUser({ fullName: "", email: "", role: "sales_rep" });
      toast({ title: "Team member added" });
    },
    onError: () => toast({ title: "Failed to add user", variant: "destructive" }),
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest("PATCH", `/api/internal/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/internal/users"] });
      toast({ title: "User updated" });
    },
  });

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-background">
        <h1 className="text-xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage team members and platform configuration</p>
      </div>

      <div className="flex-1 p-6 space-y-6 max-w-4xl">
        {/* Current User (session switcher) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Shield className="w-4 h-4" /> Active Session
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground mb-3">
              Switch your active identity to simulate different roles in the platform.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {users.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setCurrentUser(u.id)}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-md border text-left transition-colors hover-elevate",
                    currentUser?.id === u.id
                      ? "border-primary bg-accent"
                      : "border-card-border bg-card"
                  )}
                  data-testid={`button-switch-user-${u.id}`}
                >
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="text-xs">
                      {u.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">{u.fullName}</p>
                      {currentUser?.id === u.id && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                  </div>
                  <span className={cn(
                    "text-xs px-1.5 py-0.5 rounded flex-shrink-0",
                    ROLE_BADGE_COLORS[u.role] || "bg-muted text-muted-foreground"
                  )}>
                    {u.role.replace(/_/g, " ")}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Team Members */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" /> Team Members
                <Badge variant="secondary">{users.length}</Badge>
              </div>
              <Button size="sm" onClick={() => setShowAddUser(true)} data-testid="button-add-user">
                <UserPlus className="w-3 h-3 mr-1" /> Add Member
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between p-3 rounded-md border border-card-border bg-card"
                    data-testid={`row-user-${u.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9">
                        <AvatarFallback className="text-xs font-medium">
                          {u.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.fullName}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Select
                        value={u.role}
                        onValueChange={(role) => updateUserMutation.mutate({ id: u.id, data: { role } })}
                      >
                        <SelectTrigger className="w-[150px] h-8 text-xs" data-testid={`select-user-role-${u.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {INTERNAL_ROLES.map((r) => (
                            <SelectItem key={r} value={r} className="text-xs capitalize">
                              {r.replace(/_/g, " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <span className={cn(
                        "text-xs px-2 py-0.5 rounded",
                        u.isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-muted text-muted-foreground"
                      )}>
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add User Dialog */}
      <Dialog open={showAddUser} onOpenChange={setShowAddUser}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Team Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input
                value={newUser.fullName}
                onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                placeholder="Jane Doe"
                data-testid="input-user-name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email *</Label>
              <Input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="jane@theraxis.com"
                data-testid="input-user-email"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={newUser.role} onValueChange={(v) => setNewUser({ ...newUser, role: v })}>
                <SelectTrigger data-testid="select-user-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INTERNAL_ROLES.map((r) => (
                    <SelectItem key={r} value={r} className="capitalize">{r.replace(/_/g, " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddUser(false)}>Cancel</Button>
            <Button
              onClick={() => createUserMutation.mutate(newUser)}
              disabled={!newUser.fullName || !newUser.email || createUserMutation.isPending}
              data-testid="button-submit-user"
            >
              {createUserMutation.isPending ? "Adding..." : "Add Member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
