# K8s Multi-Dashboard Aggregator - Production Deployment Guide

This guide covers deploying the K8s Multi-Dashboard Aggregator in production using Docker and Docker Compose.

## Prerequisites

- Docker 20.10 or higher
- Docker Compose 2.0 or higher
- At least 2GB of RAM
- 10GB of disk space

## Quick Start

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd k8s-dashboard-aggregator
```

### 2. Configure Environment Variables

Create a `.env` file from the example:

```bash
cp .env.example .env
```

Edit `.env` and update the following critical settings:

```env
# Database credentials
POSTGRES_USER=k8s_dashboard
POSTGRES_PASSWORD=<strong-password-here>
POSTGRES_DB=k8s_dashboard

# Session secret (generate with: openssl rand -base64 32)
SESSION_SECRET=<your-generated-secret>

# Optional: Encryption key for K8s tokens (generate with: openssl rand -hex 32)
ENCRYPTION_KEY=<your-generated-key>

# Application port
APP_PORT=5000
```

### 3. Build and Start Services

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Check service status
docker-compose ps
```

### 4. Access the Application

Open your browser and navigate to:
- **Application**: http://localhost:5000
- **Default Admin Login**:
  - Username: `admin`
  - Password: `dashboard`

**⚠️ IMPORTANT**: Change the admin password immediately after first login!

### 5. Initialize Database Schema

The database schema is automatically initialized when the application starts. However, if you need to manually push schema changes:

```bash
# Enter the app container
docker-compose exec app sh

# Push database schema
npm run db:push

# Exit container
exit
```

## Production Deployment

### Security Checklist

- [ ] Change default admin password
- [ ] Use strong, unique `SESSION_SECRET`
- [ ] Use strong, unique `POSTGRES_PASSWORD`
- [ ] Set up HTTPS/TLS (use reverse proxy like Nginx or Traefik)
- [ ] Configure firewall rules
- [ ] Enable database backups
- [ ] Restrict database port (don't expose 5432 publicly)
- [ ] Set up monitoring and logging

### Using HTTPS with Reverse Proxy (Nginx Example)

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Database Backups

Set up automatic PostgreSQL backups:

```bash
# Create backup script
cat > backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

docker-compose exec -T postgres pg_dump -U k8s_dashboard k8s_dashboard > \
  "$BACKUP_DIR/backup_$TIMESTAMP.sql"

# Keep only last 7 days of backups
find $BACKUP_DIR -type f -mtime +7 -delete
EOF

chmod +x backup.sh

# Add to crontab (daily at 2 AM)
crontab -e
# Add: 0 2 * * * /path/to/backup.sh
```

### Restore from Backup

```bash
# Stop the application
docker-compose stop app

# Restore database
cat backups/backup_YYYYMMDD_HHMMSS.sql | \
  docker-compose exec -T postgres psql -U k8s_dashboard k8s_dashboard

# Start the application
docker-compose start app
```

## Monitoring

### Health Check Endpoints

The application provides health check endpoints:

```bash
# Application health
curl http://localhost:5000/api/health

# Database health
docker-compose exec postgres pg_isready -U k8s_dashboard
```

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f postgres

# Last 100 lines
docker-compose logs --tail=100 app
```

## Maintenance

### Update Application

```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose up -d --build

# View logs to ensure successful restart
docker-compose logs -f app
```

### Scale (if needed)

To run multiple app instances behind a load balancer:

```bash
docker-compose up -d --scale app=3
```

### Stop Services

```bash
# Stop all services
docker-compose stop

# Stop and remove containers
docker-compose down

# Stop and remove containers + volumes (⚠️ deletes data!)
docker-compose down -v
```

## Troubleshooting

### Application won't start

```bash
# Check logs
docker-compose logs app

# Restart services
docker-compose restart

# Rebuild from scratch
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Database connection issues

```bash
# Check database is running
docker-compose ps postgres

# Check database logs
docker-compose logs postgres

# Verify connection from app container
docker-compose exec app sh
nc -zv postgres 5432
exit
```

### Reset everything

```bash
# Stop and remove all containers and volumes
docker-compose down -v

# Remove built images
docker-compose rm

# Start fresh
docker-compose up -d --build
```

## Environment Variables Reference

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `POSTGRES_USER` | PostgreSQL username | k8s_dashboard | Yes |
| `POSTGRES_PASSWORD` | PostgreSQL password | changeme123 | Yes |
| `POSTGRES_DB` | PostgreSQL database name | k8s_dashboard | Yes |
| `POSTGRES_PORT` | PostgreSQL port | 5432 | No |
| `APP_PORT` | Application port | 5000 | No |
| `SESSION_SECRET` | Session encryption secret | - | Yes |
| `ENCRYPTION_KEY` | K8s token encryption key | auto-generated | No |
| `NODE_ENV` | Node environment | production | Yes |

## Support

For issues and questions, please refer to the main README.md or create an issue in the repository.
