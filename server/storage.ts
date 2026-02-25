import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq, and, or, ilike, desc, asc, count, sql, inArray } from "drizzle-orm";
import {
  internalUsers,
  leads,
  accounts,
  contacts,
  deals,
  activities,
  tasks,
  provisioning,
  auditLog,
  type InternalUser,
  type InsertInternalUser,
  type Lead,
  type InsertLead,
  type Account,
  type InsertAccount,
  type Contact,
  type InsertContact,
  type Deal,
  type InsertDeal,
  type Activity,
  type InsertActivity,
  type Task,
  type InsertTask,
  type Provisioning,
  type InsertProvisioning,
  type AuditLog,
  type InsertAuditLog,
} from "@shared/schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

export interface IStorage {
  // Internal Users
  getInternalUsers(): Promise<InternalUser[]>;
  getInternalUser(id: string): Promise<InternalUser | undefined>;
  getInternalUserByEmail(email: string): Promise<InternalUser | undefined>;
  createInternalUser(user: InsertInternalUser): Promise<InternalUser>;
  updateInternalUser(id: string, data: Partial<InsertInternalUser>): Promise<InternalUser | undefined>;

  // Leads
  getLeads(filters?: {
    source?: string;
    city?: string;
    ownerId?: string;
    stage?: string;
    slaBreach?: boolean;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ leads: Lead[]; total: number }>;
  getLead(id: string): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: string, data: Partial<InsertLead>): Promise<Lead | undefined>;
  bulkUpdateLeads(ids: string[], data: Partial<InsertLead>): Promise<void>;
  getLeadsByDedupeKey(key: string): Promise<Lead[]>;

  // Accounts
  getAccounts(): Promise<Account[]>;
  getAccount(id: string): Promise<Account | undefined>;
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccount(id: string, data: Partial<InsertAccount>): Promise<Account | undefined>;

  // Contacts
  getContactsByAccount(accountId: string): Promise<Contact[]>;
  createContact(contact: InsertContact): Promise<Contact>;
  updateContact(id: string, data: Partial<InsertContact>): Promise<Contact | undefined>;

  // Deals
  getDeals(filters?: { stage?: string; ownerId?: string; search?: string }): Promise<Deal[]>;
  getDeal(id: string): Promise<Deal | undefined>;
  getDealsByLead(leadId: string): Promise<Deal[]>;
  createDeal(deal: InsertDeal): Promise<Deal>;
  updateDeal(id: string, data: Partial<InsertDeal>): Promise<Deal | undefined>;

  // Activities
  getActivitiesByLead(leadId: string): Promise<Activity[]>;
  getActivitiesByDeal(dealId: string): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;

  // Tasks
  getTasksByLead(leadId: string): Promise<Task[]>;
  getTasksByDeal(dealId: string): Promise<Task[]>;
  getTasksByUser(userId: string): Promise<Task[]>;
  getOverdueTasks(): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, data: Partial<InsertTask>): Promise<Task | undefined>;

  // Provisioning
  getProvisionings(): Promise<Provisioning[]>;
  getProvisioningByDeal(dealId: string): Promise<Provisioning | undefined>;
  createProvisioning(prov: InsertProvisioning): Promise<Provisioning>;
  updateProvisioning(id: string, data: Partial<InsertProvisioning>): Promise<Provisioning | undefined>;

  // Audit Log
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogByEntity(entityType: string, entityId: string): Promise<AuditLog[]>;

  // Reports
  getLeadsCountBySource(startDate?: Date, endDate?: Date): Promise<{ source: string; count: number }[]>;
  getLeadsCountByStage(): Promise<{ stage: string; count: number }[]>;
  getWinRate(): Promise<{ rep: string; won: number; total: number }[]>;
  getDealsRevenuePipeline(): Promise<{ stage: string; value: number }[]>;
}

export class PostgresStorage implements IStorage {
  async getInternalUsers(): Promise<InternalUser[]> {
    return db.select().from(internalUsers).where(eq(internalUsers.isActive, true)).orderBy(asc(internalUsers.fullName));
  }

  async getInternalUser(id: string): Promise<InternalUser | undefined> {
    const result = await db.select().from(internalUsers).where(eq(internalUsers.id, id)).limit(1);
    return result[0];
  }

  async getInternalUserByEmail(email: string): Promise<InternalUser | undefined> {
    const result = await db.select().from(internalUsers).where(eq(internalUsers.email, email)).limit(1);
    return result[0];
  }

