import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Server, Edit, Trash2, CheckCircle, XCircle, Search, Tag } from "lucide-react";
import { type Cluster } from "@shared/schema";
import { useState, useMemo } from "react";
import { AddClusterDialog } from "@/components/AddClusterDialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Clusters() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingCluster, setEditingCluster] = useState<Cluster | null>(null);
  const [deletingCluster, setDeletingCluster] = useState<Cluster | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const { data: clusters, isLoading } = useQuery<Cluster[]>({
    queryKey: ["/api/clusters"],
  });

  // Filter clusters based on search query
  const filteredClusters = useMemo(() => {
    if (!clusters) return [];
    if (!searchQuery.trim()) return clusters;

    const query = searchQuery.toLowerCase();
    return clusters.filter((cluster) => {
      // Search by name
      if (cluster.name.toLowerCase().includes(query)) return true;
      
      // Search by labels
      if (cluster.labels && cluster.labels.some((label) => label.toLowerCase().includes(query))) {
        return true;
      }
      
      return false;
    });
  }, [clusters, searchQuery]);

  const deleteMutation = useMutation({
    mutationFn: async (clusterId: string) => {
      await apiRequest("DELETE", `/api/clusters/${clusterId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clusters"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Cluster deleted",
        description: "The cluster has been removed successfully",
      });
      setDeletingCluster(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete cluster",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">Clusters</h1>
          <p className="text-muted-foreground">
            Manage your Kubernetes cluster connections
          </p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-cluster">
          <Plus className="h-4 w-4 mr-2" />
          Add Cluster
        </Button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search clusters by name or label..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="input-search-clusters"
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : filteredClusters.length > 0 ? (
        <div className="space-y-4">
          {filteredClusters.map((cluster) => (
            <Card key={cluster.id} className="hover-elevate relative" data-testid={`cluster-item-${cluster.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div 
                    onClick={() => window.open(cluster.url, '_blank', 'noopener,noreferrer')}
                    className="flex items-start gap-4 flex-1 cursor-pointer"
                  >
                    <div className="h-12 w-12 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <Server className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle>{cluster.name}</CardTitle>
                        <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                          cluster.status === "connected" 
                            ? "bg-chart-2/20 text-chart-2" 
                            : "bg-destructive/20 text-destructive"
                        }`}>
                          {cluster.status === "connected" ? (
                            <CheckCircle className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {cluster.status === "connected" ? "Connected" : "Disconnected"}
                        </div>
                      </div>
                      <CardDescription className="font-mono text-xs break-all">
                        {cluster.url}
                      </CardDescription>
                      {cluster.description && (
                        <p className="text-sm text-muted-foreground mt-2">
                          {cluster.description}
                        </p>
                      )}
                      {cluster.labels && cluster.labels.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {cluster.labels.map((label, idx) => (
                            <Badge key={idx} variant="outline" className="gap-1" data-testid={`cluster-label-${label}`}>
                              <Tag className="h-3 w-3" />
                              {label}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCluster(cluster);
                        setIsAddDialogOpen(true);
                      }}
                      data-testid={`button-edit-${cluster.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingCluster(cluster);
                      }}
                      data-testid={`button-delete-${cluster.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              {cluster.lastSync && (
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Last synced: {new Date(cluster.lastSync).toLocaleString()}
                  </p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      ) : searchQuery ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No clusters found</p>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              No clusters match your search query "{searchQuery}". Try a different search term.
            </p>
            <Button variant="outline" onClick={() => setSearchQuery("")}>
              Clear Search
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Server className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">No clusters configured</p>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              Add your first Kubernetes cluster to start monitoring
            </p>
            <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-first-cluster">
              <Plus className="h-4 w-4 mr-2" />
              Add Cluster
            </Button>
          </CardContent>
        </Card>
      )}

      <AddClusterDialog
        open={isAddDialogOpen}
        onOpenChange={(open) => {
          setIsAddDialogOpen(open);
          if (!open) setEditingCluster(null);
        }}
        cluster={editingCluster}
      />

      <AlertDialog open={!!deletingCluster} onOpenChange={() => setDeletingCluster(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Cluster</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingCluster?.name}"? This action cannot be undone.
              All user permissions for this cluster will also be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingCluster && deleteMutation.mutate(deletingCluster.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
