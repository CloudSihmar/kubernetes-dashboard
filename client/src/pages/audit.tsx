import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Download } from "lucide-react";
import { type AuditLog } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportToCSV, exportToJSON } from "@/lib/exportUtils";
import { useToast } from "@/hooks/use-toast";

export default function Audit() {
  const { data: logs, isLoading } = useQuery<AuditLog[]>({
    queryKey: ["/api/audit-logs"],
  });
  const { toast } = useToast();

  const handleExportJSON = () => {
    if (!logs || logs.length === 0) return;
    exportToJSON(logs, `audit-logs-${new Date().toISOString().split('T')[0]}`);
    toast({
      title: "Export Successful",
      description: "Audit logs exported as JSON",
    });
  };

  const handleExportCSV = () => {
    if (!logs || logs.length === 0) return;
    
    // Format logs for CSV
    const csvData = logs.map(log => ({
      id: log.id,
      user_id: log.userId,
      action: log.action,
      cluster_id: log.clusterId || '',
      details: log.details || '',
      ip_address: log.ipAddress || '',
      created_at: log.createdAt ? new Date(log.createdAt).toISOString() : '',
    }));
    
    exportToCSV(csvData, `audit-logs-${new Date().toISOString().split('T')[0]}`);
    toast({
      title: "Export Successful",
      description: "Audit logs exported as CSV",
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold mb-2">Audit Logs</h1>
          <p className="text-muted-foreground">
            Track user activity and cluster access history
          </p>
        </div>
        {logs && logs.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="button-export-audit-logs">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportJSON} data-testid="button-export-audit-json">
                Export as JSON
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportCSV} data-testid="button-export-audit-csv">
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest user actions and cluster interactions</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : logs && logs.length > 0 ? (
            <div className="space-y-3">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border"
                  data-testid={`audit-log-${log.id}`}
                >
                  <div className="flex items-center gap-4">
                    <Activity className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{log.action}</p>
                      {log.details && (
                        <p className="text-xs text-muted-foreground">{log.details}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">
                      {new Date(log.createdAt!).toLocaleString()}
                    </p>
                    {log.ipAddress && (
                      <p className="text-xs text-muted-foreground font-mono">
                        {log.ipAddress}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No audit logs yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
