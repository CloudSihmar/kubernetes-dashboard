import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertClusterSchema, type InsertCluster, type Cluster } from "@shared/schema";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Lock, Loader2, Tag, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface AddClusterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cluster?: Cluster | null;
}

export function AddClusterDialog({ open, onOpenChange, cluster }: AddClusterDialogProps) {
  const [showToken, setShowToken] = useState(false);
  const { toast } = useToast();

  const editSchema = insertClusterSchema.extend({
    bearerToken: insertClusterSchema.shape.bearerToken.optional().or(z.literal("")),
  });

  const form = useForm<InsertCluster>({
    resolver: zodResolver(cluster ? editSchema : insertClusterSchema),
    defaultValues: {
      name: cluster?.name || "",
      url: cluster?.url || "",
      bearerToken: "",
      description: cluster?.description || "",
      labels: cluster?.labels || [],
      status: cluster?.status || "connected",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: InsertCluster) => {
      if (cluster) {
        // Only include bearerToken if user entered a new one
        const payload = data.bearerToken 
          ? data 
          : { name: data.name, url: data.url, description: data.description, labels: data.labels, status: data.status };
        await apiRequest("PUT", `/api/clusters/${cluster.id}`, payload);
      } else {
        await apiRequest("POST", "/api/clusters", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clusters"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: cluster ? "Cluster updated" : "Cluster added",
        description: cluster 
          ? "Cluster configuration has been updated successfully" 
          : "New cluster has been added successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save cluster",
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{cluster ? "Edit Cluster" : "Add Kubernetes Cluster"}</DialogTitle>
          <DialogDescription>
            {cluster 
              ? "Update cluster configuration and connection details" 
              : "Connect to a Kubernetes cluster using its dashboard URL and Bearer token"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cluster Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Production Cluster" {...field} data-testid="input-cluster-name" />
                  </FormControl>
                  <FormDescription>
                    A friendly name to identify this cluster
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dashboard URL</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://kubernetes-dashboard.example.com"
                      className="font-mono text-sm"
                      {...field}
                      data-testid="input-cluster-url"
                    />
                  </FormControl>
                  <FormDescription>
                    HTTPS URL of the Kubernetes dashboard or API server
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="bearerToken"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bearer Token</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showToken ? "text" : "password"}
                        placeholder="Enter your Bearer token"
                        className="font-mono text-sm pr-20"
                        {...field}
                        data-testid="input-bearer-token"
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => setShowToken(!showToken)}
                          data-testid="button-toggle-token"
                        >
                          {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Lock className="h-4 w-4 text-chart-4" />
                      </div>
                    </div>
                  </FormControl>
                  <FormDescription>
                    {cluster 
                      ? "Leave empty to keep existing token, or enter a new one to update" 
                      : "Authentication token for cluster access (stored encrypted)"}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Additional notes about this cluster..."
                      {...field}
                      value={field.value || ""}
                      data-testid="input-cluster-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="labels"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Labels (Optional)</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add label (e.g., production, us-east)"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const input = e.currentTarget;
                              const value = input.value.trim();
                              if (value && !field.value?.includes(value)) {
                                field.onChange([...(field.value || []), value]);
                                input.value = "";
                              }
                            }
                          }}
                          data-testid="input-cluster-labels"
                        />
                      </div>
                      {field.value && field.value.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {field.value.map((label: string, index: number) => (
                            <Badge key={index} variant="secondary" className="gap-1" data-testid={`badge-label-${label}`}>
                              <Tag className="h-3 w-3" />
                              {label}
                              <button
                                type="button"
                                onClick={() => {
                                  const newLabels = field.value?.filter((_: string, i: number) => i !== index);
                                  field.onChange(newLabels);
                                }}
                                className="ml-1 hover:bg-secondary-foreground/20 rounded-full p-0.5"
                                data-testid={`button-remove-label-${label}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    Press Enter to add a label. Labels help categorize and search clusters.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending} data-testid="button-save-cluster">
                {mutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {cluster ? "Update Cluster" : "Add Cluster"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
