import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { storage } from "./storage";
import {
  loginSchema,
  webhookPayloadSchema,
  insertMeetingSchema,
  insertMeetingMessageSchema,
} from "@shared/schema";
import {
  callDifyAgent,
  buildAgentPrompt,
  getConfiguredAgents,
  isDifyConfigured,
} from "./dify";
import {
  appendDecisionToSheet,
  appendTaskToSheet,
  updateTaskStatusInSheet,
  isGoogleSheetsConfigured,
} from "./google-sheets";

const SessionStore = MemoryStore(session);

const APP_PASSWORD = process.env.APP_PASSWORD || "173558";
const N8N_WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET;
const SESSION_SECRET = process.env.SESSION_SECRET || "mycloset-session-secret-change-me";

declare module "express-session" {
  interface SessionData {
    authenticated: boolean;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.session?.authenticated) {
    return next();
  }
  return res.status(401).json({ message: "Não autenticado" });
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(
    session({
      secret: SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      store: new SessionStore({
        checkPeriod: 86400000,
      }),
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  app.post("/api/login", async (req, res) => {
    try {
      const ip = getClientIp(req);
      const attempts = await storage.getLoginAttempts(ip);

      if (attempts?.lockedUntil && new Date() < attempts.lockedUntil) {
        const remainingSeconds = Math.ceil(
          (attempts.lockedUntil.getTime() - Date.now()) / 1000
        );
        return res.status(429).json({
          message: `Demasiadas tentativas. Tente novamente em ${remainingSeconds} segundos.`,
        });
      }

      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Password é obrigatória" });
      }

      const { password } = parsed.data;

      if (password === APP_PASSWORD) {
        await storage.recordLoginAttempt(ip, true);
        req.session.authenticated = true;
        return res.json({ success: true, message: "Bem-vindo Henrique" });
      }

      await storage.recordLoginAttempt(ip, false);
      const updatedAttempts = await storage.getLoginAttempts(ip);
      const remaining = 5 - (updatedAttempts?.attempts || 0);

      return res.status(401).json({
        message:
          remaining > 0
            ? `Password incorreta. ${remaining} tentativas restantes.`
            : "Conta bloqueada temporariamente.",
      });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ message: "Erro interno" });
    }
  });

