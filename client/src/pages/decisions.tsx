import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearch } from "wouter";
import {
  CheckSquare,
  ListTodo,
  ExternalLink,
  CheckCircle,
  Circle,
  Clock,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Decision, Task, TaskStatus, Meeting } from "@shared/schema";

interface DecisionWithMeeting extends Decision {
  meeting?: Meeting;
}

interface TaskWithMeeting extends Task {
  meeting?: Meeting;
}

function getStatusConfig(status: TaskStatus) {
  switch (status) {
    case "pending":
      return {
        label: "Pendente",
        icon: Circle,
        className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
      };
    case "in_progress":
      return {
        label: "Em Progresso",
        icon: Clock,
        className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
      };
    case "done":
      return {
        label: "Concluída",
        icon: CheckCircle,
        className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
      };
  }
}

function DecisionsTable({ decisions }: { decisions: DecisionWithMeeting[] }) {
  if (decisions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="p-4 rounded-full bg-muted mb-4">
          <CheckSquare className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium mb-1">Sem decisões</h3>
        <p className="text-sm text-muted-foreground">
          As decisões serão listadas aqui após finalizar reuniões.
        </p>
      </div>
    );
  }

  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-32">Data</TableHead>
            <TableHead className="w-40">Reunião</TableHead>
            <TableHead>Decisão</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {decisions.map((decision) => (
            <TableRow key={decision.id} data-testid={`decision-row-${decision.id}`}>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(decision.createdAt).toLocaleDateString("pt-PT", {
                  day: "numeric",
                  month: "short",
                })}
              </TableCell>
              <TableCell>
                {decision.meeting ? (
                  <Link href={`/meetings/${decision.meetingId}`}>
                    <Button variant="ghost" className="p-0 h-auto text-sm text-primary hover:underline">
                      {decision.meeting.title}
                    </Button>
                  </Link>
                ) : (
                  <span className="text-sm text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell className="text-sm">{decision.decision}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function TasksTable({
  tasks,
  onUpdateStatus,
  isUpdating,
}: {
  tasks: TaskWithMeeting[];
  onUpdateStatus: (id: string, status: TaskStatus) => void;
  isUpdating: boolean;
}) {
  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="p-4 rounded-full bg-muted mb-4">
          <ListTodo className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium mb-1">Sem tasks</h3>
        <p className="text-sm text-muted-foreground">
          As tasks serão listadas aqui após finalizar reuniões.
        </p>
      </div>
    );
  }

  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-32">Data</TableHead>
            <TableHead className="w-32">Reunião</TableHead>
            <TableHead>Task</TableHead>
            <TableHead className="w-32">Responsável</TableHead>
            <TableHead className="w-40">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => {
            const statusConfig = getStatusConfig(task.status as TaskStatus);
            return (
              <TableRow key={task.id} data-testid={`task-row-${task.id}`}>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(task.createdAt).toLocaleDateString("pt-PT", {
                    day: "numeric",
                    month: "short",
                  })}
                </TableCell>
                <TableCell>
                  {task.meeting ? (
                    <Link href={`/meetings/${task.meetingId}`}>
                      <Button variant="ghost" className="p-0 h-auto text-sm text-primary hover:underline">
                        {task.meeting.title}
                      </Button>
                    </Link>
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="text-sm">{task.task}</TableCell>
                <TableCell>
                  <Badge variant="outline">{task.ownerAgent}</Badge>
                </TableCell>
                <TableCell>
                  <Select
                    value={task.status}
                    onValueChange={(value) => onUpdateStatus(task.id, value as TaskStatus)}
                    disabled={isUpdating}
                  >
                    <SelectTrigger
                      className="w-full"
                      data-testid={`select-status-${task.id}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pendente</SelectItem>
                      <SelectItem value="in_progress">Em Progresso</SelectItem>
                      <SelectItem value="done">Concluída</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function DecisionsSkeleton() {
  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-32">Data</TableHead>
            <TableHead className="w-40">Reunião</TableHead>
            <TableHead>Decisão</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...Array(5)].map((_, i) => (
            <TableRow key={i}>
              <TableCell>
                <Skeleton className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-24" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-full" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function DecisionsPage() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialTab = params.get("tab") || "decisions";
  const [activeTab, setActiveTab] = useState(initialTab);
  const { toast } = useToast();

  const { data: decisions, isLoading: decisionsLoading } = useQuery<DecisionWithMeeting[]>({
    queryKey: ["/api/decisions"],
  });

  const { data: tasks, isLoading: tasksLoading } = useQuery<TaskWithMeeting[]>({
    queryKey: ["/api/tasks"],
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) => {
      const res = await apiRequest("PATCH", `/api/tasks/${id}`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Task atualizada",
        description: "O status da task foi atualizado.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível atualizar a task.",
      });
    },
  });

  const taskStats = {
    pending: tasks?.filter((t) => t.status === "pending").length || 0,
    inProgress: tasks?.filter((t) => t.status === "in_progress").length || 0,
    done: tasks?.filter((t) => t.status === "done").length || 0,
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-decisions-title">
          Decisões & Tasks
        </h1>
        <p className="text-muted-foreground">
          Histórico de decisões e gestão de tasks
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Decisões
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{decisions?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tasks Pendentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{taskStats.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Em Progresso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{taskStats.inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Concluídas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{taskStats.done}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="decisions" data-testid="tab-decisions">
            <CheckSquare className="h-4 w-4 mr-2" />
            Decisões ({decisions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="tasks" data-testid="tab-tasks">
            <ListTodo className="h-4 w-4 mr-2" />
            Tasks ({tasks?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="decisions" className="mt-4">
          {decisionsLoading ? (
            <DecisionsSkeleton />
          ) : (
            <DecisionsTable decisions={decisions || []} />
          )}
        </TabsContent>

        <TabsContent value="tasks" className="mt-4">
          {tasksLoading ? (
            <DecisionsSkeleton />
          ) : (
            <TasksTable
              tasks={tasks || []}
              onUpdateStatus={(id, status) => updateTaskMutation.mutate({ id, status })}
              isUpdating={updateTaskMutation.isPending}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
