# MyClosetBehindTheScenes - Design Guidelines

## Design Approach

**Selected Approach**: Design System (Linear-inspired)  
**Rationale**: This is a productivity-focused internal tool requiring efficiency, clarity, and information density. Linear's clean aesthetic, excellent typography, and focus on speed make it ideal for managing complex agent interactions and data.

**Core Principles**:
- Clarity over decoration - every element serves a purpose
- Fast scanning - quick visual hierarchy for alerts and meeting status
- Information density without clutter - compact layouts that breathe

---

## Typography

**Font Stack**: System font stack for maximum performance
- **Headings**: `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` - Semibold (600) for H1-H3
- **Body**: Same stack, Regular (400) for body text, Medium (500) for emphasis
- **Code/Data**: `"JetBrains Mono", "Fira Code", monospace` for agent outputs, API keys

**Hierarchy**:
- H1: 2.5rem (40px) - Page titles
- H2: 1.75rem (28px) - Section headers
- H3: 1.25rem (20px) - Card titles
- Body: 0.9375rem (15px) - Primary text
- Small: 0.8125rem (13px) - Metadata, timestamps

---

## Layout System

**Spacing Primitives**: Tailwind units - 2, 4, 6, 8, 12, 16, 24  
- Tight spacing: `gap-2`, `p-4` for compact lists
- Standard spacing: `gap-6`, `p-8` for cards and sections
- Generous spacing: `py-12`, `mb-16` for page sections

**Grid System**:
- Main app: Sidebar (240px fixed) + Content area (flex-1)
- Dashboard: 3-column grid on desktop (`grid-cols-3`), 1-column mobile
- Meeting room: 2-column split (chat + agent panel) on desktop

---

## Component Library

### Navigation
**Sidebar** (240px, fixed left):
- App logo/title at top with greeting "Bem-vindo Henrique"
- Navigation items: Dashboard, Alertas, Reuniões, Decisões & Tasks, Configuração
- Active state with subtle background highlight
- Icon + label pattern using Heroicons

### Dashboard Cards
**Metrics Cards**:
- Alert counters by severity (Critical/Attention/OK) with badge indicators
- Active meetings count with status dots
- Recent decisions summary (last 5)
- Quick action: "Nova Reunião" prominent button

### Alert System
**Alert List**:
- Severity badges (Critical: urgent indicator, Attention: warning indicator, OK: success indicator)
- Compact rows with: timestamp, summary (1 line), status, acknowledge button
- Critical alerts float to top with distinct visual treatment

### Meeting Room Interface
**Chat Area** (left 60%):
- Message bubbles: Henrique's messages aligned right, agent responses left
- Agent avatar/icon with name label
- Timestamp subtle below each message
- Input box at bottom with "Enviar" button and "Run Round" prominent action

**Agent Panel** (right 40%):
- Collapsible sections per agent (Amara, Analytics, Product, Marketing)
- Agent status indicator (thinking/ready)
- Last response preview
- "Finalize Meeting" button at bottom (generates decisions/tasks)

### Tables (Decisions & Tasks)
**Data Table**:
- Compact rows with alternating subtle background
- Columns: Date, Meeting Link, Content, Status/Owner
- Filterable headers
- Status badges for tasks (pending/done)

### Forms
**Login Screen**:
- Centered card (max-w-md)
- App title "MyClosetBehindTheScenes" 
- Single password input (type="password")
- "Entrar" button
- Rate-limit warning if triggered

**Setup Screen**:
- Form sections for: Google credentials upload, Spreadsheet ID input
- "Criar Tabs Automaticamente" action button
- Success/error state messaging

---

## Animations

**Minimal Motion**:
- Subtle fade-in for alerts (200ms)
- Smooth page transitions (150ms)
- Loading spinner for agent responses only
- No scroll animations or excessive motion

---

## Images

**No Hero Images**: This is a utility dashboard - no marketing imagery needed.

**Icon Usage**:
- Heroicons for UI elements (outline style)
- Agent avatars: Simple circular placeholders with initials (AM for Amara, AN for Analytics, etc.)
- Alert icons within badges (exclamation, info, check)

---

## Accessibility

- High contrast text on backgrounds
- Focus rings on all interactive elements (`ring-2 ring-offset-2`)
- Keyboard navigation throughout
- ARIA labels on icon-only buttons
- Skip to content link for sidebar navigation

---

## Responsive Behavior

**Desktop (1024px+)**: Full sidebar + multi-column layouts  
**Tablet (768px-1023px)**: Collapsible sidebar, 2-column grids become 1-column  
**Mobile (<768px)**: Bottom nav bar, single column stacks, meeting room becomes tabbed interface