# Basma Mostaqbal — Real Estate Platform

A bilingual real-estate marketing and management platform for **Basma Mostaqbal**, with a React frontend and an Express/PostgreSQL backend.

## Live Website

https://fic-g.com/

## Overview

The platform combines public real-estate discovery with internal tools for managing projects, units, inquiries, marketing activity, and ERP workflows.

## Main Features

### Public Website
- Home, about, and contact pages
- Projects listing and project details
- Property listings and property details
- Property request form
- News listing and news details
- Arabic/English interface support

### Admin & Marketing
- Protected admin area
- Project and unit management
- Unit import and export workflows
- News and inquiry management
- Marketing center and analytics
- Website event tracking and campaign attribution

### ERP
- Separate ERP sign-in and protected routes
- User and role/permission foundations
- Contracts and finance sections
- Session tracking and audit-log data models

### Backend Integrations
- Express API
- PostgreSQL with Prisma ORM
- 8X CRM lead lookup and synchronization
- Optional Meta, WhatsApp, and Telegram integration settings

## Technology Stack

### Frontend
- React 19
- TypeScript
- React Router 7
- Vite 8
- Tailwind CSS 4

### Backend
- Node.js
- Express 4
- PostgreSQL
- Prisma 6
- JSON Web Tokens for the legacy admin login
- Cookie-based ERP sessions
- Helmet, CORS, and express-rate-limit

## Getting Started

### Requirements

- Node.js 20.19 or later (see backend setup guide)
- PostgreSQL 15 or later
- npm

### Install dependencies

```bash
npm install
```

### Configure environment

Copy `server/.env.example` to `server/.env`, then configure the database connection, frontend origin, and required secrets/integration credentials.

**Never commit `server/.env` or expose production secrets.**

### Generate Prisma Client and apply migrations

```bash
npm run db:generate
npm run db:deploy
```

For local schema development:

```bash
npm run db:migrate
```

### Run frontend and API

```bash
npm run dev:all
```

- Frontend: http://localhost:5173
- API health check: http://localhost:4000/api/health

### Other scripts

```bash
npm run dev
npm run build
npm run lint
npm run preview
npm run dev:server
npm run start:server
npm run db:studio
```

## Backend Documentation

See [docs/BACKEND-START.md](docs/BACKEND-START.md) for database setup, environment configuration, and the initial API documentation.

## Security Notes

- Keep environment files and credentials out of Git.
- Use strong, unique production secrets.
- Configure HTTPS, database backups, monitoring, and production rate limits before deployment.
- Review access controls and integration permissions before enabling production workflows.

## Author

**Youssef Waleed Mokhtar**

GitHub: https://github.com/yousefwaleed944-del
