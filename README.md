# UptimeGuard - SaaS Website Monitoring Platform

A production-ready SaaS web application for website uptime monitoring with multi-language support, team collaboration, and real-time notifications.

## Features

### Core Features
- **User Authentication**: JWT-based auth with bcrypt password hashing
- **Website Monitoring**: Check websites every 60 seconds (configurable)
- **Real-time Status**: Dashboard with live status indicators
- **Response Time Tracking**: Measure and display response times in milliseconds
- **Uptime History**: View historical uptime logs and statistics

### Multi-Language Support
- Turkish (default)
- English
- Spanish
- German
- French

### Notification Channels
- Email notifications
- Telegram notifications
- Slack notifications
- SMS notifications (Twilio)

### Additional Features
- Public status pages (`/status/username`)
- White-label customization (custom logo, brand colors)
- Custom domain support
- Incident management system
- Maintenance mode scheduling
- Webhook integrations
- Team/organization system
- REST API access
- Subscription plans (Free, Pro, Business)

## Tech Stack

- **Backend**: Node.js + Express.js
- **Frontend**: React + Vite + TailwindCSS
- **Database**: PostgreSQL
- **Monitoring**: node-cron worker
- **Docker**: Docker + Docker Compose

## Project Structure

```
uptime-guard/
├── backend/
│   ├── src/
│   │   ├── config/         # Database, i18n config
│   │   ├── controllers/    # Route controllers
│   │   ├── middleware/    # Auth, error handling
│   │   ├── models/        # Sequelize models
│   │   ├── routes/        # API routes
│   │   ├── services/      # Notification services
│   │   ├── workers/       # Monitoring worker
│   │   ├── locales/       # Translation files
│   │   └── app.js         # Main application
│   ├── package.json
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── locales/       # i18n translations
│   │   ├── services/      # API services
│   │   ├── store/         # State management
│   │   └── App.jsx        # Main app
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## Quick Start

### Option 1: Docker (Recommended)
1. Copy `.env`:
```bash
cp backend/.env.example backend/.env
```
2. Start:
```bash
docker-compose up -d
```
Frontend: http://localhost:5173

### Option 2: VS Code Local Development (No Docker install needed for DB)
1. **Start Postgres/Redis with Docker:**
```bash
docker-compose up postgres redis
```
 (Uses ports 5432, 6379)

2. **Backend:**
```bash
cd uptime-guard/backend
copy .env.example .env
npm install
npm run seed  # Creates admin/test users
npm run dev   # http://localhost:3000
```

3. **Frontend:**
```bash
cd ../frontend
npm install
npm run dev   # http://localhost:5173
```

**Test users:**
- Admin: username `admin`, pw `admin`, role `admin`
- Test: username `test`, pw `test123`, role `user`

Login with username or email.

## Development Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Docker (optional)

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Update .env with your settings

# Run migrations
npm run migrate

# Seed database
npm run seed

# Start development server
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Subscription Plans

| Feature | Free | Pro | Business |
|---------|------|-----|----------|
| Max Websites | 3 | 50 | Unlimited |
| Check Interval | 60s | 30s | 15s |
| Email Notifications | ✓ | ✓ | ✓ |
| Telegram | - | ✓ | ✓ |
| Slack | - | ✓ | ✓ |
| SMS | - | - | ✓ |
| Public Status Page | - | ✓ | ✓ |
| White Label | - | - | ✓ |
| Custom Domain | - | - | ✓ |
| API Access | - | - | ✓ |
| Team Members | 1 | 5 | Unlimited |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get profile

### Sites
- `GET /api/sites` - List monitored sites
- `POST /api/sites` - Add new site
- `PUT /api/sites/:id` - Update site
- `DELETE /api/sites/:id` - Delete site

### Incidents
- `GET /api/incidents` - List incidents
- `POST /api/incidents` - Create incident
- `POST /api/incidents/:id/resolve` - Resolve incident

### Public Status
- `GET /api/public/status/:slug` - Get public status page data

## Webhook Events

The following events trigger webhooks:
- `site.down` - Service goes down
- `site.up` - Service recovers
- `incident.created` - New incident
- `incident.resolved` - Incident resolved

Webhook payload example:
```json
{
  "event": "site.down",
  "timestamp": "2024-01-01T00:00:00Z",
  "data": {
    "site": {
      "id": "uuid",
      "name": "My Website",
      "url": "https://example.com"
    },
    "status": "down",
    "responseTime": 5000,
    "error": "Connection timeout"
  }
}
```

## Deployment

### Docker Production

1. Build and start:
```bash
docker-compose -f docker-compose.yml up -d --build
```

2. Check logs:
```bash
docker-compose logs -f
```

### Manual Production

1. Build frontend:
```bash
cd frontend
npm run build
```

2. Configure reverse proxy (nginx) to serve frontend and proxy API

3. Run backend:
```bash
cd backend
NODE_ENV=production npm start
```

4. Run worker (separate process):
```bash
cd backend
NODE_ENV=production npm run worker
```

## License

MIT License