  async createInternalUser(user: InsertInternalUser): Promise<InternalUser> {
    const result = await db.insert(internalUsers).values(user).returning();
    return result[0];
  }

  async updateInternalUser(id: string, data: Partial<InsertInternalUser>): Promise<InternalUser | undefined> {
    const result = await db.update(internalUsers).set(data).where(eq(internalUsers.id, id)).returning();
    return result[0];
  }

  async getLeads(filters: {
    source?: string;
    city?: string;
    ownerId?: string;
    stage?: string;
    slaBreach?: boolean;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<{ leads: Lead[]; total: number }> {
    const { source, city, ownerId, stage, slaBreach, search, page = 1, pageSize = 20 } = filters;
    const conditions = [];

    if (source) conditions.push(eq(leads.source, source));
    if (city) conditions.push(ilike(leads.city, `%${city}%`));
    if (ownerId) conditions.push(eq(leads.ownerUserId, ownerId));
    if (stage) conditions.push(eq(leads.stage, stage));
    if (slaBreach !== undefined) conditions.push(eq(leads.slaBreach, slaBreach));
    if (search) {
      conditions.push(
        or(
          ilike(leads.clinicName, `%${search}%`),
          ilike(leads.email, `%${search}%`),
          ilike(leads.phone, `%${search}%`),
          ilike(leads.city, `%${search}%`)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalResult, leadsResult] = await Promise.all([
      db.select({ count: count() }).from(leads).where(whereClause),
      db.select().from(leads)
        .where(whereClause)
        .orderBy(desc(leads.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
    ]);

    return { leads: leadsResult, total: Number(totalResult[0]?.count ?? 0) };
  }

  async getLead(id: string): Promise<Lead | undefined> {
    const result = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
    return result[0];
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const result = await db.insert(leads).values(lead).returning();
    return result[0];
  }

  async updateLead(id: string, data: Partial<InsertLead>): Promise<Lead | undefined> {
    const result = await db.update(leads)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return result[0];
  }

  async bulkUpdateLeads(ids: string[], data: Partial<InsertLead>): Promise<void> {
    await db.update(leads).set({ ...data, updatedAt: new Date() }).where(inArray(leads.id, ids));
  }

  async getLeadsByDedupeKey(key: string): Promise<Lead[]> {
    return db.select().from(leads).where(eq(leads.dedupeKey, key));
  }

  async getAccounts(): Promise<Account[]> {
    return db.select().from(accounts).orderBy(asc(accounts.name));
  }

  async getAccount(id: string): Promise<Account | undefined> {
    const result = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);
    return result[0];
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const result = await db.insert(accounts).values(account).returning();
    return result[0];
  }

  async updateAccount(id: string, data: Partial<InsertAccount>): Promise<Account | undefined> {
    const result = await db.update(accounts).set(data).where(eq(accounts.id, id)).returning();
    return result[0];
  }

  async getContactsByAccount(accountId: string): Promise<Contact[]> {
    return db.select().from(contacts).where(eq(contacts.accountId, accountId));
  }

  async createContact(contact: InsertContact): Promise<Contact> {
    const result = await db.insert(contacts).values(contact).returning();
    return result[0];
  }

  async updateContact(id: string, data: Partial<InsertContact>): Promise<Contact | undefined> {
    const result = await db.update(contacts).set(data).where(eq(contacts.id, id)).returning();
    return result[0];
  }

  async getDeals(filters: { stage?: string; ownerId?: string; search?: string } = {}): Promise<Deal[]> {
    const { stage, ownerId, search } = filters;
    const conditions = [];
    if (stage) conditions.push(eq(deals.stage, stage));
    if (ownerId) conditions.push(eq(deals.ownerUserId, ownerId));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    return db.select().from(deals).where(whereClause).orderBy(desc(deals.updatedAt));
  }

  async getDeal(id: string): Promise<Deal | undefined> {
    const result = await db.select().from(deals).where(eq(deals.id, id)).limit(1);
    return result[0];
  }

  async getDealsByLead(leadId: string): Promise<Deal[]> {
    return db.select().from(deals).where(eq(deals.leadId, leadId));
  }

  async createDeal(deal: InsertDeal): Promise<Deal> {
    const result = await db.insert(deals).values(deal).returning();
    return result[0];
  }

  async updateDeal(id: string, data: Partial<InsertDeal>): Promise<Deal | undefined> {
    const result = await db.update(deals)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(deals.id, id))
      .returning();
    return result[0];
  }

  async getActivitiesByLead(leadId: string): Promise<Activity[]> {
    return db.select().from(activities).where(eq(activities.leadId, leadId)).orderBy(desc(activities.createdAt));
  }

  async getActivitiesByDeal(dealId: string): Promise<Activity[]> {
    return db.select().from(activities).where(eq(activities.dealId, dealId)).orderBy(desc(activities.createdAt));
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const result = await db.insert(activities).values(activity).returning();
    return result[0];
  }

  async getTasksByLead(leadId: string): Promise<Task[]> {
    return db.select().from(tasks).where(eq(tasks.leadId, leadId)).orderBy(asc(tasks.dueAt));
  }

  async getTasksByDeal(dealId: string): Promise<Task[]> {
    return db.select().from(tasks).where(eq(tasks.dealId, dealId)).orderBy(asc(tasks.dueAt));
  }

  async getTasksByUser(userId: string): Promise<Task[]> {
    return db.select().from(tasks).where(and(eq(tasks.assignedTo, userId), eq(tasks.status, "open"))).orderBy(asc(tasks.dueAt));
  }

  async getOverdueTasks(): Promise<Task[]> {
    return db.select().from(tasks)
      .where(and(eq(tasks.status, "open"), sql`${tasks.dueAt} < now()`))
      .orderBy(asc(tasks.dueAt));
  }

  async createTask(task: InsertTask): Promise<Task> {
    const result = await db.insert(tasks).values(task).returning();
    return result[0];
  }

  async updateTask(id: string, data: Partial<InsertTask>): Promise<Task | undefined> {
    const result = await db.update(tasks).set(data).where(eq(tasks.id, id)).returning();
    return result[0];
  }

  async getProvisionings(): Promise<Provisioning[]> {
    return db.select().from(provisioning).orderBy(desc(provisioning.createdAt));
  }

  async getProvisioningByDeal(dealId: string): Promise<Provisioning | undefined> {
    const result = await db.select().from(provisioning).where(eq(provisioning.dealId, dealId)).limit(1);
    return result[0];
  }

  async createProvisioning(prov: InsertProvisioning): Promise<Provisioning> {
    const result = await db.insert(provisioning).values(prov).returning();
    return result[0];
  }

  async updateProvisioning(id: string, data: Partial<InsertProvisioning>): Promise<Provisioning | undefined> {
    const result = await db.update(provisioning).set(data).where(eq(provisioning.id, id)).returning();
    return result[0];
  }

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const result = await db.insert(auditLog).values(log).returning();
    return result[0];
  }

  async getAuditLogByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    return db.select().from(auditLog)
      .where(and(eq(auditLog.entityType, entityType), eq(auditLog.entityId, entityId)))
      .orderBy(desc(auditLog.createdAt));
  }

  async getLeadsCountBySource(startDate?: Date, endDate?: Date): Promise<{ source: string; count: number }[]> {
    const result = await db
      .select({ source: leads.source, count: count() })
      .from(leads)
      .groupBy(leads.source);
    return result.map((r) => ({ source: r.source, count: Number(r.count) }));
  }

  async getLeadsCountByStage(): Promise<{ stage: string; count: number }[]> {
    const result = await db.select({ stage: leads.stage, count: count() }).from(leads).groupBy(leads.stage);
    return result.map((r) => ({ stage: r.stage, count: Number(r.count) }));
  }

  async getWinRate(): Promise<{ rep: string; won: number; total: number }[]> {
    const wonDeals = await db
      .select({ ownerUserId: deals.ownerUserId, count: count() })
      .from(deals)
      .where(eq(deals.stage, "Won"))
      .groupBy(deals.ownerUserId);

    const totalDeals = await db
      .select({ ownerUserId: deals.ownerUserId, count: count() })
      .from(deals)
      .groupBy(deals.ownerUserId);

    const reps = await db.select().from(internalUsers);
    const repMap = Object.fromEntries(reps.map((r) => [r.id, r.fullName]));

    return totalDeals.map((t) => ({
      rep: repMap[t.ownerUserId ?? ""] ?? "Unassigned",
      won: Number(wonDeals.find((w) => w.ownerUserId === t.ownerUserId)?.count ?? 0),
      total: Number(t.count),
    }));
  }

  async getDealsRevenuePipeline(): Promise<{ stage: string; value: number }[]> {
    const result = await db
      .select({ stage: deals.stage, value: sql<number>`coalesce(sum(${deals.expectedValue}::numeric), 0)` })
      .from(deals)
      .groupBy(deals.stage);
    return result.map((r) => ({ stage: r.stage, value: Number(r.value) }));
  }
}

export const storage = new PostgresStorage();
