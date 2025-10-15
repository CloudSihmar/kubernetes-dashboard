import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table - required for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username").unique().notNull(),
  password: varchar("password").notNull(), // Hashed password
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Kubernetes Clusters
export const clusters = pgTable("clusters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  url: text("url").notNull(),
  bearerToken: text("bearer_token").notNull(), // Encrypted
  description: text("description"),
  labels: text("labels").array().default(sql`ARRAY[]::text[]`), // Array of labels for categorization and search
  status: varchar("status").default("connected").notNull(), // connected, disconnected, error
  lastSync: timestamp("last_sync"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User-Cluster Permissions (many-to-many)
export const userClusterPermissions = pgTable("user_cluster_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  clusterId: varchar("cluster_id").references(() => clusters.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Audit Logs
export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: varchar("action").notNull(), // viewed_cluster, added_cluster, deleted_cluster, etc
  clusterId: varchar("cluster_id").references(() => clusters.id),
  details: text("details"),
  ipAddress: varchar("ip_address"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  type: varchar("type").notNull(), // cluster_down, cluster_up, cluster_error, metric_threshold
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  clusterId: varchar("cluster_id").references(() => clusters.id),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  clustersCreated: many(clusters),
  permissions: many(userClusterPermissions),
  auditLogs: many(auditLogs),
  notifications: many(notifications),
}));

export const clustersRelations = relations(clusters, ({ one, many }) => ({
  creator: one(users, {
    fields: [clusters.createdBy],
    references: [users.id],
  }),
  permissions: many(userClusterPermissions),
  auditLogs: many(auditLogs),
  notifications: many(notifications),
}));

export const userClusterPermissionsRelations = relations(userClusterPermissions, ({ one }) => ({
  user: one(users, {
    fields: [userClusterPermissions.userId],
    references: [users.id],
  }),
  cluster: one(clusters, {
    fields: [userClusterPermissions.clusterId],
    references: [clusters.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
  cluster: one(clusters, {
    fields: [auditLogs.clusterId],
    references: [clusters.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  cluster: one(clusters, {
    fields: [notifications.clusterId],
    references: [clusters.id],
  }),
}));

// Zod Schemas for validation
export const insertClusterSchema = createInsertSchema(clusters).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSync: true,
}).extend({
  name: z.string().min(1, "Cluster name is required"),
  url: z.string().url("Invalid URL").startsWith("https://", "URL must use HTTPS"),
  bearerToken: z.string().min(1, "Bearer token is required"),
});

export const insertUserClusterPermissionSchema = createInsertSchema(userClusterPermissions).omit({
  id: true,
  createdAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Cluster = typeof clusters.$inferSelect;
export type InsertCluster = z.infer<typeof insertClusterSchema>;
export type UserClusterPermission = typeof userClusterPermissions.$inferSelect;
export type InsertUserClusterPermission = z.infer<typeof insertUserClusterPermissionSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
