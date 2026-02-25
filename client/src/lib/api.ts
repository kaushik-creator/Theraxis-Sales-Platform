import { apiRequest } from "./queryClient";
import type {
  Lead, InsertLead, Deal, InsertDeal, Activity, InsertActivity,
  Task, InsertTask, InternalUser, InsertInternalUser,
  Account, InsertAccount, Contact, InsertContact,
  Provisioning, InsertProvisioning,
} from "@shared/schema";

export type { Lead, Deal, Activity, Task, InternalUser, Account, Contact, Provisioning };

export const LEAD_STAGES = [
  "New", "Contacted", "Qualified", "Demo Scheduled", "Demo Completed",
  "Proposal Sent", "Negotiation", "Won", "Lost",
] as const;

export const LEAD_SOURCES = ["website", "partner", "directory", "manual", "import", "ads"] as const;
export const ACTIVITY_TYPES = ["call", "whatsapp", "email", "meeting", "demo", "note"] as const;
export const INTERNAL_ROLES = ["internal_admin", "sales_manager", "sales_rep", "ops", "finance", "support_internal"] as const;

export const STAGE_COLORS: Record<string, string> = {
  "New": "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  "Contacted": "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  "Qualified": "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  "Demo Scheduled": "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  "Demo Completed": "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
  "Proposal Sent": "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  "Negotiation": "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  "Won": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  "Lost": "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export const SOURCE_COLORS: Record<string, string> = {
  website: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  partner: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  directory: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  manual: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  import: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  ads: "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300",
};

export const ACTIVITY_ICONS: Record<string, string> = {
  call: "phone",
  whatsapp: "message-circle",
  email: "mail",
  meeting: "users",
  demo: "monitor",
  note: "file-text",
};

// API functions
export async function fetchUsers(): Promise<InternalUser[]> {
  const res = await fetch("/api/internal/users");
  return res.json();
}

export async function fetchLeads(params: Record<string, string | number | undefined> = {}): Promise<{ leads: Lead[]; total: number }> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") query.set(k, String(v)); });
  const res = await fetch(`/api/internal/leads?${query}`);
  return res.json();
}

export async function fetchLead(id: string): Promise<Lead> {
  const res = await fetch(`/api/internal/leads/${id}`);
  return res.json();
}

export async function fetchDeals(params: Record<string, string | undefined> = {}): Promise<Deal[]> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) query.set(k, v); });
  const res = await fetch(`/api/internal/deals?${query}`);
  return res.json();
}

export async function fetchDeal(id: string): Promise<Deal> {
  const res = await fetch(`/api/internal/deals/${id}`);
  return res.json();
}

export async function fetchLeadDeals(leadId: string): Promise<Deal[]> {
  const res = await fetch(`/api/internal/leads/${leadId}/deals`);
  return res.json();
}

export async function fetchLeadActivities(leadId: string): Promise<Activity[]> {
  const res = await fetch(`/api/internal/leads/${leadId}/activities`);
  return res.json();
}

export async function fetchDealActivities(dealId: string): Promise<Activity[]> {
  const res = await fetch(`/api/internal/deals/${dealId}/activities`);
  return res.json();
}

export async function fetchLeadTasks(leadId: string): Promise<Task[]> {
  const res = await fetch(`/api/internal/leads/${leadId}/tasks`);
  return res.json();
}

export async function fetchDealTasks(dealId: string): Promise<Task[]> {
  const res = await fetch(`/api/internal/deals/${dealId}/tasks`);
  return res.json();
}

export async function fetchProvisioning(): Promise<Provisioning[]> {
  const res = await fetch("/api/internal/provisioning");
  return res.json();
}

export async function fetchDealProvisioning(dealId: string): Promise<Provisioning | null> {
  const res = await fetch(`/api/internal/deals/${dealId}/provisioning`);
  return res.json();
}

export async function fetchReportLeadsBySource(): Promise<{ source: string; count: number }[]> {
  const res = await fetch("/api/internal/reports/leads-by-source");
  return res.json();
}

export async function fetchReportLeadsByStage(): Promise<{ stage: string; count: number }[]> {
  const res = await fetch("/api/internal/reports/leads-by-stage");
  return res.json();
}

export async function fetchReportWinRate(): Promise<{ rep: string; won: number; total: number }[]> {
  const res = await fetch("/api/internal/reports/win-rate");
  return res.json();
}

export async function fetchReportRevenuePipeline(): Promise<{ stage: string; value: number }[]> {
  const res = await fetch("/api/internal/reports/revenue-pipeline");
  return res.json();
}

export async function fetchAccounts(): Promise<Account[]> {
  const res = await fetch("/api/internal/accounts");
  return res.json();
}
