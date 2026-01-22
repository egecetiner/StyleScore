/**
 * Generate a cursor for pagination
 */
export function encodeCursor(data: Record<string, unknown>): string {
    return Buffer.from(JSON.stringify(data)).toString('base64url');
}

/**
 * Decode a pagination cursor
 */
export function decodeCursor<T = Record<string, unknown>>(cursor: string): T | null {
    try {
        return JSON.parse(Buffer.from(cursor, 'base64url').toString('utf-8'));
    } catch {
        return null;
    }
}

/**
 * Get conversation ID from two user IDs (always sorted)
 */
export function getConversationId(userA: string, userB: string): string {
    const sorted = [userA, userB].sort();
    return `${sorted[0]}_${sorted[1]}`;
}

/**
 * Calculate popularity score for a poll
 * Based on: recency + vote density + comment density
 */
export function calculatePopularityScore(
    createdAt: Date,
    voteCount: number,
    commentCount: number
): number {
    const ageInHours = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
    const recencyScore = Math.max(0, 100 - ageInHours * 2); // Decay over ~50 hours
    const engagementScore = voteCount * 2 + commentCount * 5;

    return recencyScore + engagementScore;
}

/**
 * Normalize username (lowercase, trim)
 */
export function normalizeUsername(username: string): string {
    return username.toLowerCase().trim().replace(/\s+/g, '_');
}

/**
 * Sleep helper for testing/delays
 */
export function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Chunk array into smaller arrays
 */
export function chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size));
    }
    return chunks;
}
