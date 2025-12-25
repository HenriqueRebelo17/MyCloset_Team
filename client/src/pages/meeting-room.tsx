import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import {
  ArrowLeft,
  Send,
  Play,
  CheckCircle,
  Loader2,
  User,
  Bot,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Meeting, MeetingMessage, MessageAuthor } from "@shared/schema";

const agents = [
  { name: "Amara", role: "CEO/COO", color: "bg-purple-500" },
  { name: "Analytics", role: "Analytics Manager", color: "bg-blue-500" },
  { name: "Product", role: "Product Manager", color: "bg-green-500" },
  { name: "Marketing", role: "Marketing Manager", color: "bg-orange-500" },
];

function getAgentColor(author: MessageAuthor): string {
  switch (author) {
    case "Amara":
      return "bg-purple-500";
    case "Analytics":
      return "bg-blue-500";
    case "Product":
      return "bg-green-500";
    case "Marketing":
      return "bg-orange-500";
    case "System":
      return "bg-muted";
    default:
      return "bg-primary";
  }
}

function getAgentInitials(author: MessageAuthor): string {
  switch (author) {
    case "Amara":
      return "AM";
    case "Analytics":
      return "AN";
    case "Product":
      return "PM";
    case "Marketing":
      return "MK";
    case "System":
      return "SY";
    case "Henrique":
      return "HE";
    default:
      return "??";
  }
}

function MessageBubble({ message }: { message: MeetingMessage }) {
  const isHenrique = message.author === "Henrique";
  const isSystem = message.author === "System";

  if (isSystem) {
    return (
      <div className="flex justify-center my-4" data-testid={`message-${message.id}`}>
        <div className="bg-muted px-4 py-2 rounded-full text-sm text-muted-foreground">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex gap-3 ${isHenrique ? "flex-row-reverse" : ""}`}
      data-testid={`message-${message.id}`}
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium text-white shrink-0 ${getAgentColor(message.author as MessageAuthor)}`}
      >
        {getAgentInitials(message.author as MessageAuthor)}
      </div>
      <div
        className={`max-w-[75%] ${isHenrique ? "items-end" : "items-start"}`}
      >
        <div
          className={`rounded-lg px-4 py-2 ${
            isHenrique
              ? "bg-primary text-primary-foreground"
              : "bg-card border"
          }`}
        >
          {!isHenrique && (
            <p className="text-xs font-medium mb-1 text-muted-foreground">
              {message.author}
            </p>
          )}
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>
        <p className="text-xs text-muted-foreground mt-1 px-1">
          {new Date(message.createdAt).toLocaleTimeString("pt-PT", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}

function AgentPanel({
  meeting,
  isRunning,
  onRunRound,
  onFinalize,
}: {
  meeting: Meeting;
  isRunning: boolean;
  onRunRound: () => void;
  onFinalize: () => void;
}) {
  const [expandedAgents, setExpandedAgents] = useState<string[]>(["Amara"]);

  const toggleAgent = (name: string) => {
    setExpandedAgents((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const isFinalized = meeting.status === "finalized";

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <h2 className="font-semibold">Agentes</h2>
        <p className="text-sm text-muted-foreground">
          {isFinalized ? "Reunião finalizada" : "Gerir participação dos agentes"}
        </p>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-3">
          {agents.map((agent) => (
            <Collapsible
              key={agent.name}
              open={expandedAgents.includes(agent.name)}
              onOpenChange={() => toggleAgent(agent.name)}
            >
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="p-3 cursor-pointer">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium text-white ${agent.color}`}
                        >
                          {getAgentInitials(agent.name as MessageAuthor)}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{agent.name}</p>
                          <p className="text-xs text-muted-foreground">{agent.role}</p>
                        </div>
                      </div>
                      {expandedAgents.includes(agent.name) ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="px-3 pb-3 pt-0">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <span className="text-xs text-muted-foreground">Pronto</span>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          ))}
        </div>
      </ScrollArea>

      {!isFinalized && (
        <div className="p-4 border-t space-y-3">
          <Button
            className="w-full"
            onClick={onRunRound}
            disabled={isRunning}
            data-testid="button-run-round"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                A processar...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run Round
              </>
            )}
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={onFinalize}
            disabled={isRunning}
            data-testid="button-finalize"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Finalizar Reunião
          </Button>
        </div>
      )}
    </div>
  );
}

function MeetingRoomSkeleton() {
  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b">
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="flex-1 p-4 space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-20 w-2/3 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
      <div className="w-80 border-l">
        <div className="p-4 border-b">
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="p-4 space-y-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function MeetingRoomPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: meeting, isLoading: meetingLoading } = useQuery<Meeting>({
    queryKey: ["/api/meetings", id],
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<MeetingMessage[]>({
    queryKey: ["/api/meetings", id, "messages"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", `/api/meetings/${id}/messages`, { content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings", id, "messages"] });
      setMessage("");
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível enviar a mensagem.",
      });
    },
  });

  const runRoundMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/meetings/${id}/run-round`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings", id, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/meetings", id] });
      toast({
        title: "Round concluído",
        description: "Os agentes responderam à discussão.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível executar o round.",
      });
    },
  });

  const finalizeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/meetings/${id}/finalize`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/meetings", id, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Reunião finalizada",
        description: "As decisões e tasks foram registadas.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível finalizar a reunião.",
      });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (meetingLoading || messagesLoading) {
    return (
      <div className="h-full">
        <MeetingRoomSkeleton />
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">Reunião não encontrada</h2>
        <p className="text-muted-foreground mb-4">
          A reunião que procura não existe ou foi removida.
        </p>
        <Link href="/meetings">
          <Button>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar às reuniões
          </Button>
        </Link>
      </div>
    );
  }

  const isFinalized = meeting.status === "finalized";

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-4 border-b flex items-center gap-4">
          <Link href="/meetings">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold truncate" data-testid="text-meeting-title">
              {meeting.title}
            </h1>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{meeting.type}</Badge>
              <Badge variant={isFinalized ? "secondary" : "default"}>
                {isFinalized ? "Finalizada" : "Ativa"}
              </Badge>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4 max-w-3xl mx-auto">
            {messages?.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {!isFinalized && (
          <div className="p-4 border-t">
            <div className="flex gap-2 max-w-3xl mx-auto">
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escreva uma mensagem..."
                className="resize-none min-h-[44px]"
                rows={1}
                data-testid="input-message"
              />
              <Button
                onClick={handleSendMessage}
                disabled={!message.trim() || sendMessageMutation.isPending}
                data-testid="button-send"
              >
                {sendMessageMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="w-80 border-l hidden lg:flex flex-col">
        <AgentPanel
          meeting={meeting}
          isRunning={runRoundMutation.isPending}
          onRunRound={() => runRoundMutation.mutate()}
          onFinalize={() => finalizeMutation.mutate()}
        />
      </div>
    </div>
  );
}
