# StyleScore Backend - Updated (January 2026)

> 🎯 Social polling application with stylist points, competition matching, and auto-calculated leaderboards

## 📌 Quick Links

- **[SUMMARY.md](./SUMMARY.md)** - Complete overview of recent updates ⭐
- **[CHECKLIST.md](./CHECKLIST.md)** - Implementation progress tracker
- **[DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md)** - Quick reference guide
- **[ARCHITECTURE_UPDATE.md](./ARCHITECTURE_UPDATE.md)** - Technical deep-dive
- **[TS_SERVER_RESTART.md](./TS_SERVER_RESTART.md)** - Troubleshooting guide

---

## ✨ What's New (January 2026)

### Major Features Implemented ✅
- **Stylist Points System** - Reward users for accurate voting (2x multiplier)
- **Competition Matching** - Gender-based matchmaking with Redis queues
- **Leaderboards** - Auto-calculated daily/weekly/monthly rankings
- **Results by Gender** - Real-time aggregated voting data
- **Popularity Scoring** - Time-decay algorithm for intelligent feed ranking

### Database Changes ✅
- Added 15+ new fields (stylistPoints, votesCount, popularityScore, etc.)
- Created CompetitionEntry model for proper competition tracking
- Restructured Badge system with new categories and types
- Added 10+ performance indexes

### Services Created ✅
- `competition-matching.service.ts` - Queue-based matchmaking
- `leaderboard.service.ts` - Auto-calculate rankings & award badges
- `leaderboard.job.ts` - BullMQ cron scheduler

### Still TODO 🚧
- [ ] Update Feed Service with new filtering logic
- [ ] Create competition & leaderboard API routes
- [ ] Add Socket.io notifications for competitions
- [ ] Implement archive job (6-month inactive polls)
- [ ] Write comprehensive tests

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with Firebase, PostgreSQL, Redis credentials

# Start PostgreSQL and Redis
docker-compose up -d

# Run migrations (includes new schema changes)
npx prisma migrate dev

# Generate Prisma client
npx prisma generate

# Start server
npm run dev

# In another terminal, start worker for background jobs
npm run worker
```

**⚠️ Important:** After running `npx prisma generate`, restart TypeScript server in VSCode:
- `Cmd+Shift+P` → "TypeScript: Restart TS Server"

See [TS_SERVER_RESTART.md](./TS_SERVER_RESTART.md) if you encounter TypeScript errors.

---

## 📚 Documentation Structure

### For Developers
1. **Start here:** [SUMMARY.md](./SUMMARY.md) - Complete overview
2. **What to build:** [CHECKLIST.md](./CHECKLIST.md) - Task list
3. **How to build:** [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md) - Code examples

### For Technical Details
4. **Architecture:** [ARCHITECTURE_UPDATE.md](./ARCHITECTURE_UPDATE.md) - Full specification
5. **Progress:** [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) - Status tracker

---

## 🎮 Key Features

### Stylist Points System
Reward users for voting with the majority:

| Poll Type | Condition | Points | Multiplier |
|-----------|-----------|--------|------------|
| Hot or Not | Vote with majority | 2 | After 10 votes: 2x |
| Best Piece | Vote with majority | 2-4 (# of options) | After 10 votes: 2x |
| Rate It | Within ±0.5 of average | 5 | After 10 votes: 2x |
| Competition | Per correct placement | 2 each | After 10 votes: 2x |

**Anti-Gaming Protection:** Points only earned from home feed (`source: "home_feed"`)

### Competition Matching
- Gender-based Redis queues (men, women, nonbinary, other)
- **Rule:** Men and women cannot compete in the same poll
- Automatic activation when 4 compatible participants join
- Indefinite waiting (no timeout)

### Leaderboards
Three categories, calculated via cron jobs:

1. **Best Styles** - Top 10 Rate It polls by average rating
2. **Competition Championship** - Top 10 users by competition points
3. **Best Stylist** - Top 10 users by stylist points

- Daily: Midnight UTC (`0 0 * * *`)
- Weekly: Monday midnight UTC (`0 0 * * 1`)
- Monthly: 1st of month UTC (`0 0 1 * *`)

Top 3 receive badges automatically!

---

## 🔧 Tech Stack

- **Runtime:** Node.js 20+
- **Framework:** Fastify (high performance)
- **Database:** PostgreSQL 15+ with Prisma ORM
- **Cache/Queue:** Redis 7+ with BullMQ
- **Real-time:** Socket.io with Redis adapter
- **Auth:** Firebase Admin SDK
- **Media:** Cloudinary SDK
- **Jobs:** BullMQ (Redis-based)
- **Logging:** Pino
- **Monitoring:** Sentry + PostHog

---

## 📊 Database Models

### Enhanced Models
- **User:** + stylistPoints, votesCount, lastActiveAt, isBlocked
- **Poll:** + popularityScore, lastVoteAt, ratingAverage, resultsByGender (JSONB)
- **Vote:** + source, pointsEarned
- **Badge:** Restructured with type, category, period, score

### New Models
- **CompetitionEntry:** Links users to competition polls with points tracking

See [prisma/schema.prisma](./prisma/schema.prisma) for full schema.

---

## 🎯 API Endpoints

### Existing (Updated)
```http
POST /api/polls/:pollId/vote
{
  "choice": { "choice": "HOT" },
  "source": "home_feed"  # NEW - Required for stylist points
}

