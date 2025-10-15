import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Activity, Server, Container, Network, AlertCircle, Download } from "lucide-react";
import { type Cluster } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportToCSV, exportToJSON } from "@/lib/exportUtils";
import { useToast } from "@/hooks/use-toast";

interface ClusterMetrics {
  nodes: {
    total: number;
    ready: number;
    notReady: number;
  };
  pods: {
    total: number;
    running: number;
    pending: number;
    failed: number;
  };
  deployments: {
    total: number;
    available: number;
  };
  services: {
    total: number;
  };
  namespaces: string[];
}

export default function ClusterDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const { data: cluster, isLoading: loadingCluster } = useQuery<Cluster>({
    queryKey: ["/api/clusters", id],
  });

  const { data: metrics, isLoading: loadingMetrics } = useQuery<ClusterMetrics>({
    queryKey: ["/api/clusters", id, "metrics"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const isLoading = loadingCluster || loadingMetrics;

  const handleExportJSON = () => {
    if (!metrics || !cluster) return;
    const exportData = {
      cluster: {
        id: cluster.id,
        name: cluster.name,
        url: cluster.url,
        status: cluster.status,
        exportedAt: new Date().toISOString(),
      },
      metrics,
    };
    exportToJSON(exportData, `cluster-metrics-${cluster.name}-${new Date().toISOString().split('T')[0]}`);
    toast({
      title: "Export Successful",
      description: "Cluster metrics exported as JSON",
    });
  };

  const handleExportCSV = () => {
    if (!metrics || !cluster) return;
    
    // Flatten metrics for CSV
    const csvData = [
      { 
        cluster_name: cluster.name,
        cluster_url: cluster.url,
        cluster_status: cluster.status,
        total_nodes: metrics.nodes.total,
        ready_nodes: metrics.nodes.ready,
        not_ready_nodes: metrics.nodes.notReady,
        total_pods: metrics.pods.total,
        running_pods: metrics.pods.running,
        pending_pods: metrics.pods.pending,
        failed_pods: metrics.pods.failed,
        total_deployments: metrics.deployments.total,
        available_deployments: metrics.deployments.available,
        total_services: metrics.services.total,
        namespaces: metrics.namespaces.join('; '),
        exported_at: new Date().toISOString(),
      }
    ];
    
    exportToCSV(csvData, `cluster-metrics-${cluster.name}-${new Date().toISOString().split('T')[0]}`);
    toast({
      title: "Export Successful",
      description: "Cluster metrics exported as CSV",
    });
  };

  const metricCards = [
    {
      title: "Nodes",
      value: metrics?.nodes.total || 0,
      subtitle: `${metrics?.nodes.ready || 0} ready`,
      icon: Server,
      color: "text-chart-1",
      bgColor: "bg-chart-1/20",
    },
    {
      title: "Pods",
      value: metrics?.pods.total || 0,
      subtitle: `${metrics?.pods.running || 0} running`,
      icon: Container,
      color: "text-chart-2",
      bgColor: "bg-chart-2/20",
    },
    {
      title: "Deployments",
      value: metrics?.deployments.total || 0,
      subtitle: `${metrics?.deployments.available || 0} available`,
      icon: Activity,
      color: "text-chart-3",
      bgColor: "bg-chart-3/20",
    },
    {
      title: "Services",
      value: metrics?.services.total || 0,
      subtitle: "Active services",
      icon: Network,
      color: "text-chart-4",
      bgColor: "bg-chart-4/20",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild data-testid="button-back">
          <Link href="/">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          {loadingCluster ? (
            <Skeleton className="h-8 w-64" />
          ) : (
            <>
              <h1 className="text-3xl font-semibold">{cluster?.name}</h1>
              <p className="text-muted-foreground font-mono text-sm">{cluster?.url}</p>
            </>
          )}
        </div>
        {cluster && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="button-export-metrics" disabled={!metrics}>
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportJSON} data-testid="button-export-json" disabled={!metrics}>
                Export as JSON
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportCSV} data-testid="button-export-csv" disabled={!metrics}>
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((metric) => (
          <Card key={metric.title}>
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
              <div className={`h-10 w-10 rounded-lg ${metric.bgColor} flex items-center justify-center`}>
                <metric.icon className={`h-5 w-5 ${metric.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <>
                  <div className="text-3xl font-semibold">{metric.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {metric.subtitle}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Namespaces */}
      <Card>
        <CardHeader>
          <CardTitle>Namespaces</CardTitle>
          <CardDescription>Available namespaces in this cluster</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-8 w-24" />
              ))}
            </div>
          ) : metrics?.namespaces && metrics.namespaces.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {metrics.namespaces.map((ns) => (
                <div
                  key={ns}
                  className="px-3 py-1 rounded-md bg-muted text-sm font-mono"
                  data-testid={`namespace-${ns}`}
                >
                  {ns}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No namespaces found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pod Status */}
      {metrics && (
        <Card>
          <CardHeader>
            <CardTitle>Pod Status Distribution</CardTitle>
            <CardDescription>Current state of pods across all namespaces</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-chart-2" />
                  <span className="text-sm">Running</span>
                </div>
                <span className="text-sm font-medium">{metrics.pods.running}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-chart-3" />
                  <span className="text-sm">Pending</span>
                </div>
                <span className="text-sm font-medium">{metrics.pods.pending}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-destructive" />
                  <span className="text-sm">Failed</span>
                </div>
                <span className="text-sm font-medium">{metrics.pods.failed}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
