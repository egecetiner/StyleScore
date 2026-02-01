import { useQuery } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    getStylistLeaderboard,
    getTopStylistsPreview,
    getBestStylesLeaderboard,
    getTopStylesPreview,
    type LeaderboardPeriod,
    type StylistLeaderboardResponse,
    type LeaderboardEntry,
    type BestStyleEntry,
    type BestStylesLeaderboardResponse,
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

/**
 * Hook to fetch top 3 RateIt polls for the favorites preview page
 * Uses last 2 months data with highest average ratings
 */
export const useBestStylesPreview = () => {
    return useQuery<BestStyleEntry[], Error>({
        queryKey: queryKeys.leaderboards.bestStylesPreview(),
        queryFn: getTopStylesPreview,
        staleTime: 5 * 60 * 1000, // 5 minutes cache
    });
};

/**
 * Hook to fetch Best Styles leaderboard for a specific period
 * Returns top 10 RateIt polls with highest ratings and remaining time
 */
export const useBestStylesLeaderboard = (period: LeaderboardPeriod) => {
    return useQuery<BestStylesLeaderboardResponse, Error>({
        queryKey: queryKeys.leaderboards.bestStyles(period),
        queryFn: () => getBestStylesLeaderboard(period),
        staleTime: 60 * 1000, // 1 minute cache
        refetchInterval: 60 * 1000, // Refetch every minute for countdown
    });
};
