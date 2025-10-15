# K8s Multi-Dashboard Aggregator

## Overview

A centralized Kubernetes cluster monitoring and management platform that enables administrators to connect multiple K8s clusters, manage user access, and monitor cluster metrics from a single dashboard. The application features role-based access control (RBAC), secure token encryption, and real-time cluster health monitoring.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Tooling**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server for fast HMR and optimized builds
- Wouter for lightweight client-side routing without the overhead of React Router

**UI Component System**
- Shadcn/ui component library following the "New York" style variant
- Radix UI primitives for accessible, unstyled UI components
- Tailwind CSS with custom design tokens for styling
- Design system based on Carbon Design principles combined with Grafana-style data density

**State Management & Data Fetching**
- TanStack Query (React Query) for server state management with built-in caching
- Custom query client with 401 error handling and automatic token refresh
- No global state library; component-level state with React hooks

**Theme System**
- Custom ThemeProvider using Context API
- Dark mode as default with light mode support
- Theme persistence via localStorage
- CSS custom properties for dynamic theming

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for the REST API
- Custom middleware for request logging and error handling
- Session-based authentication with secure cookie storage

**API Design Pattern**
- RESTful endpoints organized by resource (/api/clusters, /api/users, etc.)
- Consistent error response format with status codes
- Request/response logging middleware for debugging
- Authentication middleware protecting all routes except login

**Database Layer**
- Drizzle ORM for type-safe database operations
- Neon PostgreSQL serverless database
- Schema-first approach with migrations in /migrations directory
- Storage abstraction layer (IStorage interface) for testability

### Authentication & Authorization

**Authentication Provider**
- Username/Password authentication using passport-local strategy
- Default admin credentials: username "admin", password "dashboard" (changeable by admin only)
- Session management using connect-pg-simple with PostgreSQL storage
- 7-day session TTL with secure, httpOnly cookies
- Passwords hashed with bcrypt (10 rounds)

**Authorization Model**
- Role-based access control with two roles: Admin and User
- Admins: Full access to cluster management, user management, system configuration, and password changes
- Users: Read-only access to assigned clusters only, can change their own password
- Permission enforcement via isAuthenticated and isAdmin middleware

**Security Features**
- Password hash encryption with bcrypt
- Sanitized user responses (password field never exposed via API)
- Authorization checks on password change: users can only change their own password, admin can change any password
- Input validation on all authentication endpoints

### Data Storage

**Database Schema**
- **users**: User profiles with username, password (bcrypt hashed), and admin flag
- **clusters**: Kubernetes cluster connection details with encrypted bearer tokens
- **userClusterPermissions**: Many-to-many relationship for user-cluster access
- **auditLogs**: Activity tracking for compliance and debugging
- **sessions**: Server-side session storage for authentication
- **notifications**: User notifications for cluster status changes and system events

**Encryption**
- AES-256-GCM encryption for Kubernetes bearer tokens
- Encryption key from environment variable or auto-generated
- IV and auth tag stored with encrypted data for security
- Bcrypt password hashing with 10 rounds for user authentication

### Kubernetes Integration

**Cluster Communication**
- Direct HTTPS calls to Kubernetes API servers
- Bearer token authentication with encrypted storage
- Metrics aggregation from multiple API endpoints:
  - Nodes: /api/v1/nodes
  - Pods: /api/v1/pods
  - Deployments: /apis/apps/v1/deployments
  - Services: /api/v1/services

**Cluster Dashboard Access**
- Clicking on cluster cards opens the external Kubernetes dashboard in a new tab
- Uses window.open with noopener,noreferrer security flags
- Edit and Delete buttons available on each cluster card for management

**Cluster Features**
- Search and filter clusters by name or labels (case-insensitive)
- Labels for categorization and organization
- Health check endpoint to validate cluster connectivity
- Automatic status updates (connected/disconnected/error)

### Development Environment

**Replit-Specific Features**
- Runtime error modal overlay plugin for development
- Cartographer plugin for visual code navigation
- Development banner for environment indicators
- Custom Vite configuration for Replit deployment

**Build & Deployment**
- Development: tsx for TypeScript execution with hot reload
- Production: esbuild bundles server, Vite builds client
- Separate output directories: /dist/public for client, /dist for server

### Production Deployment

**Docker Containerization**
- Multi-stage Dockerfile for optimized production builds
- Docker Compose configuration with PostgreSQL and app services
- Health check endpoints for container orchestration
- Non-root user execution for enhanced security
- Volume mounting for database persistence

**Deployment Files**
- `Dockerfile`: Multi-stage build with Node.js 20 Alpine
- `docker-compose.yml`: Complete stack with PostgreSQL and app services
- `.dockerignore`: Optimized build context
- `DOCKER_QUICK_START.md`: 5-minute deployment guide
- `DEPLOYMENT.md`: Comprehensive production deployment documentation

**Security Features**
- SESSION_SECRET for session encryption
- ENCRYPTION_KEY for K8s bearer token encryption (auto-generated if not provided)
- PostgreSQL credentials configurable via environment variables
- HTTPS setup guide with reverse proxy (Nginx)

## External Dependencies

### Third-Party Services
- **Neon Database**: Serverless PostgreSQL hosting via DATABASE_URL environment variable

### UI Libraries
- **Radix UI**: Comprehensive set of accessible component primitives (20+ packages)
- **Lucide React**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework with custom configuration

### Data & Validation
- **Zod**: Runtime type validation and schema definition
- **Drizzle Zod**: Integration between Drizzle ORM schemas and Zod validators
- **date-fns**: Date manipulation and formatting utilities

### Development Tools
- **TypeScript**: Static type checking across client and server
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind and Autoprefixer plugins

### Server Dependencies
- **Passport.js**: Authentication middleware framework with passport-local strategy
- **bcrypt**: Password hashing library for secure authentication
- **memoizee**: Function memoization for performance optimization
- **ws**: WebSocket client for Neon database connection pooling
- **connect-pg-simple**: PostgreSQL session store for Express sessions