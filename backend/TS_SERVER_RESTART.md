# ⚠️ Important: TypeScript Server Restart Required

## Issue

After schema changes and Prisma client regeneration, VSCode's TypeScript language server may still show errors because it's caching the old Prisma types.

## Solution

### Option 1: Restart TypeScript Server (Recommended)
1. Open Command Palette: `Cmd + Shift + P` (Mac) or `Ctrl + Shift + P` (Windows/Linux)
2. Type: `TypeScript: Restart TS Server`
3. Press Enter
4. Wait for the server to restart

### Option 2: Reload VSCode Window
1. Open Command Palette: `Cmd + Shift + P` (Mac) or `Ctrl + Shift + P` (Windows/Linux)
2. Type: `Developer: Reload Window`
3. Press Enter

### Option 3: Close and Reopen VSCode
- Completely quit VSCode
- Reopen the workspace

## Verification

After restarting, these errors should disappear:

```typescript
// ✅ Should work without errors:
await prisma.user.update({
  data: { stylistPoints: { increment: 5 } }
})

await prisma.poll.update({
  data: { popularityScore: 10.5, lastVoteAt: new Date() }
})

await prisma.vote.create({
  data: { source: "home_feed", pointsEarned: 4 }
})

await prisma.competitionEntry.findMany({
  where: { pollId: "abc123" }
})
```

## If Errors Persist

1. **Double-check migration was applied:**
   ```bash
   npx prisma migrate status
   ```

2. **Regenerate Prisma client:**
   ```bash
   rm -rf node_modules/@prisma node_modules/.prisma
   npx prisma generate
   ```

3. **Check schema file:**
   ```bash
   npx prisma validate
   ```

4. **Verify types in node_modules:**
   ```bash
   cat node_modules/.prisma/client/index.d.ts | grep "stylistPoints"
   ```

## Common TypeScript Errors (Pre-Restart)

These are EXPECTED before restarting TypeScript server:

```
❌ Property 'stylistPoints' does not exist on type 'User'
❌ Property 'votesCount' does not exist on type 'User'
❌ Property 'ratingAverage' does not exist on type 'Poll'
❌ Property 'lastVoteAt' does not exist on type 'Poll'
❌ Property 'source' does not exist on type 'Vote'
❌ Property 'pointsEarned' does not exist on type 'Vote'
❌ Property 'competitionEntry' does not exist on type 'PrismaClient'
❌ Module '@prisma/client' has no exported member 'BadgePeriod'
```

After restarting TS server, all these should resolve.

## Development Workflow

Whenever you change `prisma/schema.prisma`:

1. Run migration:
   ```bash
   npx prisma migrate dev
   ```

2. Generate client:
   ```bash
   npx prisma generate
   ```

3. **Restart TypeScript Server in VSCode** ⚠️

4. Continue development

## Emergency Fix

If nothing works, try this nuclear option:

```bash
# Delete all caches
rm -rf node_modules
rm -rf .next
rm -rf .turbo
rm package-lock.json

# Fresh install
npm install
npx prisma generate

# Restart VSCode completely
```

---

**Remember:** VSCode's TypeScript server caches types aggressively. Always restart it after Prisma changes!
