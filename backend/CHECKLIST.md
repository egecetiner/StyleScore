# ✅ StyleScore Backend - Reorganization Checklist

## Phase 1: Core Implementation ✅ COMPLETE

### Database Schema
- [x] Add `User.stylistPoints` field
- [x] Add `User.votesCount` field
- [x] Add `User.isBlocked`, `User.blockedAt`
- [x] Add `User.lastActiveAt`
- [x] Add `Poll.popularityScore`
- [x] Add `Poll.lastVoteAt`
- [x] Add `Poll.ratingAverage`, `Poll.ratingSum`
- [x] Add `Poll.resultsByGender` (JSONB)
- [x] Add `Poll.pollData` (JSONB)
- [x] Add `Poll.archivedAt`
- [x] Change `PollStatus.ENDED` to `ARCHIVED`
- [x] Add `Vote.source` field
- [x] Add `Vote.pointsEarned` field
- [x] Create `CompetitionEntry` model
- [x] Restructure `Badge` model (type, category, period)
- [x] Add all necessary indexes

### Migration
- [x] Create migration file
- [x] Apply migration to database
- [x] Regenerate Prisma client
- [x] Verify migration success

### Services
- [x] Create `competition-matching.service.ts`
- [x] Create `leaderboard.service.ts`
- [x] Update `vote.service.ts` with stylist points
- [x] Add stylist points calculation functions
- [x] Add competition scoring functions
- [x] Add results by gender aggregation
- [x] Add popularity score calculation

### Jobs
- [x] Create `leaderboard.job.ts`
- [x] Integrate BullMQ
- [x] Schedule daily/weekly/monthly cron jobs
- [x] Add to server startup
- [x] Add to graceful shutdown

### Documentation
- [x] Create `ARCHITECTURE_UPDATE.md`
- [x] Create `IMPLEMENTATION_STATUS.md`
- [x] Create `DEVELOPER_GUIDE.md`
- [x] Create `SUMMARY.md`
- [x] Create `TS_SERVER_RESTART.md`

## Phase 2: API Routes 🚧 PENDING

### Competition Endpoints
- [ ] `POST /api/competitions/join`
  - [ ] Accept mediaUrl and caption
  - [ ] Return pollId and status
  - [ ] Handle gender validation
  - [ ] Check for existing accumulating poll
- [ ] `DELETE /api/competitions/:pollId/withdraw`
  - [ ] Allow withdrawal from accumulating polls only
  - [ ] Mark as hasLeft in CompetitionEntry
- [ ] `GET /api/competitions/status`
  - [ ] Check if user has accumulating poll
  - [ ] Return poll details and participants

### Leaderboard Endpoints
- [ ] `GET /api/leaderboards/best-styles`
  - [ ] Query param: `period` (daily/weekly/monthly)
  - [ ] Return top 10 Rate It polls
  - [ ] Include creator info
- [ ] `GET /api/leaderboards/competition`
  - [ ] Query param: `period`
  - [ ] Return top 10 users by competition points
  - [ ] Include user profile
- [ ] `GET /api/leaderboards/best-stylist`
  - [ ] Query param: `period`
  - [ ] Return top 10 users by stylist points
  - [ ] Include badges earned

### Vote Endpoint Updates
- [ ] Update `POST /api/polls/:pollId/vote`
  - [ ] Add `source` parameter to request body
  - [ ] Return `pointsEarned` and `multiplierApplied` in response
  - [ ] Update Zod schema validation

### Poll Endpoints Updates
- [ ] Update `POST /api/polls`
  - [ ] Use new competition matching service
  - [ ] Remove old competition logic
  - [ ] Handle ACCUMULATING status

## Phase 3: Feed Service Updates 🚧 PENDING

### Feed Filtering
- [ ] Implement creator gender filter
  - [ ] Accept array of genders: `[MEN, NONBINARY, OTHER]`
  - [ ] Exclude Competition polls from this filter
  - [ ] Require new feed fetch when changed
- [ ] Implement poll type filter
  - [ ] Accept array of types
  - [ ] Require new feed fetch when changed
- [ ] Results gender filter (frontend only - already done in vote service)

### Feed Caching
- [ ] Implement Redis cache for global feed (5-minute TTL)
- [ ] Cache key based on filters: `feed:global:v1:${filterHash}`
- [ ] Invalidate on new poll creation
- [ ] Invalidate on competition activation

### Feed Logic
- [ ] Implement voted poll removal
  - [ ] Remove on infinite scroll fetch
  - [ ] Remove on tab switch
  - [ ] Keep immediately after voting
- [ ] Implement popularity score sorting
- [ ] Add cursor-based pagination
- [ ] Exclude: blocked users, own polls, voted polls

## Phase 4: Socket.io Enhancements 🚧 PENDING

### Notifications
- [ ] Competition ready notification
  - [ ] Emit when 4th participant joins
  - [ ] Send to all 4 participants
- [ ] Badge earned notification
  - [ ] Emit after leaderboard calculation
  - [ ] Send to top 3 winners
- [ ] Stylist points earned notification (optional)
  - [ ] Real-time update on voting

### Handlers
- [ ] Update existing notification handler
- [ ] Add competition room management
- [ ] Add leaderboard update broadcasts

## Phase 5: Archive System 🚧 PENDING

