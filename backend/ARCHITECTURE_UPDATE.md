# StyleScore Backend - Updated Architecture

## 🎯 Overview

StyleScore is a social polling application with 4 poll types, real-time chat, leaderboards, and a sophisticated voting system with stylist points rewards.

## 📋 Recent Updates (January 2026)

### Major Schema Changes

1. **User Model Enhancements**
   - Added `stylistPoints` - tracks user's accuracy in voting
   - Added `votesCount` - tracks total votes for 2x multiplier after 10 votes
   - Added `isBlocked`, `blockedAt` - blocking status
   - Added `lastActiveAt` - track user activity

2. **Poll Model Enhancements**
   - Added `lastVoteAt` - for archive job tracking
   - Added `ratingAverage`, `ratingSum` - for Rate It polls
   - Added `resultsByGender` (JSONB) - aggregated results by gender
   - Added `pollData` (JSONB) - flexible poll-specific data
   - Added `archivedAt` - soft archive timestamp
   - Changed status from `ENDED` to `ARCHIVED`

3. **Vote Model Enhancements**
   - Added `source` - tracks if vote came from "home_feed" (required for stylist points)
   - Added `pointsEarned` - stylist points earned from this vote

4. **New CompetitionEntry Model**
   - Tracks individual participants in competition polls
   - Stores `totalPoints` accumulated from rankings
   - Stores `placement` (1-4) for final results
   - Tracks `hasLeft` for withdrawals

5. **Badge Model Restructure**
   - Changed from `BadgeCategory` (STYLIST, CHAMPION, STYLE) to (BEST_STYLES, COMPETITION_CHAMPIONSHIP, BEST_STYLIST)
   - Changed from `BadgeTimeframe` to `BadgePeriod`
   - Added `BadgeType` (FIRST_PLACE, SECOND_PLACE, THIRD_PLACE)
   - Added `score` - the score that earned the badge
   - Added `pollId` - reference for Best Styles badges

## 🏗️ New Services

### 1. Competition Matching Service (`competition-matching.service.ts`)

Handles the complex logic for matching users into competition polls:

**Key Features:**
- Gender-based matching queues (men, women, nonbinary, other)
- Men and women CANNOT be in the same competition
- Nonbinary/other can compete with anyone
- Redis queues for efficient matching
- Automatic activation when 4 participants join
- Withdrawal support for accumulating polls

**API:**
```typescript
joinCompetition(userId: string, mediaUrl: string, caption?: string)
withdrawFromCompetition(userId: string, pollId: string)
```

### 2. Leaderboard Service (`leaderboard.service.ts`)

Calculates and caches leaderboards across three categories:

**Categories:**
1. **Best Styles** - Top 10 Rate It polls with highest average ratings
2. **Competition Championship** - Top 10 users by competition points
3. **Best Stylist** - Top 10 users by stylist points earned

**Features:**
- Minimum 50 votes required for eligibility
- Separate calculations for DAILY, WEEKLY, MONTHLY periods
- Automatic badge awarding to top 3
- Redis caching (24 hour TTL)
- SQL aggregation for performance

**API:**
```typescript
calculateLeaderboards(period: 'DAILY' | 'WEEKLY' | 'MONTHLY')
getLeaderboard(category: string, period: string)
```

### 3. Leaderboard Job (`leaderboard.job.ts`)

BullMQ-based job scheduler for automatic leaderboard calculations:

**Schedule:**
- Daily: Every day at midnight UTC (`0 0 * * *`)
- Weekly: Every Monday at midnight UTC (`0 0 * * 1`)
- Monthly: 1st of month at midnight UTC (`0 0 1 * *`)

## 🎮 Enhanced Vote Service

### Stylist Points System

**Core Rules:**
1. Points ONLY earned from polls accessed via home feed (`source: "home_feed"`)
2. Poll must have 20+ existing votes
3. 2x multiplier applied after user has cast 10 votes
4. Points tracked in `Vote.pointsEarned` and `User.stylistPoints`

**Points by Poll Type:**

| Poll Type | Condition | Points |
|-----------|-----------|--------|
| Hot or Not | Vote with majority | 2 |
| Best Piece | Vote with majority | # of options (2-4) |
| Rate It | Within ±0.5 of average | 5 |
| Competition | Per correct placement | 2 each |

