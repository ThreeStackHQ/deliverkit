import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  integer,
  timestamp,
  decimal,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const checkTypeEnum = pgEnum("check_type", ["spf", "dkim", "dmarc", "mx", "blacklist"]);
export const checkResultEnum = pgEnum("check_result", ["pass", "fail", "warning"]);
export const providerEnum = pgEnum("provider", ["gmail", "outlook", "yahoo", "icloud"]);
export const tierEnum = pgEnum("tier", ["free", "pro", "agency"]);
export const alertPreferenceEnum = pgEnum("alert_preference", ["all", "critical_only", "none"]);
export const domainStatusEnum = pgEnum("domain_status", ["pass", "fail", "warning", "unknown"]);

// Users table
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Domains table
export const domains = pgTable("domains", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  domain: varchar("domain", { length: 255 }).notNull(),
  spfStatus: domainStatusEnum("spf_status").default("unknown").notNull(),
  dkimStatus: domainStatusEnum("dkim_status").default("unknown").notNull(),
  dmarcStatus: domainStatusEnum("dmarc_status").default("unknown").notNull(),
  blacklistStatus: domainStatusEnum("blacklist_status").default("unknown").notNull(),
  healthScore: integer("health_score").default(100).notNull(),
  alertPreference: alertPreferenceEnum("alert_preference").default("all").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastCheckedAt: timestamp("last_checked_at"),
});

// Domain checks table
export const domainChecks = pgTable("domain_checks", {
  id: uuid("id").primaryKey().defaultRandom(),
  domainId: uuid("domain_id")
    .notNull()
    .references(() => domains.id, { onDelete: "cascade" }),
  checkType: checkTypeEnum("check_type").notNull(),
  result: checkResultEnum("result").notNull(),
  details: jsonb("details"),
  checkedAt: timestamp("checked_at").defaultNow().notNull(),
});

// Blacklist hits table
export const blacklistHits = pgTable("blacklist_hits", {
  id: uuid("id").primaryKey().defaultRandom(),
  domainId: uuid("domain_id")
    .notNull()
    .references(() => domains.id, { onDelete: "cascade" }),
  blacklistName: varchar("blacklist_name", { length: 255 }).notNull(),
  ipAddress: varchar("ip_address", { length: 45 }),
  listedAt: timestamp("listed_at").defaultNow().notNull(),
  delistedAt: timestamp("delisted_at"),
});

// Seed tests (inbox placement) table
export const seedTests = pgTable("seed_tests", {
  id: uuid("id").primaryKey().defaultRandom(),
  domainId: uuid("domain_id")
    .notNull()
    .references(() => domains.id, { onDelete: "cascade" }),
  provider: providerEnum("provider").notNull(),
  inboxRate: decimal("inbox_rate", { precision: 5, scale: 2 }).notNull(),
  spamRate: decimal("spam_rate", { precision: 5, scale: 2 }).notNull(),
  missingRate: decimal("missing_rate", { precision: 5, scale: 2 }).notNull(),
  testedAt: timestamp("tested_at").defaultNow().notNull(),
  messageId: varchar("message_id", { length: 255 }).notNull(),
});

// Alert logs table
export const alertLogs = pgTable("alert_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  domainId: uuid("domain_id")
    .notNull()
    .references(() => domains.id, { onDelete: "cascade" }),
  alertType: varchar("alert_type", { length: 100 }).notNull(),
  details: jsonb("details"),
  sentAt: timestamp("sent_at").defaultNow().notNull(),
  emailTo: varchar("email_to", { length: 255 }).notNull(),
});

// Subscriptions table
export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  tier: tierEnum("tier").default("free").notNull(),
  status: varchar("status", { length: 50 }).default("active").notNull(),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  currentPeriodEnd: timestamp("current_period_end"),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  domains: many(domains),
  subscription: one(subscriptions, {
    fields: [users.id],
    references: [subscriptions.userId],
  }),
}));

export const domainsRelations = relations(domains, ({ one, many }) => ({
  user: one(users, {
    fields: [domains.userId],
    references: [users.id],
  }),
  checks: many(domainChecks),
  blacklistHits: many(blacklistHits),
  seedTests: many(seedTests),
  alertLogs: many(alertLogs),
}));

export const domainChecksRelations = relations(domainChecks, ({ one }) => ({
  domain: one(domains, {
    fields: [domainChecks.domainId],
    references: [domains.id],
  }),
}));

export const blacklistHitsRelations = relations(blacklistHits, ({ one }) => ({
  domain: one(domains, {
    fields: [blacklistHits.domainId],
    references: [domains.id],
  }),
}));

export const seedTestsRelations = relations(seedTests, ({ one }) => ({
  domain: one(domains, {
    fields: [seedTests.domainId],
    references: [domains.id],
  }),
}));

export const alertLogsRelations = relations(alertLogs, ({ one }) => ({
  domain: one(domains, {
    fields: [alertLogs.domainId],
    references: [domains.id],
  }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
}));
