# K8s Multi-Dashboard Aggregator - Design Guidelines

## Design Approach
**System-Based Approach** using Carbon Design System principles combined with Grafana's data-density and Kubernetes Dashboard's technical clarity. This is a utility-focused application prioritizing secure cluster management, real-time monitoring, and role-based access control.

## Core Design Elements

### A. Color Palette

**Dark Mode Primary (default):**
- Background Base: 220 15% 8%
- Background Elevated: 220 15% 12%
- Background Hover: 220 15% 16%
- Text Primary: 0 0% 98%
- Text Secondary: 0 0% 70%
- Border Subtle: 220 10% 20%

**Status & Accent Colors:**
- Success/Healthy: 142 76% 45%
- Warning/Degraded: 38 92% 50%
- Error/Critical: 0 84% 60%
- Info/Running: 199 89% 48%
- Primary Interactive: 217 91% 60%
- Secure/Encrypted: 280 65% 60% (for token/auth indicators)

### B. Typography

**Font Stack:**
- Primary: 'Inter' (Google Fonts) - All UI elements, labels, body text
- Monospace: 'JetBrains Mono' (Google Fonts) - URLs, tokens, metrics, code snippets

**Type Scale:**
- Display (Page Titles): 600 weight, 28px
- Headings (Section/Card Titles): 600 weight, 20px
- Body (Labels, Data): 400 weight, 14px
- Small (Metadata, Timestamps): 400 weight, 12px
- Code (URLs, Tokens, IDs): 500 weight, 13px monospace

### C. Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, and 8 (gap-4, p-6, m-8, space-y-4)

**Grid Structure:**
- Admin Panel: Fixed sidebar 256px + main content area with max-w-7xl container
- Dashboard Grid: 12-column responsive (gap-4 mobile, gap-6 desktop)
- Cluster Cards: 1-col mobile, 2-col tablet, 3-4 col desktop

**Container Hierarchy:**
- Page Padding: p-6 (mobile), p-8 (desktop)
- Card Internal: p-4 to p-6
- Section Spacing: space-y-6 to space-y-8

### D. Component Library

**Navigation:**
- Vertical Sidebar: Background (220 15% 10%), icon + label navigation, active state with 3px left accent border (Primary Interactive), hover with subtle background elevation
- Top Bar: Cluster dropdown selector, user profile menu, notification center, real-time connection status indicator, breadcrumb navigation

**Admin Panel Components:**
- Cluster Connection Modal: Two-step wizard (1. URL + Token Entry, 2. Verification & Naming), max-width 700px, backdrop blur, slide-up entrance
- Token Input Field: Monospace font, masked display with show/hide toggle, copy-to-clipboard button, visual indicator when valid token detected
- Cluster Configuration Table: Sortable columns (Name, URL, Status, Last Sync, Actions), expandable rows showing connection details, bulk actions toolbar
- User Management: Avatar thumbnails, role badge pills, cluster access matrix view, inline edit capabilities

**Dashboard Components:**
- Metric Cards: Elevated background, rounded-lg (8px), shadow-sm, header with metric name + live timestamp, large numeric value (36px), trend arrow with percentage, mini sparkline footer
- Real-time Status Badges: Pill-shaped, 20% opacity colored backgrounds, bold accent text, pulsing dot prefix for live data, tooltip on hover showing last update time
- Cluster Health Overview: Donut chart for resource allocation, node status grid (green/yellow/red indicators), pod distribution heatmap
- Data Tables: Fixed header with sticky positioning, zebra striping (subtle), status column with color-coded badges, sort/filter controls, row expansion for pod/service details

**Forms & Security Inputs:**
- URL Input: Validation for https:// protocol requirement, domain verification indicator, connection test button adjacent
- Bearer Token Field: Secure masked input, character count indicator, validation checkmark when format correct, encrypted storage badge
- Permission Matrix: Checkbox grid layout, cluster rows × user columns, select-all toggles, visual hierarchy with grouped clusters
- Two-Factor Setup: QR code display for TOTP, backup codes list with copy functionality, verification input

**Connection Wizard Flow:**
- Step 1: URL entry with real-time validation, Bearer token paste area with format detection
- Step 2: Connection test with loading spinner, success/error feedback with retry option, cluster naming and tagging
- Step 3: Default namespace selection, initial user assignment, save confirmation with summary card

### E. Data Visualization

**Real-time Metrics:**
- Line Charts: CPU/Memory trends (15min to 24hr ranges), dual-axis for comparative metrics, hover tooltips with precise values
- Resource Gauges: Circular progress for cluster capacity, color-coded thresholds (Success <70%, Warning 70-85%, Error >85%)
- Topology View: Node graph with health status coloring, pod distribution overlay, service mesh connections (if detected)

**Time Range Controls:** Quick selectors (15m, 1h, 6h, 24h) + custom date-time picker, auto-refresh toggle with interval dropdown

### F. Responsive Behavior

**Breakpoints:**
- Mobile (<768px): Single column, hamburger sidebar, simplified metric cards, stacked forms
- Tablet (768-1024px): 2-column grids, overlay sidebar with backdrop, condensed tables
- Desktop (>1024px): Multi-column layouts, persistent sidebar, full data tables with all actions

## Security & Authentication UI

**Login Page:**
- Centered card layout (max-w-md), logo header, username/password fields with show/hide toggles, "Remember me" checkbox, error message display area, forgot password link
- Admin login: Environment variable password with special indicator badge

**Token Management:**
- Encrypted indicator badge on all token fields (lock icon + "Encrypted" label)
- Token expiry countdown for time-limited tokens
- Revoke token button with confirmation modal
- Audit trail: Table showing token usage (user, cluster accessed, timestamp, IP address)

## Images Section

**No Hero Images:** This is a technical utility application—users need immediate access to cluster dashboards and metrics upon login.

**Functional Graphics:**
- Cluster Icons: Kubernetes logo variants for different distributions (GKE, EKS, AKS) using Heroicons as placeholders, 32px size in lists, 48px in headers
- Empty States: Simple line illustrations for "No clusters connected" (cloud with plug icon) and "No data available" (empty chart wireframe) in Text Secondary color
- User Avatars: Circular 32px in tables, 40px in top bar, generated initials if no photo uploaded
- Connection Status: Animated pulse dot (8px) next to live cluster connections (Success color), static gray dot for disconnected

## Critical Specifications

**Accessibility:**
- WCAG AAA contrast for all text on dark backgrounds
- Keyboard navigation: Tab order through all forms, Enter to submit, Esc to close modals
- Focus indicators: 2px outline in Primary Interactive color with 2px offset
- Screen reader labels for all icon-only buttons

**Security Indicators:**
- SSL/TLS badge on URL inputs when https detected
- Token encryption status always visible (lock icon)
- Session timeout countdown in top bar (last 5 minutes)
- Audit log icon with notification count for admins

**Loading & Error States:**
- Skeleton screens for metric cards (shimmer animation)
- Connection testing: Animated spinner with status text ("Verifying token...", "Fetching cluster info...")
- Error messages: Red background banner with retry action and error code for debugging
- Success confirmations: Green toast notification (4-second auto-dismiss)

**Animation Guidelines:**
- Metric Updates: Number counter roll (500ms) when data refreshes
- Card Hover: Shadow elevation (150ms ease-out)
- Modal Entry: Slide-up + fade (300ms cubic-bezier)
- Connection Status: Pulsing dot (1.5s infinite) for live connections
- Sidebar Toggle: Width expansion (250ms)