import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Users,
  Plus,
  Clock,
  Play,
  CheckCircle,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Meeting, MeetingStatus, MeetingType } from "@shared/schema";

function getMeetingTypeLabel(type: MeetingType): string {
  const labels: Record<MeetingType, string> = {
    triagem: "Triagem",
    incidente: "Incidente",
    weekly_review: "Weekly Review",
    custom: "Personalizada",
  };
  return labels[type] || type;
}

function getStatusConfig(status: MeetingStatus) {
  switch (status) {
    case "pending":
      return {
        label: "Pendente",
        icon: Clock,
        className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
      };
    case "active":
      return {
        label: "Ativa",
        icon: Play,
        className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
      };
    case "finalized":
      return {
        label: "Finalizada",
        icon: CheckCircle,
        className: "bg-muted text-muted-foreground",
      };
  }
}

function MeetingCard({ meeting }: { meeting: Meeting }) {
  const statusConfig = getStatusConfig(meeting.status as MeetingStatus);
  const StatusIcon = statusConfig.icon;

  return (
    <Link href={`/meetings/${meeting.id}`}>
      <Card className="hover-elevate cursor-pointer" data-testid={`meeting-card-${meeting.id}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant="outline">{getMeetingTypeLabel(meeting.type as MeetingType)}</Badge>
                <Badge className={statusConfig.className}>
                  <StatusIcon className="h-3 w-3 mr-1" />
                  {statusConfig.label}
                </Badge>
              </div>
              <h3 className="font-medium truncate" data-testid={`meeting-title-${meeting.id}`}>
                {meeting.title}
              </h3>
              {meeting.agenda && (
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                  {meeting.agenda}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-2">
                {new Date(meeting.createdAt).toLocaleDateString("pt-PT", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-muted-foreground shrink-0" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function MeetingsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {[...Array(4)].map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-16" />
              </div>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-32" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="p-4 rounded-full bg-muted mb-4">
        <Users className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium mb-1">Sem reuniões</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Crie uma nova reunião para começar a colaborar com os agentes.
      </p>
      <Link href="/meetings/new">
        <Button data-testid="button-create-first-meeting">
          <Plus className="h-4 w-4 mr-2" />
          Criar primeira reunião
        </Button>
      </Link>
    </div>
  );
}

export default function MeetingsPage() {
  const { data: meetings, isLoading } = useQuery<Meeting[]>({
    queryKey: ["/api/meetings"],
  });

  const activeMeetings = (meetings || []).filter((m) => m.status === "active");
  const pendingMeetings = (meetings || []).filter((m) => m.status === "pending");
  const finalizedMeetings = (meetings || []).filter((m) => m.status === "finalized");

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-meetings-title">
            Reuniões
          </h1>
          <p className="text-muted-foreground">
            Gestão de reuniões com agentes
          </p>
        </div>
        <Link href="/meetings/new">
          <Button data-testid="button-new-meeting">
            <Plus className="h-4 w-4 mr-2" />
            Nova Reunião
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <MeetingsSkeleton />
      ) : !meetings || meetings.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-8">
          {activeMeetings.length > 0 && (
            <section>
              <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                <Play className="h-5 w-5 text-green-600" />
                Reuniões Ativas ({activeMeetings.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {activeMeetings.map((meeting) => (
                  <MeetingCard key={meeting.id} meeting={meeting} />
                ))}
              </div>
            </section>
          )}

          {pendingMeetings.length > 0 && (
            <section>
              <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-600" />
                Pendentes ({pendingMeetings.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {pendingMeetings.map((meeting) => (
                  <MeetingCard key={meeting.id} meeting={meeting} />
                ))}
              </div>
            </section>
          )}

          {finalizedMeetings.length > 0 && (
            <section>
              <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-muted-foreground" />
                Finalizadas ({finalizedMeetings.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {finalizedMeetings.map((meeting) => (
                  <MeetingCard key={meeting.id} meeting={meeting} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
