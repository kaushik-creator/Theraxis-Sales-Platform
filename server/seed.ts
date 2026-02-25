import { storage } from "./storage";

export async function seedDatabase() {
  // Check if already seeded
  const existing = await storage.getInternalUsers();
  if (existing.length > 0) return;

  console.log("Seeding database...");

  // Create internal users
  const adminUser = await storage.createInternalUser({
    email: "sarah.chen@theraxis.com",
    fullName: "Sarah Chen",
    role: "internal_admin",
    isActive: true,
  });

  const managerUser = await storage.createInternalUser({
    email: "james.okafor@theraxis.com",
    fullName: "James Okafor",
    role: "sales_manager",
    isActive: true,
  });

  const rep1 = await storage.createInternalUser({
    email: "priya.sharma@theraxis.com",
    fullName: "Priya Sharma",
    role: "sales_rep",
    isActive: true,
  });

  const rep2 = await storage.createInternalUser({
    email: "daniel.rivera@theraxis.com",
    fullName: "Daniel Rivera",
    role: "sales_rep",
    isActive: true,
  });

  const opsUser = await storage.createInternalUser({
    email: "nina.walsh@theraxis.com",
    fullName: "Nina Walsh",
    role: "ops",
    isActive: true,
  });

  // Create leads
  const lead1 = await storage.createLead({
    source: "website",
    clinicName: "Sunrise Wellness Clinic",
    city: "Austin",
    email: "info@sunrisewellness.com",
    phone: "+1 512 555 0101",
    website: "https://sunrisewellness.com",
    interest: "Appointment scheduling and billing",
    therapistsRange: "5-10",
    stage: "Qualified",
    ownerUserId: rep1.id,
    multiLocation: false,
    dedupeKey: "info@sunrisewellness.com_15125550101",
  });

  const lead2 = await storage.createLead({
    source: "ads",
    clinicName: "Harmony Mind Center",
    city: "Denver",
    email: "admin@harmonymind.co",
    phone: "+1 303 555 0202",
    interest: "Multi-location management",
    therapistsRange: "20-50",
    stage: "Demo Scheduled",
    ownerUserId: rep2.id,
    multiLocation: true,
    dedupeKey: "admin@harmonymind.co_13035550202",
  });

  const lead3 = await storage.createLead({
    source: "partner",
    clinicName: "Peak Performance Therapy",
    city: "Seattle",
    email: "hello@peakperf.io",
    phone: "+1 206 555 0303",
    interest: "Student management and progress tracking",
    therapistsRange: "10-20",
    studentsRange: "100-300",
    stage: "Proposal Sent",
    ownerUserId: rep1.id,
    multiLocation: false,
    dedupeKey: "hello@peakperf.io_12065550303",
  });

  const lead4 = await storage.createLead({
    source: "manual",
    clinicName: "Mindful Horizons Group",
    city: "Chicago",
    email: "contact@mindfulhorizons.com",
    phone: "+1 312 555 0404",
    interest: "Full platform suite",
    therapistsRange: "50+",
    stage: "Won",
    ownerUserId: rep2.id,
    multiLocation: true,
    dedupeKey: "contact@mindfulhorizons.com_13125550404",
  });

  const lead5 = await storage.createLead({
    source: "directory",
    clinicName: "Tranquil Path Counseling",
    city: "Miami",
    email: "office@tranquilpath.com",
    phone: "+1 305 555 0505",
    stage: "New",
    dedupeKey: "office@tranquilpath.com_13055550505",
  });

  const lead6 = await storage.createLead({
    source: "website",
    clinicName: "Coastal Recovery Center",
    city: "San Diego",
    email: "info@coastalrecovery.com",
    phone: "+1 619 555 0606",
    interest: "Insurance billing integration",
    therapistsRange: "10-20",
    stage: "Contacted",
    ownerUserId: rep1.id,
    dedupeKey: "info@coastalrecovery.com_16195550606",
  });

  const lead7 = await storage.createLead({
    source: "ads",
    clinicName: "BlueSky Mental Health",
    city: "Boston",
    email: "care@bluesky-mh.org",
    phone: "+1 617 555 0707",
    interest: "Telehealth platform",
    therapistsRange: "5-10",
    stage: "Demo Completed",
    ownerUserId: rep2.id,
    dedupeKey: "care@bluesky-mh.org_16175550707",
  });

  const lead8 = await storage.createLead({
    source: "website",
    clinicName: "Bright Futures Therapy",
    city: "Phoenix",
    email: "info@brightfutures-az.com",
    phone: "+1 480 555 0808",
    stage: "Lost",
    ownerUserId: rep1.id,
    dedupeKey: "info@brightfutures-az.com_14805550808",
  });

  // Create deals
  const deal1 = await storage.createDeal({
    leadId: lead3.id,
    stage: "Proposal Sent",
    expectedValue: "28000",
    planSelected: "Pro Plan",
    expectedCloseDate: "2026-03-15",
    probability: 65,
    ownerUserId: rep1.id,
  });

  const deal2 = await storage.createDeal({
    leadId: lead4.id,
    stage: "Won",
    expectedValue: "85000",
    planSelected: "Enterprise Plan",
    expectedCloseDate: "2026-02-20",
    probability: 100,
    ownerUserId: rep2.id,
    proposalContent: `PROPOSAL FOR MINDFUL HORIZONS GROUP
====================================

Dear Mindful Horizons Team,

We are delighted to present this proposal for the Enterprise Plan.

SCOPE OF SERVICES
- Full platform suite with unlimited users
- Multi-location management (up to 20 locations)
- Dedicated onboarding specialist
- 24/7 priority support
- Custom integrations

INVESTMENT
Annual contract: $85,000/year
Month-to-month: $7,800/month

NEXT STEPS
1. Review and sign contract
2. Schedule kickoff call
3. Begin data migration

Thank you for considering Theraxis.`,
  });

  const deal3 = await storage.createDeal({
    leadId: lead2.id,
    stage: "Demo Scheduled",
    expectedValue: "42000",
    planSelected: "Growth Plan",
    expectedCloseDate: "2026-04-01",
    probability: 40,
    ownerUserId: rep2.id,
  });

  const deal4 = await storage.createDeal({
    leadId: lead7.id,
    stage: "Demo Completed",
    expectedValue: "18000",
    planSelected: "Starter Plan",
    expectedCloseDate: "2026-03-30",
    probability: 55,
    ownerUserId: rep2.id,
  });

  const deal5 = await storage.createDeal({
    leadId: lead1.id,
    stage: "Qualified",
    expectedValue: "24000",
    planSelected: "Pro Plan",
    expectedCloseDate: "2026-04-15",
    probability: 35,
    ownerUserId: rep1.id,
  });

  // Create activities
  await storage.createActivity({
    leadId: lead1.id,
    type: "call",
    summary: "Initial discovery call. Clinic has 8 therapists, looking to streamline scheduling and reduce no-shows. Very interested in automated reminders.",
    createdBy: rep1.id,
  });

  await storage.createActivity({
    leadId: lead1.id,
    type: "email",
    summary: "Sent product overview deck and pricing sheet. Follow-up call scheduled for next week.",
    createdBy: rep1.id,
  });

  await storage.createActivity({
    leadId: lead3.id,
    type: "demo",
    summary: "Conducted full product demo via video call. Client was impressed with the multi-therapist scheduling and billing features. Requested custom proposal.",
    createdBy: rep1.id,
  });

  await storage.createActivity({
    leadId: lead4.id,
    type: "meeting",
    summary: "In-person meeting with CEO and operations team. Discussed enterprise rollout plan across 12 locations. Very positive outcome.",
    createdBy: rep2.id,
  });

  await storage.createActivity({
    dealId: deal2.id,
    type: "note",
    summary: "Contract signed by both parties. Starting onboarding process next week. Main contact: Michael Torres, CEO.",
    createdBy: adminUser.id,
  });

  await storage.createActivity({
    leadId: lead2.id,
    type: "whatsapp",
    summary: "Quick check-in via WhatsApp. Confirmed demo scheduled for March 5th at 2PM MST. They have 3 decision-makers attending.",
    createdBy: rep2.id,
  });

  // Create tasks
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const overdue = new Date();
  overdue.setDate(overdue.getDate() - 2);

  await storage.createTask({
    leadId: lead2.id,
    title: "Send demo confirmation and Zoom link",
    dueAt: tomorrow,
    assignedTo: rep2.id,
    createdBy: rep2.id,
    status: "open",
  });

  await storage.createTask({
    leadId: lead6.id,
    title: "Follow up on initial inquiry",
    dueAt: overdue,
    assignedTo: rep1.id,
    createdBy: rep1.id,
    status: "open",
  });

  await storage.createTask({
    dealId: deal1.id,
    title: "Send revised proposal with 15% discount",
    dueAt: nextWeek,
    assignedTo: rep1.id,
    createdBy: managerUser.id,
    status: "open",
  });

  await storage.createTask({
    leadId: lead7.id,
    title: "Share case study: Mental Health Center of Denver",
    dueAt: tomorrow,
    assignedTo: rep2.id,
    createdBy: rep2.id,
    status: "done",
  });

  // Create provisioning for won deal
  const prov = await storage.createProvisioning({
    dealId: deal2.id,
    tenantName: "Mindful Horizons Group",
    centerName: "Chicago HQ",
    city: "Chicago",
    ownerAdminEmail: "michael.torres@mindfulhorizons.com",
    planSelected: "Enterprise Plan",
    status: "pending",
    createdBy: adminUser.id,
  });

  await storage.updateProvisioning(prov.id, { status: "created" });
  await storage.updateProvisioning(prov.id, { status: "invite_sent" });

  // Create audit logs
  await storage.createAuditLog({
    entityType: "lead",
    entityId: lead4.id,
    action: "stage_changed",
    metadata: { from: "Negotiation", to: "Won" },
    actorUserId: rep2.id,
  });

  await storage.createAuditLog({
    entityType: "provisioning",
    entityId: prov.id,
    action: "provisioning_completed",
    metadata: { tenantName: "Mindful Horizons Group" },
    actorUserId: adminUser.id,
  });

  console.log("Database seeded successfully!");
}
