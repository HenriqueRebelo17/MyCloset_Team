import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Settings,
  Database,
  Key,
  CheckCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
  FileSpreadsheet,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const googleSettingsSchema = z.object({
  spreadsheetId: z.string().min(1, "O Spreadsheet ID é obrigatório"),
  serviceAccountJson: z.string().optional(),
});

type GoogleSettingsValues = z.infer<typeof googleSettingsSchema>;

interface SettingsData {
  google: {
    spreadsheetId: string | null;
    isConfigured: boolean;
  };
  dify: {
    isConfigured: boolean;
    agents: {
      name: string;
      configured: boolean;
    }[];
  };
  webhook: {
    secret: boolean;
  };
  saveTranscripts: boolean;
}

function StatusBadge({ configured }: { configured: boolean }) {
  return configured ? (
    <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 gap-1">
      <CheckCircle className="h-3 w-3" />
      Configurado
    </Badge>
  ) : (
    <Badge variant="secondary" className="gap-1">
      <AlertCircle className="h-3 w-3" />
      Não configurado
    </Badge>
  );
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [isCreatingTabs, setIsCreatingTabs] = useState(false);

  const { data: settings, isLoading } = useQuery<SettingsData>({
    queryKey: ["/api/settings"],
  });

  const googleForm = useForm<GoogleSettingsValues>({
    resolver: zodResolver(googleSettingsSchema),
    defaultValues: {
      spreadsheetId: settings?.google.spreadsheetId || "",
      serviceAccountJson: "",
    },
  });

  const saveGoogleMutation = useMutation({
    mutationFn: async (data: GoogleSettingsValues) => {
      const res = await apiRequest("POST", "/api/settings/google", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Configurações guardadas",
        description: "As configurações do Google Sheets foram atualizadas.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível guardar as configurações.",
      });
    },
  });

  const createTabsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/settings/google/create-tabs", {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Tabs criadas",
        description: "As tabs foram criadas no Google Sheets.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível criar as tabs.",
      });
    },
  });

  const toggleTranscriptsMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await apiRequest("POST", "/api/settings/transcripts", { enabled });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Configuração atualizada",
        description: "A opção de guardar transcrições foi atualizada.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível atualizar a configuração.",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Configuração</h1>
          <p className="text-muted-foreground">Gerir integrações e preferências</p>
        </div>
        <SettingsSkeleton />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-settings-title">
          Configuração
        </h1>
        <p className="text-muted-foreground">
          Gerir integrações e preferências do sistema
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-green-600" />
              <div>
                <CardTitle>Google Sheets</CardTitle>
                <CardDescription>
                  Configurar integração para guardar dados
                </CardDescription>
              </div>
            </div>
            <StatusBadge configured={settings?.google.isConfigured || false} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <Form {...googleForm}>
            <form
              onSubmit={googleForm.handleSubmit((data) => saveGoogleMutation.mutate(data))}
              className="space-y-4"
            >
              <FormField
                control={googleForm.control}
                name="spreadsheetId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Spreadsheet ID</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                        data-testid="input-spreadsheet-id"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      O ID pode ser encontrado no URL do Google Sheets após /d/
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={googleForm.control}
                name="serviceAccountJson"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Service Account JSON (opcional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder='{"type": "service_account", ...}'
                        className="font-mono text-sm min-h-[120px]"
                        data-testid="input-service-account"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Cole o conteúdo completo do ficheiro JSON da Service Account
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  disabled={saveGoogleMutation.isPending}
                  data-testid="button-save-google"
                >
                  {saveGoogleMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      A guardar...
                    </>
                  ) : (
                    "Guardar Configurações"
                  )}
                </Button>

                {settings?.google.isConfigured && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => createTabsMutation.mutate()}
                    disabled={createTabsMutation.isPending}
                    data-testid="button-create-tabs"
                  >
                    {createTabsMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        A criar...
                      </>
                    ) : (
                      "Criar Tabs Automaticamente"
                    )}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Key className="h-5 w-5 text-purple-600" />
              <div>
                <CardTitle>Agentes Dify</CardTitle>
                <CardDescription>
                  Estado da configuração dos agentes IA
                </CardDescription>
              </div>
            </div>
            <StatusBadge configured={settings?.dify.isConfigured || false} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {settings?.dify.agents.map((agent) => (
              <div
                key={agent.name}
                className="flex items-center justify-between p-3 rounded-md bg-muted/50"
              >
                <span className="font-medium">{agent.name}</span>
                <StatusBadge configured={agent.configured} />
              </div>
            ))}
          </div>
          <Alert className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Configuração via ambiente</AlertTitle>
            <AlertDescription>
              As API keys dos agentes são configuradas através de variáveis de ambiente
              (DIFY_API_KEY_*) por razões de segurança.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-blue-600" />
              <div>
                <CardTitle>Webhook n8n</CardTitle>
                <CardDescription>
                  Endpoint para receber eventos do n8n
                </CardDescription>
              </div>
            </div>
            <StatusBadge configured={settings?.webhook.secret || false} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 rounded-md bg-muted font-mono text-sm break-all">
            POST /api/webhooks/n8n
          </div>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Autenticação</AlertTitle>
            <AlertDescription>
              O webhook requer um header Authorization: Bearer &lt;N8N_WEBHOOK_SECRET&gt;
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5" />
            <div>
              <CardTitle>Preferências</CardTitle>
              <CardDescription>
                Opções adicionais do sistema
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Guardar Transcrições</p>
              <p className="text-sm text-muted-foreground">
                Guardar o histórico completo de mensagens no Google Sheets
              </p>
            </div>
            <Switch
              checked={settings?.saveTranscripts || false}
              onCheckedChange={(checked) => toggleTranscriptsMutation.mutate(checked)}
              disabled={toggleTranscriptsMutation.isPending}
              data-testid="switch-transcripts"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
