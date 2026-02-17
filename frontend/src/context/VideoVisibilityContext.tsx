import React, { createContext, useContext, useRef, useCallback, useMemo, useEffect } from 'react';
import { AppState } from 'react-native';
import type { VideoPlayer } from 'expo-video';

/**
 * TikTok-Level Video Player Control
 * 
 * Architecture:
 * - Parent stores all player refs
 * - Scroll handler directly calls play()/pause() on refs
 * - ZERO setState = ZERO re-renders = 60 FPS
 * - MAX_PLAYERS limit to reduce RAM usage
 */

// Maximum number of video players to keep in memory
const MAX_PLAYERS = 2

interface VideoPlayerRefsType {
    // Store player reference
    registerPlayer: (id: string | number, player: VideoPlayer) => void;
    // Remove player reference
    unregisterPlayer: (id: string | number) => void;
    // Direct play/pause control - NO setState
    playVideo: (id: string | number) => void;
    pauseVideo: (id: string | number) => void;
    pauseAll: () => void;
    // Get current playing video ID
    getCurrentPlayingId: () => string | number | null;
    // Set current playing ID and control playback
    setCurrentPlaying: (id: string | number | null) => void;
    // Register carousel index for a poll (for correct media selection on vertical scroll)
    setCarouselIndex: (pollFirstMediaId: string | number, currentIndex: number, mediaIds: (string | number)[]) => void;
    // Get the active media ID for a poll based on its carousel index
    getActiveMediaForPoll: (pollFirstMediaId: string | number) => string | number | null;
    // Subscribe to re-registration requests (called when player evicted but needs to play)
    subscribeToReRegister: (id: string | number, callback: () => void) => () => void;
}

const VideoPlayerRefsContext = createContext<VideoPlayerRefsType | null>(null);