**Example Flow:**
```typescript
// Frontend sends:
{
  pollId: "abc123",
  choice: { choice: "HOT" },
  source: "home_feed"  // REQUIRED for stylist points
}

// Backend calculates:
// - Poll has 50 votes
// - 60% voted HOT (majority)
// - User voted HOT → 2 points
// - User has 12 total votes → 2x multiplier → 4 points
// - User.stylistPoints += 4
// - User.votesCount += 1
```

### Results by Gender

Aggregated in real-time and stored in `Poll.resultsByGender` (JSONB):

```json
{
  "all": { "HOT": 45, "NOT": 25 },
  "men": { "HOT": 20, "NOT": 10 },
  "women": { "HOT": 18, "NOT": 12 },
  "nonbinary": { "HOT": 5, "NOT": 2 },
  "other": { "HOT": 2, "NOT": 1 }
}
```

**Benefits:**
- No additional API calls for gender-filtered results
- Frontend can filter results in real-time
- Efficient storage and retrieval
- Works for all poll types

## 🔄 Feed Architecture

### Popularity Score Algorithm

Polls are ranked by a time-decay popularity score:

```typescript
const ageInHours = (now - poll.createdAt) / (1000 * 60 * 60);
const decayFactor = Math.pow(ageInHours + 2, 1.5);
const score = (poll.voteCount * 2 + poll.commentCount) / decayFactor;
```

**Characteristics:**
- Votes count 2x more than comments
- Exponential time decay (power of 1.5)
- Newer polls naturally rank higher
- Active polls stay relevant longer

### Feed Filters

**Type 1: Creator Gender Filter**
- Filters polls by creator's gender
- Array-based: `[MEN, NONBINARY, OTHER]` excludes `WOMEN`
- Competition polls EXEMPT (contain multiple users)
- Requires new API call when changed

**Type 2: Results Gender Filter**
- Frontend-only filtering using `resultsByGender`
- No API call needed
- Works in bottom sheets and results views
- Real-time calculations

**Type 3: Poll Type Filter**
- Filter by HOT_OR_NOT, BEST_PIECE, RATE_IT, COMPETITION
- Requires new API call when changed

## 🏆 Competition Polls

### Matching Logic

```
User A (MEN) → Joins → Creates accumulating poll → Added to MEN, NONBINARY, OTHER queues

User B (WOMEN) → Joins → Cannot join User A's poll → Creates new accumulating poll → Added to WOMEN, NONBINARY, OTHER queues

User C (NONBINARY) → Joins → Can join EITHER poll → Joins User A's poll

User D (MEN) → Joins → Joins User A's poll

User E (OTHER) → Joins → Joins User A's poll

Poll activated! 4 participants: A (MEN), C (NONBINARY), D (MEN), E (OTHER)
```

### Voting & Scoring

Users rank participants 1st-4th:
- 1st place → 10 points
- 2nd place → 6 points
- 3rd place → 3 points
- 4th place → 0 points

Points accumulate in `CompetitionEntry.totalPoints` for leaderboard rankings.

## 🚨 Archive System

Polls that receive no votes for 6 consecutive months:
- Status changes to `ARCHIVED`
- `archivedAt` timestamp set
- Removed from home feed
- Still visible on user profiles
- Excluded from leaderboards
- Earned badges preserved

Implementation via cron job (to be added):
```typescript
// Run daily
const sixMonthsAgo = new Date();
sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

await prisma.poll.updateMany({
  where: {
    status: 'ACTIVE',
    lastVoteAt: { lt: sixMonthsAgo }
  },
  data: {
    status: 'ARCHIVED',
    archivedAt: new Date()
  }
});
```

## 📊 Database Indexes

Critical indexes for performance:

**User Table:**
- `stylistPoints DESC` - Best Stylist leaderboard
- `lastActiveAt` - Activity tracking

**Poll Table:**
- `popularityScore DESC` - Feed ranking (CRITICAL)
- `voteCount DESC` - Top polls
- `ratingAverage DESC` - Best Styles leaderboard
- `lastVoteAt` - Archive job

**Vote Table:**
- `createdAt` - Time-based queries

**CompetitionEntry Table:**
- `totalPoints DESC` - Competition Championship leaderboard

