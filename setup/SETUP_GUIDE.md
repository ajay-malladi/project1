# RealMind.in - Complete Setup Guide

This guide will help you set up and run the RealMind.in platform locally for development.

## Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **PostgreSQL** (v14 or higher) - [Download](https://www.postgresql.org/download/)
- **Redis** (v6 or higher) - [Download](https://redis.io/download)
- **Git** - [Download](https://git-scm.com/)
- **Docker** (optional but recommended) - [Download](https://www.docker.com/)

## Quick Start (Recommended)

The fastest way to get started is using Docker Compose:

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/realmind.git
cd realmind

# 2. Copy environment files
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env

# 3. Start all services with Docker
docker-compose up -d

# 4. Run database migrations
docker-compose exec backend npm run migrate

# 5. Seed the database (optional)
docker-compose exec backend npm run seed

# 6. Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:4000
# Database: localhost:5432
# Redis: localhost:6379
```

## Manual Setup (Without Docker)

### Step 1: Database Setup

```bash
# Create PostgreSQL database
psql -U postgres

CREATE DATABASE realmind;
CREATE DATABASE realmind_test;
CREATE USER realmind_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE realmind TO realmind_user;
GRANT ALL PRIVILEGES ON DATABASE realmind_test TO realmind_user;
\q

# Start Redis (in a separate terminal)
redis-server
```

### Step 2: Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your database credentials
# DATABASE_URL=postgresql://realmind_user:your_password@localhost:5432/realmind

# Run database migrations
npm run migrate

# Start development server
npm run dev

# Backend will run on http://localhost:4000
```

### Step 3: Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local

# Start development server
npm run dev

# Frontend will run on http://localhost:3000
```

## Project Structure

```
realmind/
├── frontend/                 # Next.js 14 Application
│   ├── src/
│   │   ├── app/             # App Router (Next.js 14)
│   │   │   ├── (auth)/      # Auth group routes
│   │   │   ├── (main)/      # Main app routes
│   │   │   └── api/         # API routes
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom hooks
│   │   ├── lib/             # Utilities
│   │   └── types/           # TypeScript types
│   ├── public/              # Static assets
│   └── package.json
│
├── backend/                  # Express API Server
│   ├── src/
│   │   ├── config/          # Configuration
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Express middleware
│   │   ├── models/          # Database models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Utilities
│   │   └── app.ts           # Express app
│   ├── migrations/          # Database migrations
│   ├── seeds/               # Database seeds
│   └── package.json
│
├── docker-compose.yml        # Docker orchestration
└── README.md
```

## Environment Variables

### Frontend (.env.local)

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1

# Authentication
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Optional: Analytics
NEXT_PUBLIC_GA_ID=
```

### Backend (.env)

```env
# Server Configuration
PORT=4000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://realmind_user:password@localhost:5432/realmind

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRES_IN=7d

# File Storage (AWS S3 - optional for local dev)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=
AWS_REGION=ap-south-1

# Email (optional for local dev)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# Razorpay (optional for local dev)
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

## Common Commands

### Frontend

```bash
cd frontend

# Development
npm run dev

# Build
npm run build

# Production start
npm start

# Lint
npm run lint

# Type check
npm run type-check
```

### Backend

```bash
cd backend

# Development
npm run dev

# Build
npm run build

# Production start
npm start

# Database migrations
npm run migrate
npm run migrate:rollback

# Seed database
npm run seed

# Run tests
npm test
```

### Docker

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Rebuild containers
docker-compose up -d --build

# Run commands in containers
docker-compose exec frontend npm install
docker-compose exec backend npm run migrate
```

## Troubleshooting

### Port Already in Use

```bash
# Find and kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Or use different ports
npm run dev -- --port 3001
```

### Database Connection Issues

```bash
# Check PostgreSQL is running
pg_isready

# Check Redis is running
redis-cli ping

# Reset database
docker-compose down -v
docker-compose up -d
```

### Node Modules Issues

```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
```

## Next Steps

Once the application is running:

1. **Create an admin user** - Register and update the user role in database
2. **Add sample content** - Use the seed script or create via UI
3. **Configure OAuth** - Set up Google OAuth for social login
4. **Set up file storage** - Configure AWS S3 for image uploads
5. **Configure email** - Set up SMTP for notifications

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment instructions.

## Support

For issues and questions:
- GitHub Issues: https://github.com/yourusername/realmind/issues
- Email: support@realmind.in
