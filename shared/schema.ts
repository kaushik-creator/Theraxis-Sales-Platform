import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  uuid,
  boolean,
  numeric,
  integer,
  date,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const LEAD_STAGES = [
  "New",
  "Contacted",
  "Qualified",
  "Demo Scheduled",
  "Demo Completed",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
] as const;

export const LEAD_SOURCES = [
  "website",
  "partner",
  "directory",
  "manual",
  "import",
  "ads",
] as const;

export const INTERNAL_ROLES = [
  "internal_admin",
  "sales_manager",
  "sales_rep",
  "ops",
  "finance",
  "support_internal",
] as const;

export const ACTIVITY_TYPES = [
  "call",
  "whatsapp",
  "email",
  "meeting",
  "demo",
  "note",
] as const;

export const TASK_STATUSES = ["open", "done", "canceled"] as const;

export const PROVISIONING_STATUSES = [
  "pending",
  "created",
  "invite_sent",
  "failed",
] as const;

export const internalUsers = pgTable("internal_users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("sales_rep"),
  teamId: uuid("team_id"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    source: text("source").notNull().default("manual"),
    sourceDetail: text("source_detail"),
    clinicName: text("clinic_name").notNull(),
    city: text("city").notNull(),
    phone: text("phone"),
    email: text("email"),
    website: text("website"),
    interest: text("interest"),
    therapistsRange: text("therapists_range"),
    studentsRange: text("students_range"),
    multiLocation: boolean("multi_location").notNull().default(false),
    stage: text("stage").notNull().default("New"),
    ownerUserId: uuid("owner_user_id"),
    notes: text("notes"),
    rawPayload: jsonb("raw_payload"),
    dedupeKey: text("dedupe_key"),
    slaBreach: boolean("sla_breach").notNull().default(false),
    createdAt: timestamp("created_at").notNull().default(sql`now()`),
    updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  },
  (t) => [
    index("leads_phone_idx").on(t.phone),
    index("leads_email_idx").on(t.email),
    index("leads_city_idx").on(t.city),
    index("leads_stage_idx").on(t.stage),
    index("leads_owner_idx").on(t.ownerUserId),
  ]
);

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  primaryCity: text("primary_city"),
  website: text("website"),
  isChain: boolean("is_chain").notNull().default(false),
  ownerUserId: uuid("owner_user_id"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const contacts = pgTable("contacts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  accountId: uuid("account_id").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role"),
  phone: text("phone"),
  email: text("email"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const deals = pgTable("deals", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: uuid("lead_id").notNull(),
  accountId: uuid("account_id"),
  stage: text("stage").notNull().default("New"),
  expectedValue: numeric("expected_value"),
  planSelected: text("plan_selected"),
  expectedCloseDate: date("expected_close_date"),
  probability: integer("probability"),
  ownerUserId: uuid("owner_user_id"),
  lostReason: text("lost_reason"),
  competitor: text("competitor"),
  proposalContent: text("proposal_content"),
  proposalUpdatedAt: timestamp("proposal_updated_at"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: uuid("lead_id"),
  dealId: uuid("deal_id"),
  type: text("type").notNull(),
  summary: text("summary").notNull(),
  createdBy: uuid("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: uuid("lead_id"),
  dealId: uuid("deal_id"),
  title: text("title").notNull(),
  dueAt: timestamp("due_at").notNull(),
  assignedTo: uuid("assigned_to").notNull(),
  status: text("status").notNull().default("open"),
  createdBy: uuid("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const provisioning = pgTable("provisioning", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  dealId: uuid("deal_id").notNull(),
  tenantName: text("tenant_name").notNull(),
  centerName: text("center_name").notNull(),
  city: text("city").notNull(),
  tenantId: uuid("tenant_id"),
  ownerAdminEmail: text("owner_admin_email").notNull(),
  planSelected: text("plan_selected"),
  status: text("status").notNull().default("pending"),
  error: text("error"),
  createdBy: uuid("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id").notNull(),
  action: text("action").notNull(),
  metadata: jsonb("metadata"),
  actorUserId: uuid("actor_user_id").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertInternalUserSchema = createInsertSchema(internalUsers).omit({
  id: true,
  createdAt: true,
});
export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertAccountSchema = createInsertSchema(accounts).omit({
  id: true,
  createdAt: true,
});
export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
});
export const insertDealSchema = createInsertSchema(deals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  createdAt: true,
});
export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
});
export const insertProvisioningSchema = createInsertSchema(provisioning).omit({
  id: true,
  createdAt: true,
});
export const insertAuditLogSchema = createInsertSchema(auditLog).omit({
  id: true,
  createdAt: true,
});

export type InternalUser = typeof internalUsers.$inferSelect;
export type InsertInternalUser = z.infer<typeof insertInternalUserSchema>;

export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;

export type Account = typeof accounts.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;

export type Contact = typeof contacts.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;

export type Deal = typeof deals.$inferSelect;
export type InsertDeal = z.infer<typeof insertDealSchema>;

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type Provisioning = typeof provisioning.$inferSelect;
export type InsertProvisioning = z.infer<typeof insertProvisioningSchema>;

export type AuditLog = typeof auditLog.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

export type User = InternalUser;
export type InsertUser = InsertInternalUser;
export const users = internalUsers;
export const insertUserSchema = insertInternalUserSchema;
