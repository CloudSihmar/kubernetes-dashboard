import {
  users,
  clusters,
  userClusterPermissions,
  auditLogs,
  notifications,
  type User,
  type UpsertUser,
  type Cluster,
  type InsertCluster,
  type UserClusterPermission,
  type InsertUserClusterPermission,
  type AuditLog,
  type InsertAuditLog,
  type Notification,
  type InsertNotification,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserPassword(userId: string, hashedPassword: string): Promise<void>;
  getAllUsers(): Promise<User[]>;
  
  // Cluster operations
  getAllClusters(): Promise<Cluster[]>;
  getCluster(id: string): Promise<Cluster | undefined>;
  createCluster(cluster: InsertCluster): Promise<Cluster>;
  updateCluster(id: string, cluster: Partial<InsertCluster>): Promise<Cluster>;
  deleteCluster(id: string): Promise<void>;
  getUserClusters(userId: string): Promise<Cluster[]>;
  
  // Permission operations
  getUserPermissions(userId: string): Promise<UserClusterPermission[]>;
  setUserPermissions(userId: string, clusterIds: string[]): Promise<void>;
  
  // Audit log operations
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getRecentAuditLogs(limit?: number): Promise<AuditLog[]>;
  
  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUserNotifications(userId: string): Promise<Notification[]>;
  getNotification(notificationId: string, userId: string): Promise<Notification | undefined>;
  getUnreadCount(userId: string): Promise<number>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
  
  // Get all permissions for a specific cluster
  getClusterPermissions(clusterId: string): Promise<UserClusterPermission[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async updateUserPassword(userId: string, hashedPassword: string): Promise<void> {
    await db
      .update(users)
      .set({ password: hashedPassword, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Cluster operations
  async getAllClusters(): Promise<Cluster[]> {
    return await db.select().from(clusters).orderBy(desc(clusters.createdAt));
  }

  async getCluster(id: string): Promise<Cluster | undefined> {
    const [cluster] = await db.select().from(clusters).where(eq(clusters.id, id));
    return cluster;
  }

  async createCluster(clusterData: InsertCluster): Promise<Cluster> {
    const [cluster] = await db
      .insert(clusters)
      .values(clusterData)
      .returning();
    return cluster;
  }

  async updateCluster(id: string, clusterData: Partial<InsertCluster>): Promise<Cluster> {
    const [cluster] = await db
      .update(clusters)
      .set({ ...clusterData, updatedAt: new Date() })
      .where(eq(clusters.id, id))
      .returning();
    return cluster;
  }

  async deleteCluster(id: string): Promise<void> {
    // Delete associated permissions first
    await db.delete(userClusterPermissions).where(eq(userClusterPermissions.clusterId, id));
    // Delete the cluster
    await db.delete(clusters).where(eq(clusters.id, id));
  }

  async getUserClusters(userId: string): Promise<Cluster[]> {
    const permissions = await db
      .select()
      .from(userClusterPermissions)
      .where(eq(userClusterPermissions.userId, userId));
    
    if (permissions.length === 0) {
      return [];
    }

    const clusterIds = permissions.map(p => p.clusterId);
    return await db
      .select()
      .from(clusters)
      .where(inArray(clusters.id, clusterIds))
      .orderBy(desc(clusters.createdAt));
  }

  // Permission operations
  async getUserPermissions(userId: string): Promise<UserClusterPermission[]> {
    return await db
      .select()
      .from(userClusterPermissions)
      .where(eq(userClusterPermissions.userId, userId));
  }

  async setUserPermissions(userId: string, clusterIds: string[]): Promise<void> {
    // Delete existing permissions
    await db.delete(userClusterPermissions).where(eq(userClusterPermissions.userId, userId));
    
    // Insert new permissions
    if (clusterIds.length > 0) {
      await db.insert(userClusterPermissions).values(
        clusterIds.map(clusterId => ({
          userId,
          clusterId,
        }))
      );
    }
  }

  // Audit log operations
  async createAuditLog(logData: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db
      .insert(auditLogs)
      .values(logData)
      .returning();
    return log;
  }

  async getRecentAuditLogs(limit: number = 50): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }

  // Notification operations
  async createNotification(notificationData: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(notificationData)
      .returning();
    return notification;
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  async getNotification(notificationId: string, userId: string): Promise<Notification | undefined> {
    const [notification] = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
    return notification;
  }

  async getUnreadCount(userId: string): Promise<number> {
    const result = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return result.length;
  }

  async markAsRead(notificationId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, notificationId));
  }

  async markAllAsRead(userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
  }

  async getClusterPermissions(clusterId: string): Promise<UserClusterPermission[]> {
    return await db
      .select()
      .from(userClusterPermissions)
      .where(eq(userClusterPermissions.clusterId, clusterId));
  }
}

export const storage = new DatabaseStorage();
