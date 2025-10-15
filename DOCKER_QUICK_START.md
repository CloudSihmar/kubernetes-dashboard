# Docker Quick Start Guide

## 🚀 Fast Production Deployment

This guide gets your K8s Multi-Dashboard Aggregator running in production with Docker in 5 minutes.

## Prerequisites

- Docker installed and running
- Docker Compose installed
- 2GB RAM available
- Ports 5000 and 5432 available

## Step 1: Configure Environment (1 minute)

```bash
# Copy the example environment file
cp .env.example .env

# Generate secure secrets
echo "SESSION_SECRET=$(openssl rand -base64 32)" >> .env
echo "ENCRYPTION_KEY=$(openssl rand -hex 32)" >> .env

# Edit .env and set a strong database password
nano .env  # or use your preferred editor
```

Update these values in `.env`:
```env
POSTGRES_PASSWORD=YOUR_STRONG_PASSWORD_HERE
```

## Step 2: Start Services (2 minutes)

```bash
# Build and start all services in detached mode
docker-compose up -d --build

# Wait for services to be healthy (about 30 seconds)
docker-compose ps
```

You should see both services with status "healthy".

## Step 3: Access Application (30 seconds)

Open your browser and navigate to: **http://localhost:5000**

**Default Login:**
- Username: `admin`
- Password: `dashboard`

**⚠️ CRITICAL**: Change the admin password immediately after login!

## Step 4: Add Your First Cluster (1 minute)

1. Click "Add Cluster" button
2. Enter your Kubernetes cluster details:
   - **Name**: My Production Cluster
   - **Dashboard URL**: https://k8s.example.com/dashboard
   - **Bearer Token**: <your-k8s-bearer-token>
   - **Description**: (optional)
   - **Labels**: production, main (optional)
3. Click "Add Cluster"
4. Click the cluster card to open the Kubernetes dashboard

## Verify Installation

Check that everything is working:

```bash
# View application logs
docker-compose logs -f app

# Check health status
curl http://localhost:5000/api/health

# View database status
docker-compose exec postgres pg_isready -U k8s_dashboard
```

Expected output:
- Health check: `{"status":"ok","timestamp":"2025-..."}`
- Database: `postgres:5432 - accepting connections`

## Common Commands

```bash
# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Stop services
docker-compose stop

# Start services
docker-compose start

# Stop and remove everything
docker-compose down

# Stop and remove including database (⚠️ deletes all data!)
docker-compose down -v
```

## Production Checklist

Before going live, ensure:

- [ ] Changed default admin password
- [ ] Set strong `SESSION_SECRET` in `.env`
- [ ] Set strong `POSTGRES_PASSWORD` in `.env`
- [ ] Set up HTTPS with reverse proxy (Nginx/Traefik)
- [ ] Configure firewall rules
- [ ] Set up database backups (see DEPLOYMENT.md)
- [ ] Configure monitoring
- [ ] Don't expose PostgreSQL port (5432) publicly

## Troubleshooting

### Services won't start
```bash
docker-compose down
docker-compose up -d --build
docker-compose logs -f
```

### Can't access application
```bash
# Check if port 5000 is available
lsof -i :5000

# Check service status
docker-compose ps

# View application logs
docker-compose logs app
```

### Database connection errors
```bash
# Check database is running
docker-compose ps postgres

# Verify connection
docker-compose exec app sh -c "nc -zv postgres 5432"
```

## Next Steps

- Read [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed production deployment guide
- Set up HTTPS with a reverse proxy
- Configure automated database backups
- Set up monitoring and alerts

## Security Notes

1. **Never use default credentials in production**
2. **Always use HTTPS in production**
3. **Keep your secrets in `.env` file secure**
4. **Don't commit `.env` to version control** (already in .gitignore)
5. **Regularly backup your database**
6. **Keep Docker images updated**

## Support

For detailed documentation, see [DEPLOYMENT.md](./DEPLOYMENT.md)
