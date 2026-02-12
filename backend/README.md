# StyleScore Backend

Production-ready Node.js backend for the StyleScore social polling application.

## Tech Stack

- **Framework**: Fastify
- **Language**: TypeScript (strict mode)
- **Database**: PostgreSQL with Prisma ORM
- **Cache/Queue**: Redis with ioredis
- **Real-time**: Socket.io with Redis adapter
- **Jobs**: BullMQ
- **Auth**: Firebase Admin SDK
- **Validation**: Zod
- **Logging**: Pino
- **Monitoring**: Sentry + PostHog

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Firebase project with service account

### 1. Setup Environment

```bash
cd backend
cp .env.example .env
# Edit .env with your Firebase credentials
```

### 2. Start Dependencies

```bash
yarn docker:up
# Starts PostgreSQL (port 5432) and Redis (port 6379)
```

### 3. Install & Setup Database

```bash
yarn install
yarn prisma:migrate
yarn prisma:generate
```

### 4. Start Development Server

```bash
yarn dev
# Server runs at http://localhost:3000
```

## API Endpoints

### Health Check

```
GET /health
```

### Users

```
POST   /api/v1/users/sync          # Sync user after Firebase auth
GET    /api/v1/users/me            # Get current user profile
PATCH  /api/v1/users/me            # Update current user profile
GET    /api/v1/users/:id           # Get user by ID
GET    /api/v1/users/username/:username  # Get user by username
GET    /api/v1/users/search?q=     # Search users
```

### Polls

```
POST   /api/v1/polls               # Create poll
GET    /api/v1/polls/:id           # Get poll by ID
GET    /api/v1/polls/user/:id      # Get user's polls
POST   /api/v1/polls/:id/vote      # Vote on poll
GET    /api/v1/polls/:id/results   # Get vote results
DELETE /api/v1/polls/:id           # Delete poll
```

### Feed

```
GET    /api/v1/feed/following      # Following feed (requires auth)
GET    /api/v1/feed/discover       # Discover feed (public)
```

### Follow

```
POST   /api/v1/users/:id/follow    # Follow user
DELETE /api/v1/users/:id/follow    # Unfollow user
GET    /api/v1/users/:id/followers # Get followers
GET    /api/v1/users/:id/following # Get following
```

### Notifications

```
GET    /api/v1/notifications       # Get notifications
GET    /api/v1/notifications/unread-count
PATCH  /api/v1/notifications/:id/read
POST   /api/v1/notifications/read-all
DELETE /api/v1/notifications/:id
```

## Socket.io Events

### Connection

```javascript
// Client
const socket = io('http://localhost:3000', {
  auth: { token: 'firebase-id-token' },
});
```

### Chat

```javascript
// Send message
socket.emit('chat:send', { receiverId, content, tempId }, ack);

// Receive message
socket.on('chat:message', message => {});

// Typing indicator
socket.emit('chat:typing', { receiverId, isTyping });

// Mark as read
socket.emit('chat:read', { senderId });

// Get history
socket.emit('chat:history', { partnerId, cursor, limit }, ack);
```

### Notifications

```javascript
socket.on('notifications:new', notification => {});
socket.on('notifications:count', ({ count }) => {});
```

## Background Jobs

| Job               | Schedule     | Description                     |
| ----------------- | ------------ | ------------------------------- |
| Badge Calculation | Daily/Weekly | Awards top voter/creator badges |
| Poll Expiry       | Every 5 min  | Closes expired polls            |
| Feed Refresh      | Hourly       | Recalculates popularity scores  |

## Project Structure

```
src/
├── config/         # Configuration (Firebase, Redis, DB)
├── middleware/     # Auth, validation, rate limiting
├── routes/         # API endpoints
├── services/       # Business logic
├── sockets/        # Socket.io handlers
├── jobs/           # BullMQ workers
├── types/          # TypeScript types
├── utils/          # Helpers
└── server.ts       # Entry point
```

## Production Deployment

### Build

```bash
yarn build
```

### Docker

```bash
docker build -t stylescore-backend .
docker run -p 3000:3000 --env-file .env stylescore-backend
```

### Environment Variables

See `.env.example` for all required variables:

- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `FIREBASE_*` - Firebase Admin SDK credentials
- `SENTRY_DSN` - Sentry error tracking
- `POSTHOG_*` - Analytics

## License

MIT