## 🔐 Security Notes

1. **Stylist Points Anti-Gaming:**
   - Backend validates `source` parameter
   - Only home feed votes count
   - Prevents leaderboard → profile → vote exploitation

2. **Vote Source Validation:**
   ```typescript
   if (source === 'home_feed' && poll.voteCount >= 20) {
     // Calculate points
   } else {
     // No points earned
   }
   ```

3. **Block Relations:**
   - Bidirectional foreign keys added
   - Cascade delete on user deletion

## 🚀 Deployment Checklist

- [x] Update Prisma schema
- [x] Create migration
- [x] Add CompetitionEntry model
- [x] Update Vote service with stylist points
- [x] Add Competition Matching service
- [x] Add Leaderboard service
- [x] Add Leaderboard job scheduler
- [ ] Update Feed service with gender filtering
- [ ] Add archive cron job
- [ ] Update API routes
- [ ] Add leaderboard endpoints
- [ ] Update Socket.io for competition notifications
- [ ] Add tests for stylist points calculation
- [ ] Add tests for competition matching
- [ ] Update API documentation

## 📝 API Changes

### Vote Endpoint
```typescript
POST /api/polls/:pollId/vote

Request:
{
  choice: { choice: "HOT" },
  source: "home_feed"  // NEW - required for stylist points
}

Response:
{
  vote: { ... },
  pointsEarned: 4,
  multiplierApplied: true
}
```

### Competition Endpoint (NEW)
```typescript
POST /api/competitions/join

Request:
{
  mediaUrl: "https://...",
  caption: "My outfit"
}

Response:
{
  pollId: "abc123",
  status: "waiting" | "joined"
}
```

### Leaderboard Endpoints (NEW)
```typescript
GET /api/leaderboards/best-styles?period=daily
GET /api/leaderboards/competition?period=weekly
GET /api/leaderboards/best-stylist?period=monthly
```

## 🔧 Environment Variables

Add to `.env`:
```bash
# Redis for BullMQ
REDIS_HOST=localhost
REDIS_PORT=6379

# Cron job schedule (optional, uses defaults)
LEADERBOARD_CRON_DAILY="0 0 * * *"
LEADERBOARD_CRON_WEEKLY="0 0 * * 1"
LEADERBOARD_CRON_MONTHLY="0 0 1 * *"
```

## 🧪 Testing

Key test scenarios:

1. **Stylist Points:**
   - Verify points only earned from home feed
   - Verify 2x multiplier after 10 votes
   - Verify different point calculations per poll type

2. **Competition Matching:**
   - Test gender segregation
   - Test queue management
   - Test poll activation at 4 participants
   - Test withdrawal from accumulating polls

3. **Leaderboards:**
   - Verify 50 vote minimum
   - Verify badge awarding
   - Verify Redis caching
   - Verify period calculations

4. **Results by Gender:**
   - Verify aggregation accuracy
   - Verify all poll types
   - Verify frontend filtering

## 📚 Migration Guide

To migrate existing data:

```sql
-- Set default values for new fields
UPDATE users SET 
  "stylistPoints" = 0,
  "votesCount" = 0,
  "lastActiveAt" = CURRENT_TIMESTAMP;

-- Recalculate popularity scores
UPDATE polls SET 
  "popularityScore" = (
    ("voteCount" * 2 + "commentCount") / 
    POWER(EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - "createdAt")) / 3600 + 2, 1.5)
  );

-- Initialize resultsByGender
UPDATE polls SET 
  "resultsByGender" = '{"all": {}, "men": {}, "women": {}, "nonbinary": {}, "other": {}}'::jsonb
WHERE "resultsByGender" IS NULL;
```

## 🎓 Learning Resources

- [BullMQ Documentation](https://docs.bullmq.io/)
- [Prisma JSONB Fields](https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields#working-with-json-fields)
- [Redis Queue Patterns](https://redis.io/docs/manual/patterns/distributed-locks/)
- [Time Decay Algorithms](https://medium.com/@paolorossi/how-the-popularity-of-content-decays-over-time-6e8c5a5b5c5c)

## 📞 Support

For questions or issues with the new architecture:
1. Check this README
2. Review the technical specification document
3. Check Prisma schema comments
4. Review service implementation comments