Response:
{
  "vote": { ... },
  "pointsEarned": 4,      # NEW
  "multiplierApplied": true  # NEW
}
```

### New (To Be Implemented)
```http
POST /api/competitions/join
GET /api/leaderboards/best-styles?period=daily
GET /api/leaderboards/competition?period=weekly
GET /api/leaderboards/best-stylist?period=monthly
```

---

## 🧪 Testing

```bash
# Run tests
npm test

# With coverage
npm test -- --coverage

# Watch mode
npm test -- --watch
```

### Priority Test Areas
1. Stylist points calculation accuracy
2. Competition gender rules enforcement
3. Leaderboard calculation correctness
4. Results by gender aggregation
5. Popularity score algorithm

---

## 🐛 Troubleshooting

### TypeScript Errors After Schema Changes
**Solution:** Restart TypeScript server in VSCode
1. `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P` (Windows/Linux)
2. Type: "TypeScript: Restart TS Server"
3. Press Enter

See [TS_SERVER_RESTART.md](./TS_SERVER_RESTART.md) for details.

### Common Issues
- **"Property 'stylistPoints' does not exist"** → Restart TS server
- **"Module has no exported member 'BadgePeriod'"** → Run `npx prisma generate`
- **BullMQ jobs not running** → Check Redis: `redis-cli ping`
- **Migration fails** → Backup database, review conflicts

---

## 📁 Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma              # Database schema (UPDATED)
│   └── migrations/                # Migration history
├── src/
│   ├── config/                    # Configuration
│   ├── jobs/
│   │   ├── cleanup.job.ts
│   │   └── leaderboard.job.ts     # NEW - Cron scheduler
│   ├── middleware/                # Auth, validation, rate limiting
│   ├── routes/                    # API routes (needs updates)
│   ├── services/
│   │   ├── competition-matching.service.ts  # NEW
│   │   ├── leaderboard.service.ts           # NEW
│   │   ├── vote.service.ts                  # UPDATED
│   │   ├── feed.service.ts                  # needs updates
│   │   └── poll.service.ts                  # needs updates
│   ├── sockets/                   # Socket.io handlers
│   └── server.ts                  # Entry point (UPDATED)
├── SUMMARY.md                      # NEW - Complete overview
├── ARCHITECTURE_UPDATE.md          # NEW - Technical spec
├── DEVELOPER_GUIDE.md              # NEW - Quick reference
├── IMPLEMENTATION_STATUS.md        # NEW - Progress tracker
├── CHECKLIST.md                    # NEW - Task list
└── TS_SERVER_RESTART.md            # NEW - Troubleshooting
```

---

## 🔐 Environment Variables

```bash
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/stylescore"

# Redis
REDIS_URL="redis://localhost:6379"
REDIS_HOST="localhost"
REDIS_PORT="6379"

# Firebase
FIREBASE_PROJECT_ID="your-project"
FIREBASE_CLIENT_EMAIL="..."
FIREBASE_PRIVATE_KEY="..."

# Cloudinary
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."

# Server
PORT=3000
NODE_ENV="development"
CORS_ORIGINS="http://localhost:8081"

# Optional
SENTRY_DSN="..."
POSTHOG_API_KEY="..."
```

---

## 🚀 Deployment

### Docker
```bash
docker build -t stylescore-backend .
docker run -p 3000:3000 --env-file .env stylescore-backend
```

### Docker Compose
```bash
docker-compose up -d
```

---

## 📈 Performance

### Critical Indexes
- `Poll.popularityScore DESC` - Feed ranking ⚡
- `User.stylistPoints DESC` - Best Stylist leaderboard
- `CompetitionEntry.totalPoints DESC` - Competition Championship
- `Poll.ratingAverage DESC` - Best Styles leaderboard

### Caching Strategy
- Global feed: 5-minute TTL
- Leaderboards: 24-hour TTL (updated by cron)
- Results by gender: Stored in JSONB (no cache needed)

---

## 🎓 Next Steps

1. **Read the docs:** Start with [SUMMARY.md](./SUMMARY.md)
2. **Check progress:** Review [CHECKLIST.md](./CHECKLIST.md)
3. **Start coding:** Use [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md) as reference
4. **Need help?** See [TS_SERVER_RESTART.md](./TS_SERVER_RESTART.md) for troubleshooting

---

## 📞 Support

- **Documentation:** See markdown files in root directory
- **Issues:** Check TypeScript errors guide first
- **Questions:** Review developer guide for code examples

---

**Status:** Core implementation complete ✅  
**Next:** API routes → Feed updates → Testing  
**Updated:** January 23, 2026