  app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Erro ao terminar sessão" });
      }
      res.clearCookie("connect.sid");
      return res.json({ success: true });
    });
  });

  app.get("/api/auth/check", (req, res) => {
    if (req.session?.authenticated) {
      return res.json({ authenticated: true });
    }
    return res.status(401).json({ authenticated: false });
  });

  app.post("/api/webhooks/n8n", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (N8N_WEBHOOK_SECRET) {
        if (!authHeader || authHeader !== `Bearer ${N8N_WEBHOOK_SECRET}`) {
          return res.status(401).json({ message: "Não autorizado" });
        }
      }

      const parsed = webhookPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          message: "Payload inválido",
          errors: parsed.error.errors,
        });
      }

      const payload = parsed.data;

      const existing = await storage.getEventByRunId(payload.run_id);
      if (existing) {
        return res.json({ message: "Evento já processado", eventId: existing.id });
      }

      const event = await storage.createEvent({
        runId: payload.run_id,
        type: payload.workflow,
        payload: payload as any,
      });

      if (payload.workflow === "daily_health_check") {
        const severity = payload.severity || "OK";

        if (severity !== "OK") {
          const alert = await storage.createAlert({
            severity,
            status: "active",
            summary: payload.summary || `Daily Health Check: ${severity}`,
            links: payload.links || null,
            eventId: event.id,
          });

          if (severity === "CRITICAL") {
            const meeting = await storage.createMeeting({
              type: "incidente",
              title: `Incidente: ${payload.summary || "Alerta Crítico"}`,
              agenda: `Análise do alerta crítico:\n- ${payload.summary}\n\nMétricas 24h: ${JSON.stringify(payload.metrics_24h)}\nBaseline 7d: ${JSON.stringify(payload.baseline_7d)}`,
              status: "active",
              alertId: alert.id,
            });

            await storage.createMeetingMessage({
              meetingId: meeting.id,
              author: "System",
              content: `Reunião de incidente criada automaticamente devido a alerta CRITICAL.`,
            });
          }
        }
      } else if (payload.workflow === "weekly_report") {
        const meeting = await storage.createMeeting({
          type: "weekly_review",
          title: "Weekly Review",
          agenda: `Revisão semanal de métricas e performance.\n\nDoc URL: ${payload.doc_url || "N/A"}`,
          status: "pending",
        });

        await storage.createMeetingMessage({
          meetingId: meeting.id,
          author: "System",
          content: `Weekly Review criada automaticamente. Documento: ${payload.doc_url || "N/A"}`,
        });
      }

      return res.json({ success: true, eventId: event.id });
    } catch (error) {
      console.error("Webhook error:", error);
      return res.status(500).json({ message: "Erro ao processar webhook" });
    }
  });

  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      return res.json(stats);
    } catch (error) {
      console.error("Dashboard stats error:", error);
      return res.status(500).json({ message: "Erro ao obter estatísticas" });
    }
  });

  app.get("/api/alerts", requireAuth, async (req, res) => {
    try {
      const alerts = await storage.getAllAlerts();
      return res.json(alerts);
    } catch (error) {
      console.error("Get alerts error:", error);
      return res.status(500).json({ message: "Erro ao obter alertas" });
    }
  });

  app.post("/api/alerts/:id/ack", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const alert = await storage.updateAlertStatus(id, "acknowledged");
      if (!alert) {
        return res.status(404).json({ message: "Alerta não encontrado" });
      }
      return res.json(alert);
    } catch (error) {
      console.error("Acknowledge alert error:", error);
      return res.status(500).json({ message: "Erro ao reconhecer alerta" });
    }
  });

  app.get("/api/meetings", requireAuth, async (req, res) => {
    try {
      const meetings = await storage.getAllMeetings();
      return res.json(meetings);
    } catch (error) {
      console.error("Get meetings error:", error);
      return res.status(500).json({ message: "Erro ao obter reuniões" });
    }
  });

  app.get("/api/meetings/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const meeting = await storage.getMeeting(id);
      if (!meeting) {
        return res.status(404).json({ message: "Reunião não encontrada" });
      }
      return res.json(meeting);
    } catch (error) {
      console.error("Get meeting error:", error);
      return res.status(500).json({ message: "Erro ao obter reunião" });
    }
  });

  app.post("/api/meetings", requireAuth, async (req, res) => {
    try {
      const parsed = insertMeetingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          message: "Dados inválidos",
          errors: parsed.error.errors,
        });
      }

      const meeting = await storage.createMeeting(parsed.data);

      await storage.createMeetingMessage({
        meetingId: meeting.id,
        author: "System",
        content: `Reunião "${meeting.title}" iniciada.`,
      });

      return res.json(meeting);
    } catch (error) {
      console.error("Create meeting error:", error);
      return res.status(500).json({ message: "Erro ao criar reunião" });
    }
  });

  app.get("/api/meetings/:id/messages", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const messages = await storage.getMeetingMessages(id);
      return res.json(messages);
    } catch (error) {
      console.error("Get messages error:", error);
      return res.status(500).json({ message: "Erro ao obter mensagens" });
    }
  });

  app.post("/api/meetings/:id/messages", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { content } = req.body;

      if (!content || typeof content !== "string") {
        return res.status(400).json({ message: "Conteúdo é obrigatório" });
      }

      const meeting = await storage.getMeeting(id);
      if (!meeting) {
        return res.status(404).json({ message: "Reunião não encontrada" });
      }

      if (meeting.status === "finalized") {
        return res.status(400).json({ message: "Reunião já finalizada" });
      }

      if (meeting.status === "pending") {
        await storage.updateMeetingStatus(id, "active");
      }

      const message = await storage.createMeetingMessage({
        meetingId: id,
        author: "Henrique",
        content,
      });

      return res.json(message);
    } catch (error) {
      console.error("Send message error:", error);
      return res.status(500).json({ message: "Erro ao enviar mensagem" });
    }
  });

  app.post("/api/meetings/:id/run-round", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;

      const meeting = await storage.getMeeting(id);
      if (!meeting) {
        return res.status(404).json({ message: "Reunião não encontrada" });
      }

      if (meeting.status === "finalized") {
        return res.status(400).json({ message: "Reunião já finalizada" });
      }

      const messages = await storage.getMeetingMessages(id);
      const context = messages
        .map((m) => `${m.author}: ${m.content}`)
        .join("\n\n");

      const agentsToCall = ["Analytics", "Product", "Marketing"] as const;
      const responses: string[] = [];

      await storage.createMeetingMessage({
        meetingId: id,
        author: "System",
        content: "A iniciar round de agentes...",
      });

      for (const agentName of agentsToCall) {
        const prompt = buildAgentPrompt(agentName, context, meeting.title, meeting.agenda);
        
        await storage.createAgentRun({
          meetingId: id,
          agentName,
          prompt,
        });

        const response = await callDifyAgent(agentName, prompt);
        responses.push(`${agentName}: ${response.answer}`);

        await storage.createMeetingMessage({
          meetingId: id,
          author: agentName,
          content: response.answer,
        });
      }

      const amaraPrompt = buildAgentPrompt(
        "Amara",
        context + "\n\n" + responses.join("\n\n"),
        meeting.title,
        meeting.agenda
      );

      await storage.createAgentRun({
        meetingId: id,
        agentName: "Amara",
        prompt: amaraPrompt,
      });

      const amaraResponse = await callDifyAgent("Amara", amaraPrompt);

      await storage.createMeetingMessage({
        meetingId: id,
        author: "Amara",
        content: amaraResponse.answer,
      });

      return res.json({ success: true, message: "Round concluído" });
    } catch (error) {
      console.error("Run round error:", error);
      return res.status(500).json({ message: "Erro ao executar round" });
    }
  });

  app.post("/api/meetings/:id/finalize", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;

      const meeting = await storage.getMeeting(id);
      if (!meeting) {
        return res.status(404).json({ message: "Reunião não encontrada" });
      }

      if (meeting.status === "finalized") {
        return res.status(400).json({ message: "Reunião já finalizada" });
      }

      const messages = await storage.getMeetingMessages(id);
      const context = messages
        .map((m) => `${m.author}: ${m.content}`)
        .join("\n\n");

      const finalPrompt = `
Com base em toda a discussão desta reunião, gera um resumo final com:

1. DECISÕES (máx 3 decisões concretas)
2. TASKS (máx 5 tarefas específicas, cada uma com responsável sugerido entre: Henrique, Analytics, Product, Marketing)
3. NOTA PARA O HENRIQUE (máx 6 linhas de resumo executivo)

Discussão:
${context}

Formata a resposta claramente com headers para cada secção.
`;

      const finalResponse = await callDifyAgent("Amara", finalPrompt);

      await storage.createMeetingMessage({
        meetingId: id,
        author: "Amara",
        content: `--- RESUMO FINAL ---\n\n${finalResponse.answer}`,
      });

      const sheetsConfigured = await isGoogleSheetsConfigured();
      
      const decisionMatches = finalResponse.answer.match(/(?:decisão|decision)[:\s]*([^\n]+)/gi) || [];
      for (const match of decisionMatches.slice(0, 3)) {
        const decisionText = match.replace(/(?:decisão|decision)[:\s]*/i, "").trim();
        if (decisionText) {
          const newDecision = await storage.createDecision({
            meetingId: id,
            decision: decisionText,
          });
          
          // Write to Google Sheets if configured
          if (sheetsConfigured) {
            try {
              await appendDecisionToSheet({
                id: newDecision.id,
                meetingId: id,
                meetingTitle: meeting.title,
                decision: decisionText,
                createdAt: new Date().toISOString(),
              });
            } catch (sheetsError) {
              console.error("Failed to write decision to Sheets:", sheetsError);
            }
          }
        }
      }

      const taskMatches = finalResponse.answer.match(/(?:task|tarefa)[:\s]*([^\n]+)/gi) || [];
      for (const match of taskMatches.slice(0, 5)) {
        const taskText = match.replace(/(?:task|tarefa)[:\s]*/i, "").trim();
        if (taskText) {
          const ownerMatch = taskText.match(/\(([^)]+)\)/);
          const owner = ownerMatch ? ownerMatch[1] : "Henrique";
          const cleanTask = taskText.replace(/\([^)]+\)/, "").trim();
          
          const newTask = await storage.createTask({
            meetingId: id,
            task: cleanTask,
            ownerAgent: owner,
            status: "pending",
          });
          
          // Write to Google Sheets if configured
          if (sheetsConfigured) {
            try {
              await appendTaskToSheet({
                id: newTask.id,
                meetingId: id,
                meetingTitle: meeting.title,
                task: cleanTask,
                ownerAgent: owner,
                status: "pending",
                createdAt: new Date().toISOString(),
              });
            } catch (sheetsError) {
              console.error("Failed to write task to Sheets:", sheetsError);
            }
          }
        }
      }

      await storage.updateMeetingStatus(id, "finalized");

      await storage.createMeetingMessage({
        meetingId: id,
        author: "System",
        content: "Reunião finalizada. Decisões e tasks registadas.",
      });

      return res.json({ success: true, message: "Reunião finalizada" });
    } catch (error) {
      console.error("Finalize meeting error:", error);
      return res.status(500).json({ message: "Erro ao finalizar reunião" });
    }
  });

  app.get("/api/decisions", requireAuth, async (req, res) => {
    try {
      const decisions = await storage.getAllDecisions();
      return res.json(decisions);
    } catch (error) {
      console.error("Get decisions error:", error);
      return res.status(500).json({ message: "Erro ao obter decisões" });
    }
  });

  app.get("/api/tasks", requireAuth, async (req, res) => {
    try {
      const tasks = await storage.getAllTasks();
      return res.json(tasks);
    } catch (error) {
      console.error("Get tasks error:", error);
      return res.status(500).json({ message: "Erro ao obter tasks" });
    }
  });

  app.patch("/api/tasks/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !["pending", "in_progress", "done"].includes(status)) {
        return res.status(400).json({ message: "Status inválido" });
      }

      const task = await storage.updateTaskStatus(id, status);
      if (!task) {
        return res.status(404).json({ message: "Task não encontrada" });
      }

      // Update status in Google Sheets if configured
      const sheetsConfigured = await isGoogleSheetsConfigured();
      if (sheetsConfigured) {
        try {
          await updateTaskStatusInSheet(id, status);
        } catch (sheetsError) {
          console.error("Failed to update task status in Sheets:", sheetsError);
        }
      }

      return res.json(task);
    } catch (error) {
      console.error("Update task error:", error);
      return res.status(500).json({ message: "Erro ao atualizar task" });
    }
  });

  app.get("/api/settings", requireAuth, async (req, res) => {
    try {
      const spreadsheetId = await storage.getSetting("spreadsheet_id");
      const saveTranscripts = await storage.getSetting("save_transcripts");

      return res.json({
        google: {
          spreadsheetId: spreadsheetId?.value || null,
          isConfigured: !!spreadsheetId?.value,
        },
        dify: {
          isConfigured: isDifyConfigured(),
          agents: getConfiguredAgents(),
        },
        webhook: {
          secret: !!N8N_WEBHOOK_SECRET,
        },
        saveTranscripts: saveTranscripts?.value === "true",
      });
    } catch (error) {
      console.error("Get settings error:", error);
      return res.status(500).json({ message: "Erro ao obter configurações" });
    }
  });

  app.post("/api/settings/google", requireAuth, async (req, res) => {
    try {
      const { spreadsheetId, serviceAccountJson } = req.body;

      if (spreadsheetId) {
        await storage.setSetting("spreadsheet_id", spreadsheetId);
      }

      if (serviceAccountJson) {
        await storage.setSetting("google_service_account", serviceAccountJson);
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("Save google settings error:", error);
      return res.status(500).json({ message: "Erro ao guardar configurações" });
    }
  });

  app.post("/api/settings/google/create-tabs", requireAuth, async (req, res) => {
    try {
      return res.json({
        success: true,
        message: "Tabs criadas (simulação - implementar com Google API)",
      });
    } catch (error) {
      console.error("Create tabs error:", error);
      return res.status(500).json({ message: "Erro ao criar tabs" });
    }
  });

  app.post("/api/settings/transcripts", requireAuth, async (req, res) => {
    try {
      const { enabled } = req.body;
      await storage.setSetting("save_transcripts", enabled ? "true" : "false");
      return res.json({ success: true });
    } catch (error) {
      console.error("Toggle transcripts error:", error);
      return res.status(500).json({ message: "Erro ao atualizar configuração" });
    }
  });

  return httpServer;
}
