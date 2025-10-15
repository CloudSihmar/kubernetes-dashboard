import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Server, Activity, AlertCircle } from "lucide-react";
import { type Cluster } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function UserDashboard() {
  const { data: clusters, isLoading } = useQuery<Cluster[]>({
    queryKey: ["/api/my-clusters"],
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold mb-2">My Clusters</h1>
        <p className="text-muted-foreground">
          Kubernetes clusters you have access to
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      ) : clusters && clusters.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clusters.map((cluster) => (
            <Card key={cluster.id} className="hover-elevate" data-testid={`cluster-card-${cluster.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center">
                    <Server className="h-5 w-5 text-primary" />
                  </div>
                  <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                    cluster.status === "connected" 
                      ? "bg-chart-2/20 text-chart-2" 
                      : "bg-destructive/20 text-destructive"
                  }`}>
                    <div className={`h-2 w-2 rounded-full ${
                      cluster.status === "connected" ? "bg-chart-2 animate-pulse" : "bg-destructive"
                    }`} />
                    {cluster.status === "connected" ? "Active" : "Offline"}
                  </div>
                </div>
                <CardTitle className="mt-4">{cluster.name}</CardTitle>
                <CardDescription className="font-mono text-xs">
                  {cluster.url}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {cluster.description && (
                  <p className="text-sm text-muted-foreground mb-4">
                    {cluster.description}
                  </p>
                )}
                <Button 
                  variant="outline" 
                  className="w-full" 
                  asChild
                  data-testid={`button-view-metrics-${cluster.id}`}
                >
                  <Link href={`/cluster/${cluster.id}`}>
                    <Activity className="h-4 w-4 mr-2" />
                    View Metrics
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No Clusters Assigned</p>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              You don't have access to any clusters yet. Contact your administrator to get access.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
