import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { type User, type Cluster, type UserClusterPermission } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Server, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

interface ManageUserAccessDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageUserAccessDialog({ user, open, onOpenChange }: ManageUserAccessDialogProps) {
  const [selectedClusters, setSelectedClusters] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const { data: clusters, isLoading: loadingClusters } = useQuery<Cluster[]>({
    queryKey: ["/api/clusters"],
    enabled: open,
  });

  const { data: permissions, isLoading: loadingPermissions } = useQuery<UserClusterPermission[]>({
    queryKey: ["/api/permissions", user?.id],
    enabled: open && !!user,
  });

  useEffect(() => {
    if (permissions) {
      setSelectedClusters(new Set(permissions.map(p => p.clusterId)));
    }
  }, [permissions]);

  const mutation = useMutation({
    mutationFn: async (clusterIds: string[]) => {
      await apiRequest("POST", `/api/users/${user!.id}/permissions`, { clusterIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/permissions", user?.id] });
      toast({
        title: "Access updated",
        description: "User cluster permissions have been updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update permissions",
        variant: "destructive",
      });
    },
  });

  const handleToggleCluster = (clusterId: string) => {
    const newSelection = new Set(selectedClusters);
    if (newSelection.has(clusterId)) {
      newSelection.delete(clusterId);
    } else {
      newSelection.add(clusterId);
    }
    setSelectedClusters(newSelection);
  };

  const handleSave = () => {
    mutation.mutate(Array.from(selectedClusters));
  };

  const isLoading = loadingClusters || loadingPermissions;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage Cluster Access</DialogTitle>
          <DialogDescription>
            Select which clusters{" "}
            <span className="font-medium text-foreground">
              {user?.firstName && user?.lastName
                ? `${user.firstName} ${user.lastName}`
                : user?.email}
            </span>{" "}
            can access
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : clusters && clusters.length > 0 ? (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {clusters.map((cluster) => (
                <div
                  key={cluster.id}
                  className="flex items-center gap-4 p-4 rounded-lg border border-border hover-elevate"
                  data-testid={`permission-item-${cluster.id}`}
                >
                  <Checkbox
                    checked={selectedClusters.has(cluster.id)}
                    onCheckedChange={() => handleToggleCluster(cluster.id)}
                    id={`cluster-${cluster.id}`}
                    data-testid={`checkbox-cluster-${cluster.id}`}
                  />
                  <label
                    htmlFor={`cluster-${cluster.id}`}
                    className="flex items-center gap-3 flex-1 cursor-pointer"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <Server className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{cluster.name}</p>
                      <p className="text-sm text-muted-foreground font-mono truncate">
                        {cluster.url}
                      </p>
                    </div>
                  </label>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Server className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No clusters available</p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={mutation.isPending}
            data-testid="button-save-permissions"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
