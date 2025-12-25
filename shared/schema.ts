import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  runId: text("run_id").notNull().unique(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
});

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;

export type SeverityLevel = "OK" | "ATTENTION" | "CRITICAL";
export type AlertStatus = "active" | "acknowledged" | "resolved";

export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  severity: text("severity").notNull().$type<SeverityLevel>(),
  status: text("status").notNull().$type<AlertStatus>().default("active"),
  summary: text("summary").notNull(),
  links: jsonb("links"),
  eventId: varchar("event_id").references(() => events.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type Alert = typeof alerts.$inferSelect;

export type MeetingType = "triagem" | "incidente" | "weekly_review" | "custom";
export type MeetingStatus = "pending" | "active" | "finalized";

export const meetings = pgTable("meetings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull().$type<MeetingType>(),
  title: text("title").notNull(),
  agenda: text("agenda"),
  status: text("status").notNull().$type<MeetingStatus>().default("pending"),
  alertId: varchar("alert_id").references(() => alerts.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMeetingSchema = createInsertSchema(meetings).omit({
  id: true,
  createdAt: true,
});

export type InsertMeeting = z.infer<typeof insertMeetingSchema>;
export type Meeting = typeof meetings.$inferSelect;

export type MessageAuthor = "Henrique" | "Amara" | "Analytics" | "Product" | "Marketing" | "System";

export const meetingMessages = pgTable("meeting_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").notNull().references(() => meetings.id),
  author: text("author").notNull().$type<MessageAuthor>(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMeetingMessageSchema = createInsertSchema(meetingMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertMeetingMessage = z.infer<typeof insertMeetingMessageSchema>;
export type MeetingMessage = typeof meetingMessages.$inferSelect;

export const decisions = pgTable("decisions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").notNull().references(() => meetings.id),
  decision: text("decision").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDecisionSchema = createInsertSchema(decisions).omit({
  id: true,
  createdAt: true,
});

export type InsertDecision = z.infer<typeof insertDecisionSchema>;
export type Decision = typeof decisions.$inferSelect;

export type TaskStatus = "pending" | "in_progress" | "done";

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").notNull().references(() => meetings.id),
  task: text("task").notNull(),
  ownerAgent: text("owner_agent").notNull(),
  status: text("status").notNull().$type<TaskStatus>().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
});

export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;

export const agentRuns = pgTable("agent_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").references(() => meetings.id),
  eventId: varchar("event_id").references(() => events.id),
  agentName: text("agent_name").notNull(),
  prompt: text("prompt").notNull(),
  output: text("output"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAgentRunSchema = createInsertSchema(agentRuns).omit({
  id: true,
  createdAt: true,
});

export type InsertAgentRun = z.infer<typeof insertAgentRunSchema>;
export type AgentRun = typeof agentRuns.$inferSelect;

export const appSettings = pgTable("app_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAppSettingSchema = createInsertSchema(appSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertAppSetting = z.infer<typeof insertAppSettingSchema>;
export type AppSetting = typeof appSettings.$inferSelect;

export const loginAttempts = pgTable("login_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ip: text("ip").notNull(),
  attempts: integer("attempts").notNull().default(0),
  lastAttempt: timestamp("last_attempt").defaultNow().notNull(),
  lockedUntil: timestamp("locked_until"),
});

export type LoginAttempt = typeof loginAttempts.$inferSelect;

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const webhookPayloadSchema = z.object({
  workflow: z.enum(["daily_health_check", "weekly_report"]),
  run_id: z.string(),
  timestamp: z.string(),
  severity: z.enum(["OK", "ATTENTION", "CRITICAL"]).optional(),
  summary: z.string().optional(),
  metrics_24h: z.record(z.any()).optional(),
  baseline_7d: z.record(z.any()).optional(),
  doc_url: z.string().optional(),
  links: z.object({
    sheet_url: z.string().optional(),
  }).optional(),
});

export type WebhookPayload = z.infer<typeof webhookPayloadSchema>;