### Archive Job
- [ ] Create `archive.job.ts`
  - [ ] Schedule daily check
  - [ ] Find polls with no votes for 6 months
  - [ ] Update status to ARCHIVED
  - [ ] Set archivedAt timestamp
- [ ] Integrate into server startup
- [ ] Add to graceful shutdown

### Archive Logic
- [ ] Exclude archived polls from feed
- [ ] Keep archived polls on user profile
- [ ] Exclude from leaderboards
- [ ] Preserve earned badges

## Phase 6: Validation & Error Handling 🚧 PENDING

### Zod Schemas
- [ ] Create `competitionSchemas.ts`
  - [ ] JoinCompetitionInput
  - [ ] WithdrawCompetitionInput
- [ ] Update `voteSchemas.ts`
  - [ ] Add source field (optional string)
- [ ] Create `leaderboardSchemas.ts`
  - [ ] LeaderboardQuery (period validation)

### Error Messages
- [ ] Add specific error for "already in competition"
- [ ] Add error for "invalid gender combination"
- [ ] Add error for "poll not accumulating"
- [ ] Add error for "leaderboard calculation failed"

## Phase 7: Testing 🚧 PENDING

### Unit Tests
- [ ] Test stylist points calculation
  - [ ] Hot or Not majority logic
  - [ ] Best Piece majority logic
  - [ ] Rate It average tolerance
  - [ ] Competition correct placements
- [ ] Test 2x multiplier logic
- [ ] Test competition matching
  - [ ] Gender compatibility
  - [ ] Queue management
  - [ ] Poll activation
- [ ] Test leaderboard calculations
  - [ ] Period range calculation
  - [ ] Badge awarding
  - [ ] Top 10 selection

### Integration Tests
- [ ] Test vote flow with source validation
- [ ] Test competition join flow
- [ ] Test leaderboard endpoint responses
- [ ] Test feed filtering with new logic
- [ ] Test Redis caching behavior

### End-to-End Tests
- [ ] Complete voting journey with points
- [ ] Complete competition creation and activation
- [ ] Leaderboard calculation and badge awarding
- [ ] Feed loading with all filters

## Phase 8: Performance & Monitoring 🚧 PENDING

### Performance
- [ ] Add database query monitoring
- [ ] Optimize leaderboard queries
- [ ] Monitor Redis cache hit rates
- [ ] Add indexes where needed
- [ ] Load test competition matching

### Monitoring
- [ ] Track stylist points distribution
- [ ] Monitor competition queue sizes
- [ ] Track leaderboard calculation time
- [ ] Monitor feed load times
- [ ] Alert on job failures

### Metrics
- [ ] Average stylist points per user
- [ ] Competition activation rate
- [ ] Vote source breakdown
- [ ] Leaderboard calculation duration
- [ ] Feed cache hit ratio

## Phase 10: Deployment 🚀 FUTURE

### Pre-Deployment
- [ ] Backup production database
- [ ] Test migration on staging
- [ ] Review all schema changes
- [ ] Load test new features
- [ ] Security audit

### Deployment Steps
- [ ] Put app in maintenance mode
- [ ] Run database migration
- [ ] Verify migration success
- [ ] Deploy new code
- [ ] Start leaderboard jobs
- [ ] Run initial calculations
- [ ] Test critical paths
- [ ] Monitor error logs
- [ ] Remove maintenance mode

### Post-Deployment
- [ ] Monitor stylist points
- [ ] Check competition matching
- [ ] Verify leaderboards updating
- [ ] Track performance metrics
- [ ] User feedback collection

## Quick Start Guide

### For Testing Right Now:
```bash
# 1. Ensure database is up to date
npx prisma migrate status

# 2. Ensure Prisma client is generated
npx prisma generate

# 3. Restart TypeScript server in VSCode
# Cmd+Shift+P → "TypeScript: Restart TS Server"

# 4. Start the server
npm run dev

# 5. In another terminal, start worker
npm run worker
```

### For Development:
1. Read `ARCHITECTURE_UPDATE.md` for technical details
2. Read `DEVELOPER_GUIDE.md` for quick reference
3. Check `IMPLEMENTATION_STATUS.md` for current state
4. Start with Phase 2: API Routes

### For Debugging:
1. Check `TS_SERVER_RESTART.md` if you see TypeScript errors
2. Run `npx prisma studio` to view database
3. Use `redis-cli` to inspect queues
4. Check server logs for job execution

---

## Priority Order

1. **CRITICAL (Do First):**
   - [ ] API Routes (Phase 2)
   - [ ] Vote endpoint source parameter
   - [ ] Competition endpoints
   - [ ] Leaderboard endpoints

2. **HIGH (Do Soon):**
   - [ ] Feed service updates
   - [ ] Validation schemas
   - [ ] Basic tests

3. **MEDIUM (Important):**
   - [ ] Socket.io notifications
   - [ ] Archive system
   - [ ] Comprehensive testing

4. **LOW (Nice to Have):**
   - [ ] Admin features
   - [ ] Advanced monitoring
   - [ ] Performance optimization

---

**Current Status:** Phase 1 Complete ✅  
**Next Step:** Start Phase 2 - API Routes  
**Estimated Completion:** Phase 2 = 2-3 days, Phase 3-4 = 2-3 days  
**Total Remaining:** ~1 week for critical features
