# MyClosetBehindTheScenes (Amara HQ)

## Overview

This is a multi-agent management system for meetings and decisions, built as an internal productivity tool. The application receives webhook events from n8n, creates alerts, manages meetings with AI agents (via Dify API), and stores outputs/decisions/tasks. The design follows Linear's clean aesthetic with focus on clarity, efficiency, and information density.

**Core Features:**
- Webhook reception for Daily Health Check and Weekly Report events from n8n
- Alert management with severity levels (OK, ATTENTION, CRITICAL)
- Meeting rooms where multiple AI agents can participate in discussion rounds
- Decision and task tracking with Google Sheets integration
- Simple password-based authentication

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query for server state, React Context for auth/theme
- **UI Components**: shadcn/ui built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode)
- **Build Tool**: Vite with HMR support

The frontend follows a pages-based structure with shared components. Key pages include Dashboard, Alerts, Meetings, Meeting Room, Decisions, and Settings.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Session Management**: express-session with MemoryStore
- **Authentication**: Simple password-based auth with rate limiting and lockout
- **API Pattern**: RESTful endpoints under `/api` prefix

Key API endpoints:
- `POST /webhooks/n8n` - Receives external events (protected by Bearer token)
- `POST /login` / `POST /logout` - Authentication
- `GET/POST /alerts` - Alert management
- `GET/POST /meetings` - Meeting CRUD
- `POST /meetings/:id/run-round` - Triggers agent discussion rounds
- `POST /meetings/:id/finalize` - Generates decisions and tasks

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL
- **Schema Location**: `shared/schema.ts`
- **Migrations**: Drizzle Kit (`drizzle-kit push`)

Core entities: Users, Events, Alerts, Meetings, MeetingMessages, Decisions, Tasks, AgentRuns, AppSettings

### AI Agent Integration
- **Platform**: Dify API for multi-agent orchestration
- **Agents**: Amara (CEO/COO), Analytics, Product, Marketing
- **Configuration**: Each agent has its own API key environment variable

## External Dependencies

### Required Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `APP_PASSWORD` - Single password for app access (default: "173558")
- `SESSION_SECRET` - Session encryption secret
- `N8N_WEBHOOK_SECRET` - Bearer token for webhook authentication
- `DIFY_API_URL` - Dify API base URL (default: https://api.dify.ai/v1)
- `DIFY_API_KEY_AMARA` - API key for Amara agent
- `DIFY_API_KEY_ANALYTICS` - API key for Analytics agent
- `DIFY_API_KEY_PRODUCT` - API key for Product agent
- `DIFY_API_KEY_MARKETING` - API key for Marketing agent

### Third-Party Services
- **n8n**: Workflow automation sending webhook events
- **Dify**: AI agent orchestration platform
- **Google Sheets**: Output storage for decisions and tasks (configured via Settings page)

### Key NPM Dependencies
- `drizzle-orm` / `drizzle-kit` - Database ORM
- `express` / `express-session` - Server framework
- `@tanstack/react-query` - Data fetching
- `@radix-ui/*` - UI primitives
- `tailwindcss` - Styling
- `zod` - Schema validation