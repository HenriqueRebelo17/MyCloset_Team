import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Check,
  Loader2,
  Bell,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Alert, SeverityLevel, AlertStatus } from "@shared/schema";

function getSeverityConfig(severity: SeverityLevel) {
  switch (severity) {
    case "CRITICAL":
      return {
        icon: AlertTriangle,
        className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
        iconClassName: "text-red-600 dark:text-red-400",
      };
    case "ATTENTION":
      return {
        icon: AlertCircle,
        className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
        iconClassName: "text-amber-600 dark:text-amber-400",
      };
    case "OK":
      return {
        icon: CheckCircle2,
        className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
        iconClassName: "text-green-600 dark:text-green-400",
      };
  }
}

function getStatusBadge(status: AlertStatus) {
  switch (status) {
    case "active":
      return <Badge variant="default">Ativo</Badge>;
    case "acknowledged":
      return <Badge variant="secondary">Reconhecido</Badge>;
    case "resolved":
      return <Badge variant="outline">Resolvido</Badge>;
  }
}

function AlertCard({ alert, onAcknowledge }: { alert: Alert; onAcknowledge: (id: string) => void }) {
  const config = getSeverityConfig(alert.severity as SeverityLevel);
  const Icon = config.icon;
  const links = alert.links as { sheet_url?: string } | null;

  return (
    <Card className="hover-elevate" data-testid={`alert-card-${alert.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className={`p-2 rounded-md ${config.className}`}>
            <Icon className={`h-5 w-5 ${config.iconClassName}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge className={config.className}>{alert.severity}</Badge>
              {getStatusBadge(alert.status as AlertStatus)}
              <span className="text-xs text-muted-foreground">
                {new Date(alert.createdAt).toLocaleDateString("pt-PT", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <p className="text-sm font-medium" data-testid={`alert-summary-${alert.id}`}>
              {alert.summary}
            </p>
            {links?.sheet_url && (
              <a
                href={links.sheet_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-2"
              >
                <ExternalLink className="h-3 w-3" />
                Ver no Google Sheets
              </a>
            )}
          </div>
          {alert.status === "active" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onAcknowledge(alert.id)}
              data-testid={`button-ack-${alert.id}`}
            >
              <Check className="h-4 w-4 mr-1" />
              Reconhecer
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AlertsSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              <Skeleton className="h-10 w-10 rounded-md" />
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState({ filter }: { filter: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="p-4 rounded-full bg-muted mb-4">
        <Bell className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium mb-1">Sem alertas</h3>
      <p className="text-sm text-muted-foreground">
        {filter === "all"
          ? "Não há alertas registados no sistema."
          : `Não há alertas ${filter === "active" ? "ativos" : filter === "CRITICAL" ? "críticos" : filter === "ATTENTION" ? "de atenção" : "OK"}.`}
      </p>
    </div>
  );
}

export default function AlertsPage() {
  const [filter, setFilter] = useState<string>("all");
  const { toast } = useToast();

  const { data: alerts, isLoading } = useQuery<Alert[]>({
    queryKey: ["/api/alerts"],
  });

  const acknowledgeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/alerts/${id}/ack`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Alerta reconhecido",
        description: "O alerta foi marcado como reconhecido.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível reconhecer o alerta.",
      });
    },
  });

  const filteredAlerts = (alerts || []).filter((alert) => {
    if (filter === "all") return true;
    if (filter === "active") return alert.status === "active";
    return alert.severity === filter;
  });

  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    const severityOrder: Record<SeverityLevel, number> = { CRITICAL: 0, ATTENTION: 1, OK: 2 };
    const statusOrder: Record<AlertStatus, number> = { active: 0, acknowledged: 1, resolved: 2 };
    
    if (a.status !== b.status) {
      return statusOrder[a.status as AlertStatus] - statusOrder[b.status as AlertStatus];
    }
    if (a.severity !== b.severity) {
      return severityOrder[a.severity as SeverityLevel] - severityOrder[b.severity as SeverityLevel];
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const alertCounts = {
    all: alerts?.length || 0,
    active: alerts?.filter((a) => a.status === "active").length || 0,
    critical: alerts?.filter((a) => a.severity === "CRITICAL").length || 0,
    attention: alerts?.filter((a) => a.severity === "ATTENTION").length || 0,
    ok: alerts?.filter((a) => a.severity === "OK").length || 0,
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-alerts-title">
          Alertas
        </h1>
        <p className="text-muted-foreground">
          Gestão de alertas do sistema
        </p>
      </div>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all">
            Todos ({alertCounts.all})
          </TabsTrigger>
          <TabsTrigger value="active" data-testid="tab-active">
            Ativos ({alertCounts.active})
          </TabsTrigger>
          <TabsTrigger value="CRITICAL" data-testid="tab-critical">
            Critical ({alertCounts.critical})
          </TabsTrigger>
          <TabsTrigger value="ATTENTION" data-testid="tab-attention">
            Attention ({alertCounts.attention})
          </TabsTrigger>
          <TabsTrigger value="OK" data-testid="tab-ok">
            OK ({alertCounts.ok})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={filter} className="mt-4">
          {isLoading ? (
            <AlertsSkeleton />
          ) : sortedAlerts.length === 0 ? (
            <EmptyState filter={filter} />
          ) : (
            <div className="space-y-4">
              {sortedAlerts.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  onAcknowledge={(id) => acknowledgeMutation.mutate(id)}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
