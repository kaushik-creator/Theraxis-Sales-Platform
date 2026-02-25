import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import {
  insertLeadSchema,
  insertDealSchema,
  insertActivitySchema,
  insertTaskSchema,
  insertContactSchema,
  insertAccountSchema,
  insertProvisioningSchema,
  insertInternalUserSchema,
} from "@shared/schema";

function asyncHandler(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response) => {
    fn(req, res).catch((err) => {
      console.error(err);
      res.status(500).json({ error: "Internal server error" });
    });
  };
}

function qs(val: string | string[] | undefined): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // ─── Internal Users ───────────────────────────────────────────────
  app.get("/api/internal/users", asyncHandler(async (req, res) => {
    const users = await storage.getInternalUsers();
    res.json(users);
  }));

  app.get("/api/internal/users/:id", asyncHandler(async (req, res) => {
    const user = await storage.getInternalUser(req.params.id);
    if (!user) return void res.status(404).json({ error: "User not found" });
    res.json(user);
  }));

  app.post("/api/internal/users", asyncHandler(async (req, res) => {
    const parsed = insertInternalUserSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: parsed.error.flatten() });
    const user = await storage.createInternalUser(parsed.data);
    res.status(201).json(user);
  }));

  app.patch("/api/internal/users/:id", asyncHandler(async (req, res) => {
    const user = await storage.updateInternalUser(req.params.id, req.body);
    if (!user) return void res.status(404).json({ error: "User not found" });
    res.json(user);
  }));

  // ─── Leads ───────────────────────────────────────────────────────
  app.get("/api/internal/leads", asyncHandler(async (req, res) => {
    const source = qs(req.query.source);
    const city = qs(req.query.city);
    const owner = qs(req.query.owner);
    const stage = qs(req.query.stage);
    const slaBreach = qs(req.query.slaBreach);
    const search = qs(req.query.search);
    const page = qs(req.query.page);
    const pageSize = qs(req.query.pageSize);
    const result = await storage.getLeads({
      source,
      city,
      ownerId: owner,
      stage,
      slaBreach: slaBreach === "true" ? true : slaBreach === "false" ? false : undefined,
      search,
      page: page ? parseInt(page) : 1,
      pageSize: pageSize ? parseInt(pageSize) : 20,
    });
    res.json(result);
  }));

  app.get("/api/internal/leads/:id", asyncHandler(async (req, res) => {
    const lead = await storage.getLead(req.params.id);
    if (!lead) return void res.status(404).json({ error: "Lead not found" });
    res.json(lead);
  }));

  app.post("/api/internal/leads", asyncHandler(async (req, res) => {
    const parsed = insertLeadSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: parsed.error.flatten() });
    const lead = await storage.createLead(parsed.data);
    await storage.createAuditLog({
      entityType: "lead",
      entityId: lead.id,
      action: "created",
      metadata: { source: lead.source },
      actorUserId: req.body.actorUserId || lead.ownerUserId || "00000000-0000-0000-0000-000000000000",
    });
    res.status(201).json(lead);
  }));

  app.patch("/api/internal/leads/:id", asyncHandler(async (req, res) => {
    const existing = await storage.getLead(req.params.id);
    if (!existing) return void res.status(404).json({ error: "Lead not found" });
    const lead = await storage.updateLead(req.params.id, req.body);
    if (req.body.stage && req.body.stage !== existing.stage) {
      await storage.createAuditLog({
        entityType: "lead",
        entityId: req.params.id,
        action: "stage_changed",
        metadata: { from: existing.stage, to: req.body.stage },
        actorUserId: req.body.actorUserId || "00000000-0000-0000-0000-000000000000",
      });
    }
    res.json(lead);
  }));

  app.post("/api/internal/leads/bulk", asyncHandler(async (req, res) => {
    const { ids, data } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return void res.status(400).json({ error: "ids required" });
    await storage.bulkUpdateLeads(ids, data);
    res.json({ updated: ids.length });
  }));

  // Webhook endpoint for website lead ingestion
  app.post("/api/internal/leads/webhook", asyncHandler(async (req, res) => {
    const payload = req.body;
    const dedupeKey = `${(payload.email || "").toLowerCase()}_${(payload.phone || "").replace(/\D/g, "")}`;
    const existing = await storage.getLeadsByDedupeKey(dedupeKey);
    if (existing.length > 0) {
      return void res.json({ status: "duplicate", leadId: existing[0].id });
    }
    const lead = await storage.createLead({
      source: "website",
      clinicName: payload.clinic_name || payload.clinicName || "Unknown",
      city: payload.city || "Unknown",
      email: payload.email,
      phone: payload.phone,
      website: payload.website,
      interest: payload.interest,
      therapistsRange: payload.therapists_range,
      studentsRange: payload.students_range,
      rawPayload: payload,
      dedupeKey,
      stage: "New",
    });
    res.status(201).json({ status: "created", leadId: lead.id });
  }));

  // ─── Accounts ─────────────────────────────────────────────────────
  app.get("/api/internal/accounts", asyncHandler(async (req, res) => {
    const allAccounts = await storage.getAccounts();
    res.json(allAccounts);
  }));

  app.get("/api/internal/accounts/:id", asyncHandler(async (req, res) => {
    const account = await storage.getAccount(req.params.id);
    if (!account) return void res.status(404).json({ error: "Account not found" });
    res.json(account);
  }));

  app.post("/api/internal/accounts", asyncHandler(async (req, res) => {
    const parsed = insertAccountSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: parsed.error.flatten() });
    const account = await storage.createAccount(parsed.data);
    res.status(201).json(account);
  }));

  app.patch("/api/internal/accounts/:id", asyncHandler(async (req, res) => {
    const account = await storage.updateAccount(req.params.id, req.body);
    if (!account) return void res.status(404).json({ error: "Account not found" });
    res.json(account);
  }));

  // ─── Contacts ─────────────────────────────────────────────────────
  app.get("/api/internal/accounts/:accountId/contacts", asyncHandler(async (req, res) => {
    const result = await storage.getContactsByAccount(req.params.accountId);
    res.json(result);
  }));

  app.post("/api/internal/contacts", asyncHandler(async (req, res) => {
    const parsed = insertContactSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: parsed.error.flatten() });
    const contact = await storage.createContact(parsed.data);
    res.status(201).json(contact);
  }));

  // ─── Deals ────────────────────────────────────────────────────────
  app.get("/api/internal/deals", asyncHandler(async (req, res) => {
    const result = await storage.getDeals({
      stage: qs(req.query.stage),
      ownerId: qs(req.query.owner),
      search: qs(req.query.search),
    });
    res.json(result);
  }));

  app.get("/api/internal/deals/:id", asyncHandler(async (req, res) => {
    const deal = await storage.getDeal(req.params.id);
    if (!deal) return void res.status(404).json({ error: "Deal not found" });
    res.json(deal);
  }));

  app.get("/api/internal/leads/:leadId/deals", asyncHandler(async (req, res) => {
    const result = await storage.getDealsByLead(req.params.leadId);
    res.json(result);
  }));

  app.post("/api/internal/deals", asyncHandler(async (req, res) => {
    const parsed = insertDealSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: parsed.error.flatten() });
    const deal = await storage.createDeal(parsed.data);
    await storage.createAuditLog({
      entityType: "deal",
      entityId: deal.id,
      action: "created",
      metadata: {},
      actorUserId: req.body.actorUserId || "00000000-0000-0000-0000-000000000000",
    });
    res.status(201).json(deal);
  }));

  app.patch("/api/internal/deals/:id", asyncHandler(async (req, res) => {
    const existing = await storage.getDeal(req.params.id);
    if (!existing) return void res.status(404).json({ error: "Deal not found" });
    const deal = await storage.updateDeal(req.params.id, req.body);
    if (req.body.stage && req.body.stage !== existing.stage) {
      await storage.createAuditLog({
        entityType: "deal",
        entityId: req.params.id,
        action: "stage_changed",
        metadata: { from: existing.stage, to: req.body.stage },
        actorUserId: req.body.actorUserId || "00000000-0000-0000-0000-000000000000",
      });
    }
    res.json(deal);
  }));

  // ─── Activities ───────────────────────────────────────────────────
  app.get("/api/internal/leads/:leadId/activities", asyncHandler(async (req, res) => {
    const result = await storage.getActivitiesByLead(req.params.leadId);
    res.json(result);
  }));

  app.get("/api/internal/deals/:dealId/activities", asyncHandler(async (req, res) => {
    const result = await storage.getActivitiesByDeal(req.params.dealId);
    res.json(result);
  }));

  app.post("/api/internal/activities", asyncHandler(async (req, res) => {
    const parsed = insertActivitySchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: parsed.error.flatten() });
    const activity = await storage.createActivity(parsed.data);
    res.status(201).json(activity);
  }));

  // ─── Tasks ────────────────────────────────────────────────────────
  app.get("/api/internal/leads/:leadId/tasks", asyncHandler(async (req, res) => {
    const result = await storage.getTasksByLead(req.params.leadId);
    res.json(result);
  }));

  app.get("/api/internal/deals/:dealId/tasks", asyncHandler(async (req, res) => {
    const result = await storage.getTasksByDeal(req.params.dealId);
    res.json(result);
  }));

  app.get("/api/internal/tasks/overdue", asyncHandler(async (req, res) => {
    const result = await storage.getOverdueTasks();
    res.json(result);
  }));

  app.post("/api/internal/tasks", asyncHandler(async (req, res) => {
    const parsed = insertTaskSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: parsed.error.flatten() });
    const task = await storage.createTask(parsed.data);
    res.status(201).json(task);
  }));

  app.patch("/api/internal/tasks/:id", asyncHandler(async (req, res) => {
    const task = await storage.updateTask(req.params.id, req.body);
    if (!task) return void res.status(404).json({ error: "Task not found" });
    res.json(task);
  }));

  // ─── Provisioning ─────────────────────────────────────────────────
  app.get("/api/internal/provisioning", asyncHandler(async (req, res) => {
    const result = await storage.getProvisionings();
    res.json(result);
  }));

  app.get("/api/internal/deals/:dealId/provisioning", asyncHandler(async (req, res) => {
    const result = await storage.getProvisioningByDeal(req.params.dealId);
    res.json(result || null);
  }));

  app.post("/api/internal/provisioning/convert", asyncHandler(async (req, res) => {
    const { dealId, tenantName, centerName, city, ownerAdminEmail, planSelected, actorUserId } = req.body;

    if (!dealId || !tenantName || !centerName || !city || !ownerAdminEmail) {
      return void res.status(400).json({ error: "Missing required provisioning fields" });
    }

    const deal = await storage.getDeal(dealId);
    if (!deal) return void res.status(404).json({ error: "Deal not found" });
    if (deal.stage !== "Won") return void res.status(400).json({ error: "Deal must be in Won stage" });

    const prov = await storage.createProvisioning({
      dealId,
      tenantName,
      centerName,
      city,
      ownerAdminEmail,
      planSelected: planSelected || deal.planSelected,
      status: "pending",
      createdBy: actorUserId || "00000000-0000-0000-0000-000000000000",
    });

    try {
      await storage.updateProvisioning(prov.id, { status: "created" });
      await storage.updateProvisioning(prov.id, { status: "invite_sent" });
      await storage.createAuditLog({
        entityType: "provisioning",
        entityId: prov.id,
        action: "provisioning_completed",
        metadata: { dealId, tenantName, centerName, ownerAdminEmail },
        actorUserId: actorUserId || "00000000-0000-0000-0000-000000000000",
      });
      const finalProv = await storage.getProvisioningByDeal(dealId);
      res.status(201).json(finalProv);
    } catch (err: any) {
      await storage.updateProvisioning(prov.id, { status: "failed", error: err.message });
      res.status(500).json({ error: "Provisioning failed", details: err.message });
    }
  }));

  // ─── Reports ──────────────────────────────────────────────────────
  app.get("/api/internal/reports/leads-by-source", asyncHandler(async (req, res) => {
    const result = await storage.getLeadsCountBySource();
    res.json(result);
  }));

  app.get("/api/internal/reports/leads-by-stage", asyncHandler(async (req, res) => {
    const result = await storage.getLeadsCountByStage();
    res.json(result);
  }));

  app.get("/api/internal/reports/win-rate", asyncHandler(async (req, res) => {
    const result = await storage.getWinRate();
    res.json(result);
  }));

  app.get("/api/internal/reports/revenue-pipeline", asyncHandler(async (req, res) => {
    const result = await storage.getDealsRevenuePipeline();
    res.json(result);
  }));

  // ─── Audit Log ────────────────────────────────────────────────────
  app.get("/api/internal/audit/:entityType/:entityId", asyncHandler(async (req, res) => {
    const result = await storage.getAuditLogByEntity(req.params.entityType, req.params.entityId);
    res.json(result);
  }));

  return httpServer;
}
