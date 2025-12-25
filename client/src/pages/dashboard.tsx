import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Users,
  CheckSquare,
  Plus,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Alert, Meeting, Decision } from "@shared/schema";

interface DashboardStats {
  alerts: {
    critical: number;
    attention: number;
    ok: number;
    total: number;
  };
  meetings: {
    active: number;
    pending: number;
    total: number;
  };
  decisions: {
    total: number;
    recent: Decision[];
  };
  tasks: {
    pending: number;
    inProgress: number;
    done: number;
    total: number;
  };
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  href,
  children,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon: React.ElementType;
  href?: string;
  children?: React.ReactNode;
}) {
  const content = (
    <Card className="hover-elevate">
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
        {children}
      </CardContent>
    </Card>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}

function AlertBadges({ alerts }: { alerts: DashboardStats["alerts"] }) {
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {alerts.critical > 0 && (
        <Badge variant="destructive" className="gap-1">
          <AlertTriangle className="h-3 w-3" />
          {alerts.critical} Critical
        </Badge>
      )}
      {alerts.attention > 0 && (
        <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
          <AlertCircle className="h-3 w-3" />
          {alerts.attention} Attention
        </Badge>
      )}
      {alerts.ok > 0 && (
        <Badge variant="secondary" className="gap-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
          <CheckCircle2 className="h-3 w-3" />
          {alerts.ok} OK
        </Badge>
      )}
    </div>
  );
}

function RecentDecisions({ decisions }: { decisions: Decision[] }) {
  if (decisions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        Ainda não há decisões registadas.
      </p>
    );
  }

  return (
    <div className="space-y-3 mt-4">
      {decisions.map((decision) => (
        <div
          key={decision.id}
          className="flex items-start gap-3 p-3 rounded-md bg-muted/50"
          data-testid={`decision-item-${decision.id}`}
        >
          <CheckSquare className="h-4 w-4 text-primary mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm line-clamp-2">{decision.decision}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {new Date(decision.createdAt).toLocaleDateString("pt-PT", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Dashboard</h1>
            <p className="text-muted-foreground">Visão geral do sistema</p>
          </div>
        </div>
        <DashboardSkeleton />
      </div>
    );
  }

  const defaultStats: DashboardStats = {
    alerts: { critical: 0, attention: 0, ok: 0, total: 0 },
    meetings: { active: 0, pending: 0, total: 0 },
    decisions: { total: 0, recent: [] },
    tasks: { pending: 0, inProgress: 0, done: 0, total: 0 },
  };

  const data = stats || defaultStats;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-dashboard-title">
            Dashboard
          </h1>
          <p className="text-muted-foreground">
            Visão geral do sistema
          </p>
        </div>
        <Link href="/meetings/new">
          <Button data-testid="button-new-meeting">
            <Plus className="h-4 w-4 mr-2" />
            Nova Reunião
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Alertas"
          value={data.alerts.total}
          icon={AlertCircle}
          href="/alerts"
        >
          <AlertBadges alerts={data.alerts} />
        </StatCard>

        <StatCard
          title="Reuniões Ativas"
          value={data.meetings.active}
          description={`${data.meetings.pending} pendentes de ${data.meetings.total} total`}
          icon={Users}
          href="/meetings"
        />

        <StatCard
          title="Decisões"
          value={data.decisions.total}
          description="Total de decisões tomadas"
          icon={CheckSquare}
          href="/decisions"
        />

        <StatCard
          title="Tasks"
          value={data.tasks.total}
          description={`${data.tasks.pending} pendentes, ${data.tasks.inProgress} em progresso`}
          icon={CheckSquare}
          href="/decisions?tab=tasks"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Decisões Recentes</CardTitle>
              <CardDescription>Últimas 5 decisões tomadas</CardDescription>
            </div>
            <Link href="/decisions">
              <Button variant="ghost" size="sm" className="gap-1">
                Ver todas
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <RecentDecisions decisions={data.decisions.recent} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Ações Rápidas</CardTitle>
              <CardDescription>Operações frequentes</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/meetings/new" className="block">
              <Button variant="outline" className="w-full justify-start gap-2">
                <Plus className="h-4 w-4" />
                Criar nova reunião
              </Button>
            </Link>
            <Link href="/alerts" className="block">
              <Button variant="outline" className="w-full justify-start gap-2">
                <AlertCircle className="h-4 w-4" />
                Ver alertas ativos
              </Button>
            </Link>
            <Link href="/settings" className="block">
              <Button variant="outline" className="w-full justify-start gap-2">
                <CheckSquare className="h-4 w-4" />
                Configurar integrações
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
