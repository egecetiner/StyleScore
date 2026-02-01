import { useQuery } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    getStylistLeaderboard,
    getTopStylistsPreview,
    type LeaderboardPeriod,
    type StylistLeaderboardResponse,
    type LeaderboardEntry,
} from '../client';

/**
 * Hook to fetch top 3 stylists for the favorites preview page
 * Uses monthly leaderboard data
 */
export const useBestStylistsPreview = () => {
    return useQuery<LeaderboardEntry[], Error>({
        queryKey: queryKeys.leaderboards.bestStylistsPreview(),
        queryFn: getTopStylistsPreview,
        staleTime: 5 * 60 * 1000, // 5 minutes cache
    });
};

/**
 * Hook to fetch stylist leaderboard for a specific period
 * Includes user's own rank and remaining time
 */
export const useStylistLeaderboard = (period: LeaderboardPeriod) => {
    return useQuery<StylistLeaderboardResponse, Error>({
        queryKey: queryKeys.leaderboards.stylist(period),
        queryFn: () => getStylistLeaderboard(period),
        staleTime: 60 * 1000, // 1 minute cache (updates frequently)
        refetchInterval: 60 * 1000, // Refetch every minute for countdown
    });
};
