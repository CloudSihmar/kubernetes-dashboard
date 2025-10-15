import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Server, Users, Activity, CheckCircle, XCircle } from "lucide-react";
import { type Cluster } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { useAuth } from "@/hooks/useAuth";

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data: clusters, isLoading: loadingClusters } = useQuery<Cluster[]>({
    queryKey: ["/api/clusters"],
  });

  const { data: stats, isLoading: loadingStats } = useQuery<{
    totalUsers: number;
    totalClusters: number;
    connectedClusters: number;
    recentActivity: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const isLoading = loadingClusters || loadingStats;

  const statCards = [
    {
      title: "Total Clusters",
      value: stats?.totalClusters || 0,
      icon: Server,
      description: `${stats?.connectedClusters || 0} connected`,
      color: "text-chart-1",
      bgColor: "bg-chart-1/20",
    },
    {
      title: "Total Users",
      value: stats?.totalUsers || 0,
      icon: Users,
      description: "Active users",
      color: "text-chart-2",
      bgColor: "bg-chart-2/20",
    },
    {
      title: "Recent Activity",
      value: stats?.recentActivity || 0,
      icon: Activity,
      description: "Last 24 hours",
      color: "text-chart-3",
      bgColor: "bg-chart-3/20",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of your Kubernetes infrastructure
          </p>
        </div>
        {user && <ChangePasswordDialog userId={user.id} />}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <div className={`h-10 w-10 rounded-lg ${stat.bgColor} flex items-center justify-center`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-3xl font-semibold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stat.description}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Cluster Status */}
      <Card>
        <CardHeader>
          <CardTitle>Cluster Status</CardTitle>
          <CardDescription>Current health of all connected clusters</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : clusters && clusters.length > 0 ? (
            <div className="space-y-3">
              {clusters.map((cluster) => (
                <div
                  key={cluster.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border hover-elevate"
                  data-testid={`cluster-status-${cluster.id}`}
                >
                  <div className="flex items-center gap-4">
                    {cluster.status === "connected" ? (
                      <CheckCircle className="h-5 w-5 text-chart-2" />
                    ) : (
                      <XCircle className="h-5 w-5 text-destructive" />
                    )}
                    <div>
                      <p className="font-medium">{cluster.name}</p>
                      <p className="text-sm text-muted-foreground font-mono">{cluster.url}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-medium ${
                      cluster.status === "connected" ? "text-chart-2" : "text-destructive"
                    }`}>
                      {cluster.status === "connected" ? "Connected" : "Disconnected"}
                    </p>
                    {cluster.lastSync && (
                      <p className="text-xs text-muted-foreground">
                        {new Date(cluster.lastSync).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Server className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No clusters configured</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
