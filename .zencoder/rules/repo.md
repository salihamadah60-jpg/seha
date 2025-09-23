---
description: Repository Information Overview
alwaysApply: true
---

# Seha Medical System Information

## Summary
Seha is a full-stack web application for managing medical leaves in a healthcare system. It consists of a Node.js Express backend and a React frontend. The system allows users to authenticate, view their medical leaves, and administrators to manage leave records.

## Structure
- **client/**: React frontend application built with Vite
- **models/**: Mongoose data models for MongoDB
- **routes/**: Express API routes
- **middleware/**: Authentication and request processing middleware
- **views/**: Handlebars templates for PDF generation
- **utils/**: Utility functions including SMS sending
- **conf.d/**: Nginx/Apache configuration files
- **generated_pdfs/**: Storage for generated PDF documents

## Language & Runtime
**Language**: JavaScript (Node.js backend, React frontend)
**Version**: Node.js 18
**Build System**: npm (backend), Vite (frontend)
**Package Manager**: npm

## Dependencies
**Backend Dependencies**:
- express: ^4.21.1 (Web framework)
- mongoose: ^8.8.1 (MongoDB ODM)
- jsonwebtoken: ^9.0.2 (Authentication)
- puppeteer: ^24.2.1 (PDF generation)
- twilio: ^5.4.0 (SMS notifications)
- express-handlebars: ^8.0.1 (Template engine)
- winston: ^3.17.0 (Logging)

**Frontend Dependencies**:
- react: ^18.3.1
- react-dom: ^18.3.1
- react-router-dom: ^7.0.1
- jspdf: ^2.5.2 (PDF generation)
- html2canvas: ^1.4.1 (Screenshot for PDF)
- hijri-date: ^0.2.2 (Hijri calendar support)

## Build & Installation
**Backend:**
```bash
npm install
npm start
```

**Frontend:**
```bash
cd client
npm install
npm run dev
```

## Docker
**Backend Dockerfile**: Located at root directory
**Image**: Node.js 18
**Port**: 4000
**Command**: npm start

**Frontend Dockerfile**: Located at client/ directory
**Image**: Node.js 18
**Port**: 5173
**Command**: npm run dev

## Deployment
**Process Manager**: PM2 (ecosystem.config.cjs)
**Web Server**: Apache/Nginx (conf.d/seha.conf)
**Domain**: seha.work
**SSL**: Let's Encrypt certificates

## Database
**Type**: MongoDB
**Connection**: Environment variable MONGODB_URI
**Models**:
- User: Authentication and role management
- Leave: Medical leave records with multilingual support

## API Routes
**Authentication**: /auth/login
**User Management**: /users
**Leave Management**: /api
**PDF Generation**: /convert

## Testing
No formal testing framework is configured, but the package.json includes:
- @testing-library/jest-dom: ^6.6.3
- @testing-library/react: ^16.0.1
- @testing-library/user-event: ^14.5.2