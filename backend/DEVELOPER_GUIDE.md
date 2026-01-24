# StyleScore Backend - Developer Quick Reference

## 🚀 Quick Start Commands

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Start development server
npm run dev

# Start worker for jobs (separate terminal)
npm run worker

# View database in Prisma Studio
npx prisma studio
```

## 📁 Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma           # Database schema
│   ├── migrations/             # Migration files
│   └── seed.ts                 # Seed data
├── src/
│   ├── config/                 # Configuration files
│   ├── jobs/                   # Background jobs (BullMQ)
│   │   ├── cleanup.job.ts
│   │   └── leaderboard.job.ts  # NEW
│   ├── middleware/             # Fastify middleware
│   ├── routes/                 # API routes
│   ├── services/               # Business logic
│   │   ├── competition-matching.service.ts  # NEW
│   │   ├── leaderboard.service.ts           # NEW
│   │   ├── feed.service.ts
│   │   ├── poll.service.ts
│   │   ├── vote.service.ts     # UPDATED with stylist points
│   │   └── user.service.ts
│   ├── sockets/                # Socket.io handlers
│   ├── types/                  # TypeScript types
│   ├── utils/                  # Utility functions
│   └── server.ts               # Main entry point
└── ARCHITECTURE_UPDATE.md      # This update guide
```

## 🎯 Key Concepts

### Stylist Points
- **Earned:** Only from home feed votes (`source: "home_feed"`)
- **Requirement:** Poll must have 20+ votes
- **Multiplier:** 2x after user has cast 10 votes
- **Storage:** `User.stylistPoints`, `Vote.pointsEarned`

### Competition Matching
- **Queues:** Redis-based (men, women, nonbinary, other)
- **Rule:** Men and women cannot compete together
- **Activation:** Automatic when 4 participants join
- **Model:** `CompetitionEntry` tracks participants

### Leaderboards
- **Categories:** Best Styles, Competition Championship, Best Stylist
- **Periods:** Daily, Weekly, Monthly
- **Minimum:** 50 votes required
- **Cache:** Redis (24-hour TTL)
- **Jobs:** BullMQ cron schedules

## 📊 Database Models

### User (Enhanced)
```typescript
{
  id: string              // Firebase UID
  stylistPoints: number   // NEW - voting accuracy points
  votesCount: number      // NEW - for 2x multiplier
  isBlocked: boolean      // NEW
  lastActiveAt: DateTime  // NEW
  // ... existing fields
}
```

### Poll (Enhanced)
```typescript
{
  id: string
  popularityScore: number     // NEW - feed ranking
  lastVoteAt: DateTime        // NEW - for archive
  ratingAverage: number       // NEW - for Rate It
  resultsByGender: JSON       // NEW - aggregated results
  pollData: JSON              // NEW - flexible storage
  archivedAt: DateTime        // NEW - soft archive
  status: ACCUMULATING | ACTIVE | ARCHIVED  // UPDATED
  // ... existing fields
}
```

### Vote (Enhanced)
```typescript
{
  id: string
  source: string          // NEW - "home_feed" for points
  pointsEarned: number    // NEW - stylist points from vote
  voterGender: Gender     // For results aggregation
  // ... existing fields
}
```

### CompetitionEntry (New)
```typescript
{
  id: string
  pollId: string
  userId: string
  mediaUrl: string
  totalPoints: number     // Accumulated from rankings
  placement: number       // Final placement (1-4)
  hasLeft: boolean        // Withdrawal status
  joinedAt: DateTime
}
```

### Badge (Restructured)
```typescript
{
  id: string
  type: FIRST_PLACE | SECOND_PLACE | THIRD_PLACE  // NEW
  category: BEST_STYLES | COMPETITION_CHAMPIONSHIP | BEST_STYLIST  // UPDATED
  period: DAILY | WEEKLY | MONTHLY  // UPDATED from timeframe
  placement: number       // NEW - 1, 2, or 3
  score: number           // NEW - winning score
  pollId: string          // NEW - for Best Styles
  // ... existing fields
}
```

## 🔄 Common Workflows

### Creating a Vote with Stylist Points
```typescript
// In route handler
const { vote, pointsEarned, multiplierApplied } = await castVote(
  userId,
  userGender,
  {
    pollId,
    choice: { choice: "HOT" },
    source: "home_feed"  // REQUIRED for stylist points
  }
);

// Response
return {
  vote,
  pointsEarned,         // 0, 2, 4, 5, etc.
  multiplierApplied     // true if user has 10+ votes
};
```

### Joining a Competition
```typescript
import { joinCompetition } from '../services/competition-matching.service.js';

const result = await joinCompetition(
  userId,
  mediaUrl,
  caption
);

// result.status = "waiting" | "joined"
// result.pollId = created or joined poll ID
```

### Getting Leaderboard Data
```typescript
import { getLeaderboard } from '../services/leaderboard.service.js';

const topUsers = await getLeaderboard(
  'best-stylist',  // or 'best-styles', 'competition'
  'DAILY'          // or 'WEEKLY', 'MONTHLY'
);

// Returns cached array of top 10 entries
```

### Calculating Leaderboards Manually
```typescript
import { calculateLeaderboards } from '../services/leaderboard.service.js';

await calculateLeaderboards('DAILY');
// Calculates and caches all three categories for the period
```

## 🎮 Stylist Points Algorithm

