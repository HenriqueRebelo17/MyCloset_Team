import {
  type Event, type InsertEvent,
  type Alert, type InsertAlert, type SeverityLevel, type AlertStatus,
  type Meeting, type InsertMeeting, type MeetingStatus, type MeetingType,
  type MeetingMessage, type InsertMeetingMessage, type MessageAuthor,
  type Decision, type InsertDecision,
  type Task, type InsertTask, type TaskStatus,
  type AgentRun, type InsertAgentRun,
  type AppSetting, type InsertAppSetting,
  type LoginAttempt,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getEvent(id: string): Promise<Event | undefined>;
  getEventByRunId(runId: string): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  getAllEvents(): Promise<Event[]>;

  getAlert(id: string): Promise<Alert | undefined>;
  getAllAlerts(): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlertStatus(id: string, status: AlertStatus): Promise<Alert | undefined>;

  getMeeting(id: string): Promise<Meeting | undefined>;
  getAllMeetings(): Promise<Meeting[]>;
  createMeeting(meeting: InsertMeeting): Promise<Meeting>;
  updateMeetingStatus(id: string, status: MeetingStatus): Promise<Meeting | undefined>;

  getMeetingMessages(meetingId: string): Promise<MeetingMessage[]>;
  createMeetingMessage(message: InsertMeetingMessage): Promise<MeetingMessage>;

  getDecision(id: string): Promise<Decision | undefined>;
  getAllDecisions(): Promise<(Decision & { meeting?: Meeting })[]>;
  getDecisionsByMeeting(meetingId: string): Promise<Decision[]>;
  createDecision(decision: InsertDecision): Promise<Decision>;

  getTask(id: string): Promise<Task | undefined>;
  getAllTasks(): Promise<(Task & { meeting?: Meeting })[]>;
  getTasksByMeeting(meetingId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTaskStatus(id: string, status: TaskStatus): Promise<Task | undefined>;

  createAgentRun(run: InsertAgentRun): Promise<AgentRun>;
  getAgentRunsByMeeting(meetingId: string): Promise<AgentRun[]>;

  getSetting(key: string): Promise<AppSetting | undefined>;
  setSetting(key: string, value: string): Promise<AppSetting>;

  getLoginAttempts(ip: string): Promise<LoginAttempt | undefined>;
  recordLoginAttempt(ip: string, success: boolean): Promise<void>;
  clearLoginAttempts(ip: string): Promise<void>;

  getDashboardStats(): Promise<{
    alerts: { critical: number; attention: number; ok: number; total: number };
    meetings: { active: number; pending: number; total: number };
    decisions: { total: number; recent: Decision[] };
    tasks: { pending: number; inProgress: number; done: number; total: number };
  }>;
}

export class MemStorage implements IStorage {
  private events: Map<string, Event> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private meetings: Map<string, Meeting> = new Map();
  private meetingMessages: Map<string, MeetingMessage> = new Map();
  private decisions: Map<string, Decision> = new Map();
  private tasks: Map<string, Task> = new Map();
  private agentRuns: Map<string, AgentRun> = new Map();
  private settings: Map<string, AppSetting> = new Map();
  private loginAttempts: Map<string, LoginAttempt> = new Map();

  async getEvent(id: string): Promise<Event | undefined> {
    return this.events.get(id);
  }

  async getEventByRunId(runId: string): Promise<Event | undefined> {
    return Array.from(this.events.values()).find((e) => e.runId === runId);
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const id = randomUUID();
    const newEvent: Event = {
      id,
      runId: event.runId,
      type: event.type,
      payload: event.payload,
      createdAt: new Date(),
    };
    this.events.set(id, newEvent);
    return newEvent;
  }

  async getAllEvents(): Promise<Event[]> {
    return Array.from(this.events.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getAlert(id: string): Promise<Alert | undefined> {
    return this.alerts.get(id);
  }

  async getAllAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const newAlert: Alert = {
      id,
      severity: alert.severity as SeverityLevel,
      status: (alert.status as AlertStatus) || "active",
      summary: alert.summary,
      links: alert.links || null,
      eventId: alert.eventId || null,
      createdAt: new Date(),
    };
    this.alerts.set(id, newAlert);
    return newAlert;
  }

  async updateAlertStatus(id: string, status: AlertStatus): Promise<Alert | undefined> {
    const alert = this.alerts.get(id);
    if (!alert) return undefined;
    alert.status = status;
    this.alerts.set(id, alert);
    return alert;
  }

  async getMeeting(id: string): Promise<Meeting | undefined> {
    return this.meetings.get(id);
  }

  async getAllMeetings(): Promise<Meeting[]> {
    return Array.from(this.meetings.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createMeeting(meeting: InsertMeeting): Promise<Meeting> {
    const id = randomUUID();
    const newMeeting: Meeting = {
      id,
      type: meeting.type as MeetingType,
      title: meeting.title,
      agenda: meeting.agenda || null,
      status: (meeting.status as MeetingStatus) || "pending",
      alertId: meeting.alertId || null,
      createdAt: new Date(),
    };
    this.meetings.set(id, newMeeting);
    return newMeeting;
  }

  async updateMeetingStatus(id: string, status: MeetingStatus): Promise<Meeting | undefined> {
    const meeting = this.meetings.get(id);
    if (!meeting) return undefined;
    meeting.status = status;
    this.meetings.set(id, meeting);
    return meeting;
  }

  async getMeetingMessages(meetingId: string): Promise<MeetingMessage[]> {
    return Array.from(this.meetingMessages.values())
      .filter((m) => m.meetingId === meetingId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createMeetingMessage(message: InsertMeetingMessage): Promise<MeetingMessage> {
    const id = randomUUID();
    const newMessage: MeetingMessage = {
      id,
      meetingId: message.meetingId,
      author: message.author as MessageAuthor,
      content: message.content,
      createdAt: new Date(),
    };
    this.meetingMessages.set(id, newMessage);
    return newMessage;
  }

  async getDecision(id: string): Promise<Decision | undefined> {
    return this.decisions.get(id);
  }

  async getAllDecisions(): Promise<(Decision & { meeting?: Meeting })[]> {
    const decisions = Array.from(this.decisions.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return decisions.map((d) => ({
      ...d,
      meeting: this.meetings.get(d.meetingId),
    }));
  }

  async getDecisionsByMeeting(meetingId: string): Promise<Decision[]> {
    return Array.from(this.decisions.values())
      .filter((d) => d.meetingId === meetingId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createDecision(decision: InsertDecision): Promise<Decision> {
    const id = randomUUID();
    const newDecision: Decision = {
      id,
      meetingId: decision.meetingId,
      decision: decision.decision,
      createdAt: new Date(),
    };
    this.decisions.set(id, newDecision);
    return newDecision;
  }

  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.get(id);
  }

  async getAllTasks(): Promise<(Task & { meeting?: Meeting })[]> {
    const tasks = Array.from(this.tasks.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return tasks.map((t) => ({
      ...t,
      meeting: this.meetings.get(t.meetingId),
    }));
  }

  async getTasksByMeeting(meetingId: string): Promise<Task[]> {
    return Array.from(this.tasks.values())
      .filter((t) => t.meetingId === meetingId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createTask(task: InsertTask): Promise<Task> {
    const id = randomUUID();
    const newTask: Task = {
      id,
      meetingId: task.meetingId,
      task: task.task,
      ownerAgent: task.ownerAgent,
      status: (task.status as TaskStatus) || "pending",
      createdAt: new Date(),
    };
    this.tasks.set(id, newTask);
    return newTask;
  }

  async updateTaskStatus(id: string, status: TaskStatus): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    if (!task) return undefined;
    task.status = status;
    this.tasks.set(id, task);
    return task;
  }

  async createAgentRun(run: InsertAgentRun): Promise<AgentRun> {
    const id = randomUUID();
    const newRun: AgentRun = {
      id,
      meetingId: run.meetingId || null,
      eventId: run.eventId || null,
      agentName: run.agentName,
      prompt: run.prompt,
      output: run.output || null,
      createdAt: new Date(),
    };
    this.agentRuns.set(id, newRun);
    return newRun;
  }

  async getAgentRunsByMeeting(meetingId: string): Promise<AgentRun[]> {
    return Array.from(this.agentRuns.values())
      .filter((r) => r.meetingId === meetingId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async getSetting(key: string): Promise<AppSetting | undefined> {
    return this.settings.get(key);
  }

  async setSetting(key: string, value: string): Promise<AppSetting> {
    const existing = this.settings.get(key);
    const setting: AppSetting = {
      id: existing?.id || randomUUID(),
      key,
      value,
      updatedAt: new Date(),
    };
    this.settings.set(key, setting);
    return setting;
  }

  async getLoginAttempts(ip: string): Promise<LoginAttempt | undefined> {
    return this.loginAttempts.get(ip);
  }

  async recordLoginAttempt(ip: string, success: boolean): Promise<void> {
    const existing = this.loginAttempts.get(ip);
    if (success) {
      this.loginAttempts.delete(ip);
      return;
    }

    const attempts = (existing?.attempts || 0) + 1;
    const lockedUntil = attempts >= 5 ? new Date(Date.now() + 5 * 60 * 1000) : null;

    this.loginAttempts.set(ip, {
      id: existing?.id || randomUUID(),
      ip,
      attempts,
      lastAttempt: new Date(),
      lockedUntil,
    });
  }

  async clearLoginAttempts(ip: string): Promise<void> {
    this.loginAttempts.delete(ip);
  }

  async getDashboardStats() {
    const alerts = Array.from(this.alerts.values());
    const meetings = Array.from(this.meetings.values());
    const decisions = Array.from(this.decisions.values());
    const tasks = Array.from(this.tasks.values());

    const recentDecisions = decisions
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return {
      alerts: {
        critical: alerts.filter((a) => a.severity === "CRITICAL" && a.status === "active").length,
        attention: alerts.filter((a) => a.severity === "ATTENTION" && a.status === "active").length,
        ok: alerts.filter((a) => a.severity === "OK").length,
        total: alerts.length,
      },
      meetings: {
        active: meetings.filter((m) => m.status === "active").length,
        pending: meetings.filter((m) => m.status === "pending").length,
        total: meetings.length,
      },
      decisions: {
        total: decisions.length,
        recent: recentDecisions,
      },
      tasks: {
        pending: tasks.filter((t) => t.status === "pending").length,
        inProgress: tasks.filter((t) => t.status === "in_progress").length,
        done: tasks.filter((t) => t.status === "done").length,
        total: tasks.length,
      },
    };
  }
}

export const storage = new MemStorage();
