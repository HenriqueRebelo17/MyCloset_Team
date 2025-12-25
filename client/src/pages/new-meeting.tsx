import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { MeetingType } from "@shared/schema";

const meetingSchema = z.object({
  title: z.string().min(1, "O título é obrigatório").max(200, "O título é muito longo"),
  type: z.enum(["triagem", "incidente", "weekly_review", "custom"]),
  agenda: z.string().optional(),
});

type MeetingFormValues = z.infer<typeof meetingSchema>;

const meetingTypeOptions: { value: MeetingType; label: string; description: string }[] = [
  {
    value: "triagem",
    label: "Triagem",
    description: "Para analisar alertas e determinar próximos passos",
  },
  {
    value: "incidente",
    label: "Incidente",
    description: "Para responder a situações críticas urgentes",
  },
  {
    value: "weekly_review",
    label: "Weekly Review",
    description: "Revisão semanal de métricas e desempenho",
  },
  {
    value: "custom",
    label: "Personalizada",
    description: "Reunião com agenda customizada",
  },
];

export default function NewMeetingPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<MeetingFormValues>({
    resolver: zodResolver(meetingSchema),
    defaultValues: {
      title: "",
      type: "custom",
      agenda: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: MeetingFormValues) => {
      const res = await apiRequest("POST", "/api/meetings", {
        ...data,
        status: "active",
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Reunião criada",
        description: "A reunião foi criada com sucesso.",
      });
      setLocation(`/meetings/${data.id}`);
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível criar a reunião.",
      });
    },
  });

  const onSubmit = (data: MeetingFormValues) => {
    createMutation.mutate(data);
  };

  const selectedType = form.watch("type");

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/meetings">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-new-meeting-title">
            Nova Reunião
          </h1>
          <p className="text-muted-foreground">
            Configure e inicie uma nova reunião com os agentes
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detalhes da Reunião</CardTitle>
          <CardDescription>
            Preencha as informações para criar uma nova reunião
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Reunião</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-type">
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {meetingTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {meetingTypeOptions.find((o) => o.value === selectedType)?.description}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Título</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: Análise de métricas Q4"
                        data-testid="input-title"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Um título descritivo para identificar a reunião
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="agenda"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agenda (opcional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Descreva os tópicos a discutir..."
                        className="min-h-[120px]"
                        data-testid="input-agenda"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Lista de tópicos ou perguntas para a reunião
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-3 pt-4">
                <Link href="/meetings">
                  <Button type="button" variant="outline">
                    Cancelar
                  </Button>
                </Link>
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  data-testid="button-create"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      A criar...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Reunião
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