### Hot or Not
```typescript
// 2 points if voting with majority
const hotVotes = poll.resultsByGender.all.HOT;
const notVotes = poll.resultsByGender.all.NOT;
const majority = hotVotes > notVotes ? "HOT" : "NOT";
const points = userVote === majority ? 2 : 0;
```

### Best Piece
```typescript
// Points = # of options if voting with majority
const votes = {
  choice0: 30,
  choice1: 50,  // Majority
  choice2: 15,
  choice3: 5
};
const points = userVotedForChoice1 ? 4 : 0; // 4 options
```

### Rate It
```typescript
// 5 points if within ±0.5 of average
const average = poll.ratingAverage; // e.g., 6.8
const userRating = 7; // User's vote
const points = Math.abs(userRating - average) <= 0.5 ? 5 : 0;
```

### Competition
```typescript
// 2 points per correctly placed participant
const actualRanking = [A, B, C, D];  // Final results
const userRanking = [A, C, B, D];    // User's vote
// A in correct place: 2 points
// C in wrong place: 0 points
// B in wrong place: 0 points
// D in correct place: 2 points
// Total: 4 points
```

## 🏆 Leaderboard Calculations

### Best Styles
```sql
SELECT polls.*
FROM polls
WHERE type = 'RATE_IT'
  AND status = 'ACTIVE'
  AND vote_count >= 50
  AND created_at >= period_start
  AND created_at <= period_end
ORDER BY rating_average DESC
LIMIT 10
```

### Competition Championship
```sql
SELECT 
  user_id,
  SUM(total_points) as score
FROM competition_entries
JOIN polls ON poll_id = polls.id
WHERE polls.created_at >= period_start
  AND polls.created_at <= period_end
  AND polls.vote_count >= 50
GROUP BY user_id
ORDER BY score DESC
LIMIT 10
```

### Best Stylist
```sql
SELECT *
FROM users
WHERE id IN (
  SELECT DISTINCT voter_id
  FROM votes
  WHERE created_at >= period_start
    AND created_at <= period_end
    AND points_earned > 0
)
ORDER BY stylist_points DESC
LIMIT 10
```

## 🔍 Debugging Tips

### Check Stylist Points
```sql
-- View user's stylist points history
SELECT 
  v.created_at,
  v.source,
  v.points_earned,
  p.type as poll_type,
  p.vote_count
FROM votes v
JOIN polls p ON v.poll_id = p.id
WHERE v.voter_id = 'USER_ID'
  AND v.points_earned > 0
ORDER BY v.created_at DESC;
```

### Check Competition Queues
```bash
# Redis CLI
redis-cli

# View queue contents
LRANGE competition:queue:men 0 -1
LRANGE competition:queue:women 0 -1
LRANGE competition:queue:nonbinary 0 -1
LRANGE competition:queue:other 0 -1
```

### Check BullMQ Jobs
```bash
# View all jobs
redis-cli KEYS bull:leaderboards:*

# View repeatable jobs
redis-cli SMEMBERS bull:leaderboards:repeat
```

### Check Results by Gender
```sql
-- View aggregated results
SELECT 
  id,
  type,
  vote_count,
  results_by_gender
FROM polls
WHERE results_by_gender IS NOT NULL
ORDER BY created_at DESC
LIMIT 5;
```

## ⚠️ Common Pitfalls

1. **Forgetting to regenerate Prisma**
   ```bash
   # After schema changes, always run:
   npx prisma generate
   ```

2. **Not setting vote source**
   ```typescript
   // ❌ Wrong - no stylist points earned
   { pollId, choice: {...} }
   
   // ✅ Correct
   { pollId, choice: {...}, source: "home_feed" }
   ```

3. **Competition matching gender rules**
   ```typescript
   // ❌ Wrong - will fail
   joinCompetition(MEN_USER) + joinCompetition(WOMEN_USER) // Same poll
   
   // ✅ Correct - separate polls
   joinCompetition(MEN_USER) + joinCompetition(NONBINARY_USER) // Same poll OK
   ```

4. **Leaderboard minimum votes**
   ```typescript
   // ❌ Won't appear in leaderboard
   Poll with 40 votes (< 50 minimum)
   
   // ✅ Will appear
   Poll with 50+ votes
   ```

## 🧪 Testing Checklist

- [ ] Vote with `source: "home_feed"` earns points
- [ ] Vote without `source` earns no points
- [ ] Vote on poll with <20 votes earns no points
- [ ] 11th vote applies 2x multiplier
- [ ] Men cannot join women's competition
- [ ] Nonbinary can join any competition
- [ ] 4th participant activates competition
- [ ] Leaderboard requires 50+ votes
- [ ] Top 3 receive badges
- [ ] Results by gender aggregate correctly

## 📚 Key Files to Reference

- **Schema:** `prisma/schema.prisma`
- **Vote Logic:** `src/services/vote.service.ts`
- **Competition:** `src/services/competition-matching.service.ts`
- **Leaderboard:** `src/services/leaderboard.service.ts`
- **Jobs:** `src/jobs/leaderboard.job.ts`
- **Types:** `src/types/index.ts`

## 🎓 Further Reading

- [Prisma Documentation](https://www.prisma.io/docs)
- [BullMQ Guide](https://docs.bullmq.io/)
- [Fastify Documentation](https://www.fastify.io/docs/latest/)
- [Redis Commands](https://redis.io/commands)

---

**Quick Help:**
- Schema issues? Run `npx prisma generate`
- Type errors? Check if Prisma client is up to date
- Jobs not running? Check BullMQ worker is started
- Points not working? Verify `source` parameter