export const VideoPlayerRefsProvider = ({ children }: { children: React.ReactNode }) => {
    // Store all player references - NO STATE
    const playersRef = useRef<Map<string | number, VideoPlayer>>(new Map());
    // Track player registration order for LRU eviction
    const playerOrderRef = useRef<(string | number)[]>([]);
    // Track current playing video - NO STATE
    const currentPlayingIdRef = useRef<string | number | null>(null);
    // Track carousel state for each poll: pollFirstMediaId -> { currentIndex, mediaIds }
    const carouselStateRef = useRef<Map<string | number, { currentIndex: number; mediaIds: (string | number)[] }>>(new Map());
    // Track if playback is paused globally (e.g., tab lost focus)
    const isPausedRef = useRef<boolean>(false);
    // Track videos that should play when they register (player was evicted but became current again)
    const pendingPlayRef = useRef<string | number | null>(null);
    // Subscribers for re-registration notifications
    const reRegisterSubscribersRef = useRef<Map<string | number, () => void>>(new Map());

    // AppState for global pause/resume
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState === 'active') {
                // Resume playback if we have a current video
                const currentId = currentPlayingIdRef.current;
                if (currentId) {
                    const player = playersRef.current.get(currentId);
                    if (player) {
                        try {
                            player.play();
                            isPausedRef.current = false;
                        } catch (e) {
                            // Player might be error state
                        }
                    }
                }
            } else if (nextAppState === 'background' || nextAppState === 'inactive') {
                // Pause all videos but remember current playing ID
                playersRef.current.forEach((player) => {
                    try {
                        player.pause();
                    } catch (e) {
                        // Player might be released
                    }
                });
                isPausedRef.current = true;
            }
        });

        return () => {
            subscription.remove();
        };
    }, []);

    const registerPlayer = useCallback((id: string | number, player: VideoPlayer) => {


        // If already registered, just update the player reference
        if (playersRef.current.has(id)) {

            playersRef.current.set(id, player);
            return;
        }

        // FIFO eviction - remove oldest player when at limit
        while (playersRef.current.size >= MAX_PLAYERS && playerOrderRef.current.length > 0) {
            const evictedId = playerOrderRef.current[0]; // Always first (oldest)

            // Just pause and remove from registry
            const oldPlayer = playersRef.current.get(evictedId);
            if (oldPlayer) {
                try {
                    oldPlayer.pause();
                } catch (e) {
                    // Player might already be released
                }
            }
            playersRef.current.delete(evictedId);
            playerOrderRef.current.shift(); // Remove first element
        }

        // Register new player
        playersRef.current.set(id, player);
        playerOrderRef.current.push(id);

        // Check if this player is pending to play (was evicted but became current again)
        if (pendingPlayRef.current === id && !isPausedRef.current) {
            pendingPlayRef.current = null;
            try {
                player.play();
            } catch (e) {
                // Player error - VideoItem's retry mechanism will handle this
            }
            return;
        }

        // If this is the current playing video AND we're not globally paused, start it
        if (currentPlayingIdRef.current === id && !isPausedRef.current) {
            try {
                player.play();
            } catch (e) {
                // Player error - VideoItem's retry mechanism will handle this
            }
        }
    }, []);

    const unregisterPlayer = useCallback((id: string | number) => {
        playersRef.current.delete(id);
        playerOrderRef.current = playerOrderRef.current.filter(i => i !== id);
    }, []);

    // Direct play - NO setState, NO re-render
    const playVideo = useCallback((id: string | number) => {
        const player = playersRef.current.get(id);
        if (player) {
            try {
                player.play();
            } catch (e) {
                // Player error
            }
        }
    }, []);

    // Direct pause - NO setState, NO re-render
    const pauseVideo = useCallback((id: string | number) => {
        const player = playersRef.current.get(id);
        if (player) {
            try {
                player.pause();
            } catch (e) {
                // Player might be released
            }
        }
    }, []);

    // Pause all videos
    const pauseAll = useCallback(() => {
        isPausedRef.current = true; // Set global pause flag
        playersRef.current.forEach((player) => {
            try {
                player.pause();
            } catch (e) {
                // Player might be released
            }
        });
        // Don't reset currentPlayingIdRef - allows resuming on tab return
    }, []);

    const getCurrentPlayingId = useCallback(() => {
        return currentPlayingIdRef.current;
    }, []);

    // Main control function - called from scroll handler
    const setCurrentPlaying = useCallback((newId: string | number | null) => {
        const previousId = currentPlayingIdRef.current;

        // Clear the global pause flag when explicitly setting a video to play
        isPausedRef.current = false;

        // Skip if same video
        if (previousId === newId) {
            return;
        }

        // Pause previous video
        if (previousId !== null) {
            const previousPlayer = playersRef.current.get(previousId);
            if (previousPlayer) {

                try {
                    previousPlayer.pause();
                } catch (e) {

                }
            } else {

            }
        }

        // Play new video
        if (newId !== null) {
            const newPlayer = playersRef.current.get(newId);
            if (newPlayer) {
                try {
                    newPlayer.play();
                } catch (e) {
                    // Player error
                }
                pendingPlayRef.current = null; // Clear any pending
            } else {
                // Player not in registry (was evicted) - mark as pending and notify subscriber
                pendingPlayRef.current = newId;

                // Notify the component to re-register its player
                const subscriber = reRegisterSubscribersRef.current.get(newId);
                if (subscriber) {
                    subscriber();
                }
            }
        }

        // Update ref (NOT state - no re-render!)
        currentPlayingIdRef.current = newId;
    }, []);

    // Register carousel state for a poll - called when carousel index changes
    const setCarouselIndex = useCallback((pollFirstMediaId: string | number, currentIndex: number, mediaIds: (string | number)[]) => {
        carouselStateRef.current.set(pollFirstMediaId, { currentIndex, mediaIds });
    }, []);

    // Get the active media ID for a poll based on its carousel index
    const getActiveMediaForPoll = useCallback((pollFirstMediaId: string | number): string | number | null => {
        const state = carouselStateRef.current.get(pollFirstMediaId);
        if (!state) return pollFirstMediaId; // Default to first media if no carousel state
        return state.mediaIds[state.currentIndex] ?? pollFirstMediaId;
    }, []);

    // Subscribe to re-registration requests - called when player needs to re-register after eviction
    const subscribeToReRegister = useCallback((id: string | number, callback: () => void) => {
        reRegisterSubscribersRef.current.set(id, callback);
        return () => {
            reRegisterSubscribersRef.current.delete(id);
        };
    }, []);

    const value = useMemo(() => ({
        registerPlayer,
        unregisterPlayer,
        playVideo,
        pauseVideo,
        pauseAll,
        getCurrentPlayingId,
        setCurrentPlaying,
        setCarouselIndex,
        getActiveMediaForPoll,
        subscribeToReRegister,
    }), [registerPlayer, unregisterPlayer, playVideo, pauseVideo, pauseAll, getCurrentPlayingId, setCurrentPlaying, setCarouselIndex, getActiveMediaForPoll, subscribeToReRegister]);

    return (
        <VideoPlayerRefsContext.Provider value={value}>
            {children}
        </VideoPlayerRefsContext.Provider>
    );
};

export const useVideoPlayerRefs = () => {
    const context = useContext(VideoPlayerRefsContext);
    if (!context) {
        throw new Error('useVideoPlayerRefs must be used within VideoPlayerRefsProvider');
    }
    return context;
};

export const useVideoPlayerRefsOptional = () => {
    return useContext(VideoPlayerRefsContext);
};