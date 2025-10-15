import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin } from "./localAuth";
import { insertClusterSchema, insertUserClusterPermissionSchema } from "@shared/schema";
import { encryptToken, fetchClusterMetrics, testClusterConnection } from "./k8s";

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint (no auth required)
  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Auth middleware
  await setupAuth(app);

  // Stats endpoint (admin only)
  app.get('/api/stats', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const clusters = await storage.getAllClusters();
      const auditLogs = await storage.getRecentAuditLogs(100);

      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const recentActivity = auditLogs.filter(
        log => log.createdAt && new Date(log.createdAt) > oneDayAgo
      ).length;

      res.json({
        totalUsers: users.length,
        totalClusters: clusters.length,
        connectedClusters: clusters.filter(c => c.status === 'connected').length,
        recentActivity,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Cluster routes
  app.get('/api/clusters', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const clusters = await storage.getAllClusters();
      // Don't send bearer tokens to frontend
      const sanitizedClusters = clusters.map(c => ({
        ...c,
        bearerToken: undefined,
      }));
      res.json(sanitizedClusters);
    } catch (error) {
      console.error("Error fetching clusters:", error);
      res.status(500).json({ message: "Failed to fetch clusters" });
    }
  });

  app.post('/api/clusters', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = insertClusterSchema.parse(req.body);
      
      // Encrypt the bearer token
      const encryptedToken = encryptToken(parsed.bearerToken);
      
      // Test connection (optional - don't block on failure)
      const isConnected = await testClusterConnection(parsed.url, encryptedToken).catch(() => false);
      
      const cluster = await storage.createCluster({
        ...parsed,
        bearerToken: encryptedToken,
        status: isConnected ? 'connected' : 'disconnected',
        createdBy: req.user.id,
      } as any);

      // Log the action
      await storage.createAuditLog({
        userId: req.user.id,
        action: 'added_cluster',
        clusterId: cluster.id,
        details: `Added cluster: ${cluster.name}`,
        ipAddress: req.ip,
      });

      res.json({ ...cluster, bearerToken: undefined });
    } catch (error: any) {
      console.error("Error creating cluster:", error);
      res.status(400).json({ message: error.message || "Failed to create cluster" });
    }
  });

  app.put('/api/clusters/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Make bearerToken optional for updates
      const updateSchema = insertClusterSchema.extend({
        bearerToken: insertClusterSchema.shape.bearerToken.optional(),
      });
      const parsed = updateSchema.parse(req.body);
      
      // Build update data - only include bearerToken if a new one is provided
      const updateData: any = {
        name: parsed.name,
        url: parsed.url,
        description: parsed.description,
        status: parsed.status,
      };

      // If a new bearer token is provided, encrypt and include it
      if (parsed.bearerToken) {
        updateData.bearerToken = encryptToken(parsed.bearerToken);
      }

      const cluster = await storage.updateCluster(id, updateData);

      // Log the action
      await storage.createAuditLog({
        userId: req.user.id,
        action: 'updated_cluster',
        clusterId: cluster.id,
        details: `Updated cluster: ${cluster.name}`,
        ipAddress: req.ip,
      });

      res.json({ ...cluster, bearerToken: undefined });
    } catch (error: any) {
      console.error("Error updating cluster:", error);
      res.status(400).json({ message: error.message || "Failed to update cluster" });
    }
  });

  app.delete('/api/clusters/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const cluster = await storage.getCluster(id);
      
      if (!cluster) {
        return res.status(404).json({ message: "Cluster not found" });
      }

      await storage.deleteCluster(id);

      // Log the action
      await storage.createAuditLog({
        userId: req.user.id,
        action: 'deleted_cluster',
        clusterId: id,
        details: `Deleted cluster: ${cluster.name}`,
        ipAddress: req.ip,
      });

      res.json({ message: "Cluster deleted successfully" });
    } catch (error) {
      console.error("Error deleting cluster:", error);
      res.status(500).json({ message: "Failed to delete cluster" });
    }
  });

  app.get('/api/clusters/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      let cluster;
      if (user?.isAdmin) {
        cluster = await storage.getCluster(id);
      } else {
        const userClusters = await storage.getUserClusters(userId);
        cluster = userClusters.find(c => c.id === id);
      }

      if (!cluster) {
        return res.status(404).json({ message: "Cluster not found" });
      }

      res.json({ ...cluster, bearerToken: undefined });
    } catch (error) {
      console.error("Error fetching cluster:", error);
      res.status(500).json({ message: "Failed to fetch cluster" });
    }
  });

  app.get('/api/clusters/:id/metrics', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      let cluster;
      if (user?.isAdmin) {
        cluster = await storage.getCluster(id);
      } else {
        const userClusters = await storage.getUserClusters(userId);
        cluster = userClusters.find(c => c.id === id);
      }

      if (!cluster) {
        return res.status(404).json({ message: "Cluster not found" });
      }

      const previousStatus = cluster.status;
      const metrics = await fetchClusterMetrics(cluster.url, cluster.bearerToken);

      // Update last sync time and status
      await storage.updateCluster(id, { status: 'connected' } as any);

      // Create notification if status changed from error/disconnected to connected
      if (previousStatus !== 'connected') {
        // Get all users who should be notified (admins + users with permissions)
        const allUsers = await storage.getAllUsers();
        const admins = allUsers.filter(u => u.isAdmin);
        const clusterPermissions = await storage.getClusterPermissions(id);
        
        // Create set of user IDs to notify (avoid duplicates)
        const userIdsToNotify = new Set<string>();
        if (cluster.createdBy) userIdsToNotify.add(cluster.createdBy);
        admins.forEach(admin => userIdsToNotify.add(admin.id));
        clusterPermissions.forEach(p => userIdsToNotify.add(p.userId));
        
        // Create notification for each user
        for (const userId of Array.from(userIdsToNotify)) {
          await storage.createNotification({
            userId,
            type: 'cluster_up',
            title: 'Cluster Connected',
            message: `Cluster "${cluster.name}" is now online and connected`,
            clusterId: id,
          }).catch(console.error);
        }
      }

      // Log the action
      await storage.createAuditLog({
        userId,
        action: 'viewed_cluster',
        clusterId: id,
        details: `Viewed metrics for: ${cluster.name}`,
        ipAddress: req.ip,
      });

      res.json(metrics);
    } catch (error) {
      console.error("Error fetching cluster metrics:", error);
      
      // Get cluster info before updating status
      const { id } = req.params;
      const cluster = await storage.getCluster(id);
      const previousStatus = cluster?.status;
      
      // Update status to error if fetch fails
      await storage.updateCluster(id, { status: 'error' }).catch(console.error);
      
      // Create notification if status changed from connected to error
      if (cluster && previousStatus === 'connected') {
        // Get all users who should be notified (admins + users with permissions)
        const allUsers = await storage.getAllUsers();
        const admins = allUsers.filter(u => u.isAdmin);
        const clusterPermissions = await storage.getClusterPermissions(id);
        
        // Create set of user IDs to notify (avoid duplicates)
        const userIdsToNotify = new Set<string>();
        if (cluster.createdBy) userIdsToNotify.add(cluster.createdBy);
        admins.forEach(admin => userIdsToNotify.add(admin.id));
        clusterPermissions.forEach(p => userIdsToNotify.add(p.userId));
        
        // Create notification for each user
        for (const userId of Array.from(userIdsToNotify)) {
          await storage.createNotification({
            userId,
            type: 'cluster_down',
            title: 'Cluster Connection Lost',
            message: `Cluster "${cluster.name}" is experiencing connection issues`,
            clusterId: id,
          }).catch(console.error);
        }
      }
      
      res.status(500).json({ message: "Failed to fetch cluster metrics" });
    }
  });

  // User's accessible clusters
  app.get('/api/my-clusters', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);

      let clusters;
      if (user?.isAdmin) {
        clusters = await storage.getAllClusters();
      } else {
        clusters = await storage.getUserClusters(userId);
      }

      // Don't send bearer tokens
      const sanitizedClusters = clusters.map(c => ({
        ...c,
        bearerToken: undefined,
      }));

      res.json(sanitizedClusters);
    } catch (error) {
      console.error("Error fetching user clusters:", error);
      res.status(500).json({ message: "Failed to fetch clusters" });
    }
  });

  // User management routes
  app.get('/api/users', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/permissions/:userId', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { userId } = req.params;
      const permissions = await storage.getUserPermissions(userId);
      res.json(permissions);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).json({ message: "Failed to fetch permissions" });
    }
  });

  app.post('/api/users/:userId/permissions', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { clusterIds } = req.body;

      if (!Array.isArray(clusterIds)) {
        return res.status(400).json({ message: "clusterIds must be an array" });
      }

      await storage.setUserPermissions(userId, clusterIds);

      // Log the action
      await storage.createAuditLog({
        userId: req.user.id,
        action: 'updated_permissions',
        details: `Updated permissions for user: ${userId}`,
        ipAddress: req.ip,
      });

      res.json({ message: "Permissions updated successfully" });
    } catch (error) {
      console.error("Error updating permissions:", error);
      res.status(500).json({ message: "Failed to update permissions" });
    }
  });

  // Audit logs
  app.get('/api/audit-logs', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const logs = await storage.getRecentAuditLogs(100);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // Notification routes
  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.get('/api/notifications/unread-count', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const count = await storage.getUnreadCount(userId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ message: "Failed to fetch unread count" });
    }
  });

  app.put('/api/notifications/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      
      // Get notification and verify ownership in one query
      const notification = await storage.getNotification(id, userId);
      
      if (!notification) {
        return res.status(404).json({ message: "Notification not found or access denied" });
      }
      
      await storage.markAsRead(id);
      res.json({ message: "Notification marked as read" });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.put('/api/notifications/mark-all-read', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      await storage.markAllAsRead(userId);
      res.json({ message: "All notifications marked as read" });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to mark all notifications as read" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
