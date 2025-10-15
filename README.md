# K8s Multi-Dashboard Aggregator

A centralized Kubernetes cluster monitoring and management platform that enables administrators to connect multiple K8s clusters, manage user access, and access cluster dashboards from a single interface.

![K8s Dashboard Aggregator](https://img.shields.io/badge/kubernetes-dashboard-326CE5?style=for-the-badge&logo=kubernetes)
![Docker](https://img.shields.io/badge/docker-ready-2496ED?style=for-the-badge&logo=docker)
![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)

## ✨ Features

### 🔐 Security & Access Control
- **Role-Based Access Control (RBAC)**: Admin and User roles with granular permissions
- **Secure Authentication**: Username/password authentication with bcrypt password hashing
- **Token Encryption**: AES-256-GCM encryption for Kubernetes bearer tokens
- **Session Management**: Secure, httpOnly cookies with 7-day TTL

### 🎯 Cluster Management
- **One-Click Dashboard Access**: Click any cluster card to instantly open its Kubernetes dashboard
- **Multi-Cluster Support**: Connect and manage unlimited Kubernetes clusters
- **Label Organization**: Categorize clusters with custom labels
- **Search & Filter**: Quickly find clusters by name or labels (case-insensitive)
- **Health Monitoring**: Automatic cluster connectivity status tracking

### 👥 User Management (Admin Only)
- **User Creation**: Add team members with admin or standard user roles
- **Access Control**: Assign specific cluster permissions to users
- **Password Management**: Admins can change any user password; users can change their own

### 📊 Additional Features
- **Audit Logging**: Complete activity tracking for compliance and debugging
- **Notifications**: User notifications for cluster status changes and system events
- **Dashboard Statistics**: Overview of users, clusters, and recent activity

## 🚀 Quick Start

### Option 1: Docker Deployment (Recommended for Production)

**Get running in 5 minutes:**

```bash
# Clone the repository
git clone <your-repo-url>
cd k8s-dashboard-aggregator

# Set up environment
cp .env.example .env
nano .env  # Update POSTGRES_PASSWORD and generate secrets

# Start services
docker-compose up -d --build

# Access at http://localhost:5000
```

📖 **Detailed Guide**: See [DOCKER_QUICK_START.md](./DOCKER_QUICK_START.md)

### Option 2: Development Setup

```bash
# Install dependencies
npm install

# Set up database (requires PostgreSQL)
export DATABASE_URL="postgresql://user:password@localhost:5432/k8s_dashboard"
npm run db:push

# Start development server
npm run dev

# Access at http://localhost:5000
```

### Default Login Credentials

```
Username: admin
Password: dashboard
```

**⚠️ IMPORTANT**: Change the admin password immediately after first login!

## 🏗️ Architecture

### Tech Stack

**Frontend**
- React 18 + TypeScript
- Vite for fast builds
- Shadcn/ui + Radix UI components
- TailwindCSS for styling
- TanStack Query for state management
- Wouter for routing

**Backend**
- Express.js with TypeScript
- Passport.js for authentication
- Drizzle ORM
- PostgreSQL (Neon serverless)

**Security**
- bcrypt password hashing (10 rounds)
- AES-256-GCM token encryption
- Secure session storage
- Input validation with Zod

### How It Works

1. **Connect Clusters**: Add your Kubernetes clusters with their dashboard URLs and bearer tokens
2. **Organize**: Use labels to categorize clusters (production, staging, dev, etc.)
3. **Control Access**: Assign cluster permissions to team members
4. **Access Dashboards**: Click any cluster card to instantly open its full Kubernetes dashboard
5. **Monitor**: Track cluster connectivity status and user activity

## 📚 Documentation

- **[Quick Start](./DOCKER_QUICK_START.md)**: Get running in 5 minutes with Docker
- **[Production Deployment](./DEPLOYMENT.md)**: Complete deployment guide with security, backups, and monitoring
- **[Project Architecture](./replit.md)**: Detailed technical documentation

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `SESSION_SECRET` | Secret for session encryption | Yes |
| `ENCRYPTION_KEY` | Key for K8s token encryption | No (auto-generated) |
| `POSTGRES_USER` | Database username | Yes (Docker) |
| `POSTGRES_PASSWORD` | Database password | Yes (Docker) |
| `POSTGRES_DB` | Database name | Yes (Docker) |

See [.env.example](./.env.example) for complete configuration options.

## 🛡️ Security Best Practices

1. **Change Default Credentials**: Update admin password immediately
2. **Use Strong Secrets**: Generate secure `SESSION_SECRET` and `ENCRYPTION_KEY`
3. **Enable HTTPS**: Use reverse proxy (Nginx/Traefik) with SSL/TLS
4. **Restrict Database Access**: Don't expose PostgreSQL port publicly
5. **Regular Backups**: Set up automated database backups (see [DEPLOYMENT.md](./DEPLOYMENT.md))
6. **Update Regularly**: Keep dependencies and Docker images updated

## 🐳 Docker Deployment

### Quick Commands

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f app

# Restart services
docker-compose restart

# Stop services
docker-compose down
```

### Production Deployment

For production deployment with HTTPS, monitoring, and backups, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## 📊 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/user` - Get current user

### Clusters (Admin)
- `GET /api/clusters` - List all clusters
- `POST /api/clusters` - Add new cluster
- `PUT /api/clusters/:id` - Update cluster
- `DELETE /api/clusters/:id` - Remove cluster
- `GET /api/clusters/:id/metrics` - Get cluster metrics

### Users (Admin)
- `GET /api/users` - List all users
- `POST /api/users` - Create user
- `PUT /api/users/:id/password` - Update password

### Health Check
- `GET /api/health` - Service health status

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check [DOCKER_QUICK_START.md](./DOCKER_QUICK_START.md) for quick solutions
2. See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed troubleshooting
3. Create an issue in the repository

## 🎯 Roadmap

- [ ] OAuth integration (Google, GitHub)
- [ ] Real-time cluster metrics display
- [ ] WebSocket support for live updates
- [ ] Cluster comparison dashboard
- [ ] Export/import cluster configurations
- [ ] Advanced RBAC with custom roles
- [ ] Multi-tenancy support

---

**Built with ❤️ for Kubernetes administrators**
