import { getAuth, getIdToken } from "@react-native-firebase/auth";
import i18next from 'i18next';

// TODO: Move to environment variable
// Use your local network IP for development (find with `ifconfig | grep inet`)
// Backend routes are under /api/v1
import Constants from "expo-constants";

// Dynamically determine the backend URL based on the Expo host URI
// This allows the app to work on both simulators (localhost) and physical devices (LAN IP)
const getApiUrl = () => {
    // Priority 1: Manual override via environment variable (e.g. from .env.production or EAS variables)
    if (process.env.EXPO_PUBLIC_API_URL) {
        console.log('🔗 Using configured API URL:', process.env.EXPO_PUBLIC_API_URL);
        return process.env.EXPO_PUBLIC_API_URL;
    }

    // Priority 2: Development Mode (Auto-detection)
    if (__DEV__) {
        const debuggerHost = Constants.expoConfig?.hostUri;
        console.log('🔍 Debugger Host:', debuggerHost);

        if (debuggerHost) {
            // Extract IP address from the host URI
            const ip = debuggerHost.split(":")[0];
            const url = `http://${ip}:3000/api/v1`;
            console.log('🔗 Using auto-detected API URL (development):', url);
            return url;
        } else {
            // Fallback for simulators or if hostUri is missing
            console.log('⚠️ Debugger host not found, checking for explicit local override...');

            // Allow manual override for physical devices if auto-detection fails
            if (process.env.EXPO_PUBLIC_LOCAL_API_URL) {
                console.log('🔗 Using configured LOCAL API URL:', process.env.EXPO_PUBLIC_LOCAL_API_URL);
                return process.env.EXPO_PUBLIC_LOCAL_API_URL;
            }

            console.log('⚠️ Falling back to localhost');
            return "http://localhost:3000/api/v1";
        }
    }

    // Priority 3: Production Fallback (Safety Net)
    // If not in Dev and no env var is set, assume production.
    const prodUrl = "https://api.stylescore.app/api/v1";
    console.log('🔗 Using production API URL (fallback):', prodUrl);
    return prodUrl;
};

export const API_URL = getApiUrl();

/**
 * Check backend connectivity
 * Uses the health endpoint which is at the root (not under /api/v1)
 */
export const checkBackendHealth = async (): Promise<boolean> => {
    try {
        // Construct root URL by removing /api/v1
        const rootUrl = API_URL.replace('/api/v1', '');
        const response = await fetch(`${rootUrl}/health`);
        return response.ok;
    } catch (error) {
        console.error('Backend health check failed:', error);
        return false;
    }
};

export interface UserProfile {
    id: string;
    username: string;
    bio: string | null;
    avatarUrl: string | null;
    gender: string;
    isVerified: boolean;
    followersCount: number;
    followingCount: number;
    pollsCount: number;
    createdAt: string;
    lastStepDone: boolean;
    welcomeDone: boolean;
    badges: any[];
    votesCount: number;
    isFollowing?: boolean;
    usernameChangedAt: string | null;
    language?: string;
}

interface UpdateUserParams {
    username?: string;
    bio?: string;
    avatarUrl?: string | null;
    gender?: string;
    lastStepDone?: boolean;
    welcomeDone?: boolean;
    language?: string;
}

const getHeaders = async () => {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    const token = currentUser ? await getIdToken(currentUser) : null;
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    };
};

export const getUserProfile = async (): Promise<UserProfile | null> => {
    try {
        const headers = await getHeaders();
        const response = await fetch(`${API_URL}/users/me`, {
            method: 'GET',
            headers,
        });

        if (!response.ok) {
            if (response.status === 404) return null;
            const errorText = await response.text();
            console.error('getUserProfile error response:', response.status, errorText);
            throw new Error(i18next.t('apiErrors.fetchUserProfile'));
        }

        const json = await response.json();
        return json.data;
    } catch (error) {
        console.error('Error fetching user profile:', error);
        return null;
    }
};

export const getUserProfileById = async (userId: string): Promise<UserProfile | null> => {
    try {
        const headers = await getHeaders();
        const response = await fetch(`${API_URL}/users/${userId}`, {
            method: 'GET',
            headers,
        });

        if (!response.ok) {
            if (response.status === 404) return null;
            const errorText = await response.text();
            console.error('getUserProfileById error response:', response.status, errorText);
            throw new Error(i18next.t('apiErrors.fetchUserProfile'));
        }

        const json = await response.json();
        return json.data;
    } catch (error) {
        console.error('Error fetching user profile by ID:', error);
        return null;
    }
};

export const updateUserProfile = async (data: UpdateUserParams): Promise<UserProfile> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/users/me`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        throw new Error(i18next.t('apiErrors.updateUserProfile'));
    }

    const json = await response.json();
    return json.data;
};

export const syncUserWithBackend = async (data: {
    email: string;
    username: string;
    gender?: string;
    avatarUrl?: string;
    firebaseCreatedAt?: string;  // ISO date string
    language?: string;
}) => {
    const headers = await getHeaders();
    console.log('Syncing user with backend:', data);
    const response = await fetch(`${API_URL}/users/sync`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error('syncUserWithBackend error response:', response.status, errorText);
        throw new Error(i18next.t('apiErrors.syncUser'));
    }

    const json = await response.json();
    return json.data;
};

// Exchange GitHub authorization code for access token
export const exchangeGitHubCode = async (code: string, redirectUri: string): Promise<{
    accessToken: string;
}> => {
    console.log('Exchanging GitHub code for access token...');
    const response = await fetch(`${API_URL}/auth/github/token`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code, redirectUri }),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('exchangeGitHubCode error:', response.status, errorData);
        throw new Error(errorData.message || errorData.error || i18next.t('auth.errors.githubFailed'));
    }

    const json = await response.json();
    return json;
};

// Exchange Facebook authorization code for access token
export const exchangeFacebookCode = async (code: string, redirectUri: string): Promise<{
    accessToken: string;
}> => {
    console.log('Exchanging Facebook code for access token...');
    const response = await fetch(`${API_URL}/auth/facebook/token`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code, redirectUri }),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('exchangeFacebookCode error:', response.status, errorData);
        throw new Error(errorData.message || errorData.error || i18next.t('auth.errors.facebookFailed'));
    }

    const json = await response.json();
    return json;
};

export const deleteUser = async (token?: string): Promise<void> => {
    // Use provided token or get fresh one
    // Don't include Content-Type for DELETE without body
    const authInstance = getAuth();
    const currentUser = authInstance.currentUser;
    const authToken = token || (currentUser ? await getIdToken(currentUser) : null);

    const headers: HeadersInit = {
        Authorization: `Bearer ${authToken}`,
    };

    console.log('Deleting user from backend...');
    const response = await fetch(`${API_URL}/users/me`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error('deleteUser error response:', response.status, errorText);
        throw new Error(i18next.t('apiErrors.deleteUser'));
    }
};

export const checkUsernameAvailability = async (username: string): Promise<boolean> => {
    try {
        const headers = await getHeaders();
        const response = await fetch(`${API_URL}/users/check-username/${encodeURIComponent(username)}`, {
            method: 'GET',
            headers,
        });

        if (!response.ok) {
            // dynamic url connection might fail with 404 or 500, but we shouldn't treat that as "taken"
            // treating non-200 as unavailable is unsafe if it's a network/server error
            // However, the backend returns { success: true, data: { available: boolean } } for 200 OK.
            // If the user already exists, it might not be a 404 route, but let's stick to the happy path.

            const errorText = await response.text();
            console.error('checkUsernameAvailability error response:', response.status, errorText);
            throw new Error(i18next.t('apiErrors.checkUsername'));
        }

        const json = await response.json();
        return json.data.available;
    } catch (error) {
        console.error('Error checking username availability:', error);
        throw error; // Re-throw to let the UI know it failed
    }
};

// ============ UPLOAD API ============

export interface UploadAvatarResult {
    url: string;
    publicId: string;
    resourceType?: 'image' | 'video';
    optimizedUrl?: string;
    thumbnailUrl?: string;
}

/** Response when video is being processed asynchronously */
export interface UploadMediaProcessingResult {
    mediaId: string;
    status: 'processing';
    tempUrl: string;
    resourceType: 'video';
}

export type UploadMediaResult = UploadAvatarResult | UploadMediaProcessingResult;

/** Status response from polling endpoint */
export interface MediaStatusResult {
    status: 'processing' | 'ready' | 'failed';
    url?: string;
    thumbnailUrl?: string;
    publicId?: string;
    resourceType?: 'video';
}

/**
 * Upload avatar image to server via multipart/form-data
 * @param fileUri - Local file URI (e.g. file:///path/to/image.jpg)
 * @param mimeType - MIME type of the file (e.g. 'image/jpeg')
 */
export const uploadAvatar = async (fileUri: string, mimeType: string = 'image/jpeg'): Promise<UploadAvatarResult> => {
    const headers = await getHeaders();
    // Remove Content-Type — fetch will set multipart boundary automatically
    delete (headers as any)['Content-Type'];

    const formData = new FormData();
    formData.append('file', {
        uri: fileUri,
        type: mimeType,
        name: `avatar.${mimeType.split('/')[1] || 'jpg'}`,
    } as any);

    const response = await fetch(`${API_URL}/upload/avatar`, {
        method: 'POST',
        headers,
        body: formData,
    });

    if (!response.ok) {
        const error = await response.json();
        console.error('Upload avatar error response:', error);
        throw new Error(error.error || error.details || i18next.t('apiErrors.uploadAvatar'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Custom error class for upload errors with error code
 */
export class UploadError extends Error {
    errorCode?: string;

    constructor(message: string, errorCode?: string) {
        super(message);
        this.errorCode = errorCode;
        this.name = 'UploadError';
    }
}

/**
 * Upload poll media to server with progress tracking via multipart/form-data
 * @param fileUri - Local file URI
 * @param mimeType - MIME type of the file
 * @param onProgress - Callback for upload progress (0-100)
 */
export const uploadMedia = (
    fileUri: string,
    mimeType: string,
    onProgress?: (progress: number) => void
): Promise<UploadMediaResult> => {
    return new Promise(async (resolve, reject) => {
        try {
            const headers = await getHeaders();
            const xhr = new XMLHttpRequest();

            xhr.open('POST', `${API_URL}/upload/media`);

            // Set timeout to 3 minutes (180000ms)
            xhr.timeout = 180000;

            // Set Authorization header only — don't set Content-Type for multipart
            xhr.setRequestHeader('Authorization', (headers as any)['Authorization']);

            // Upload progress listener
            if (xhr.upload && onProgress) {
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        const percentComplete = Math.round((event.loaded / event.total) * 100);
                        onProgress(percentComplete);
                    }
                };
            }

            // Timeout handler
            xhr.ontimeout = () => {
                reject(new UploadError(i18next.t('apiErrors.requestTimeout'), 'TIMEOUT_ERROR'));
            };

            // Response handler
            xhr.onload = () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const json = JSON.parse(xhr.responseText);
                        resolve(json.data);
                    } catch (e) {
                        reject(new Error('Failed to parse response'));
                    }
                } else if (xhr.status === 413) {
                    reject(new UploadError(i18next.t('apiErrors.videoTooLarge'), 'VIDEO_TOO_LARGE'));
                } else if (xhr.status === 499) {
                    reject(new UploadError(i18next.t('apiErrors.requestTimeout'), 'TIMEOUT_ERROR'));
                } else {
                    try {
                        const errorResponse = JSON.parse(xhr.responseText);
                        let errorMessage = 'Failed to upload media';
                        let errorCode = errorResponse.errorCode || errorResponse.code;

                        if (errorResponse.error) {
                            if (typeof errorResponse.error === 'string') {
                                errorMessage = errorResponse.error;
                            } else if (typeof errorResponse.error === 'object' && errorResponse.error.message) {
                                errorMessage = errorResponse.error.message;
                            }
                        }

                        reject(new UploadError(errorMessage, errorCode));
                    } catch (e) {
                        reject(new Error(`Upload failed with status ${xhr.status}`));
                    }
                }
            };

            // Error handler
            xhr.onerror = () => {
                reject(new Error(i18next.t('apiErrors.networkError')));
            };

            // Build FormData with file URI
            const formData = new FormData();
            formData.append('file', {
                uri: fileUri,
                type: mimeType,
                name: `media.${mimeType.split('/')[1] || 'bin'}`,
            } as any);

            xhr.send(formData);

        } catch (error) {
            reject(error);
        }
    });
};

/**
 * Recovery: check video processing status via HTTP.
 * Used as fallback when socket event was missed (app backgrounded, socket disconnected).
 * NOT intended for polling — Socket.IO is the primary mechanism.
 */
export const checkMediaStatus = async (mediaId: string): Promise<MediaStatusResult> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/upload/media/${mediaId}/status`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        throw new Error('Failed to check media status');
    }

    const json = await response.json();
    return json.data;
};


export interface CreatePollMedia {
    url: string;
    type: 'IMAGE' | 'VIDEO';
    order?: number;
    userId?: string;
    goProfileAllowed?: boolean;
    thumbnail?: string;
}

export interface CreatePollParams {
    type: 'HOT_OR_NOT' | 'BEST_PIECE' | 'RATE_IT' | 'COMPETITION';
    title?: string;
    commentsAllowed?: boolean;
    goProfileAllowed?: boolean;
    media: CreatePollMedia[];
}

export interface PollResponse {
    id: string;
    creatorId: string;
    type: string;
    title: string | null;
    status: string;
    commentsAllowed: boolean;
    goProfileAllowed: boolean;
    voteCount: number;
    commentCount: number;
    createdAt: string;
    updatedAt: string;
    media: {
        id: string;
        url: string;
        type: string;
        order: number;
        userId: string | null;
        goProfileAllowed: boolean;
        hasLeft?: boolean;
        thumbnailUrl?: string;
    }[];
    creator: {
        id: string;
        username: string;
        avatarUrl: string | null;
    };
}

/**
 * Create a new poll
 */
export const createPoll = async (data: CreatePollParams): Promise<PollResponse> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        const error = await response.json();
        console.error('Create poll error response:', error);
        throw new Error(error.error || i18next.t('apiErrors.createPoll'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Get polls by user ID
 */
export const getUserPolls = async (userId: string, cursor?: string, limit = 20): Promise<{
    data: PollResponse[];
    nextCursor: string | null;
    hasMore: boolean;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/polls/user/${userId}?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchPolls'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

/**
 * Get poll by ID
 */
export const getPollById = async (pollId: string): Promise<PollResponse & { hasVoted: boolean; votedChoice: any }> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls/${pollId}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchPoll'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Delete a poll
 */
export const deletePoll = async (pollId: string): Promise<void> => {
    const headers = await getHeaders();
    // Fastify throws error if Content-Type is application/json but body is empty
    delete (headers as any)['Content-Type'];

    const response = await fetch(`${API_URL}/polls/${pollId}`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.deletePoll'));
    }
};

/**
 * Update poll settings (commentsAllowed, goProfileAllowed)
 */
export const updatePoll = async (
    pollId: string,
    data: { commentsAllowed?: boolean; goProfileAllowed?: boolean }
): Promise<PollResponse> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls/${pollId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.updatePoll'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Get polls that a user has voted on
 */
export const getVotedPolls = async (userId: string, cursor?: string, limit = 20): Promise<{
    data: PollResponse[];
    nextCursor: string | null;
    hasMore: boolean;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/polls/user/${userId}/voted?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchVotedPolls'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

// ============ FEED API ============

export interface FeedItem extends PollResponse {
    hasVoted?: boolean;
    votedChoice?: any; // User's vote choice, preserved for state restoration
    votes?: any; // Vote statistics in frontend-compatible format from backend
}

export interface FeedResult {
    data: FeedItem[];
    nextCursor: string | null;
    hasMore: boolean;
}

/**
 * Get discover feed (newest polls first)
 * Excludes: user's own polls, blocked users' polls, already voted polls
 * Filters by poll types and creator genders
 */
export const getDiscoverFeed = async (
    cursor?: string,
    limit = 20,
    pollTypes?: string[],
    creatorGenders?: string[]
): Promise<FeedResult> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());
    if (pollTypes && pollTypes.length > 0) {
        // Convert frontend poll types to backend format
        const backendTypes = pollTypes.map(type => {
            switch (type) {
                case 'hot-or-not': return 'HOT_OR_NOT';
                case 'best-piece': return 'BEST_PIECE';
                case 'rate-it': return 'RATE_IT';
                case 'competition': return 'COMPETITION';
                default: return type.toUpperCase().replace(/-/g, '_');
            }
        });
        params.append('pollTypes', backendTypes.join(','));
    }
    if (creatorGenders && creatorGenders.length > 0) {
        // Convert frontend gender types to backend format
        const backendGenders = creatorGenders.map(gender => {
            switch (gender) {
                case 'men': return 'MEN';
                case 'women': return 'WOMEN';
                case 'nonbinary': return 'NONBINARY';
                case 'others': return 'OTHER';
                default: return gender.toUpperCase();
            }
        });
        params.append('creatorGenders', backendGenders.join(','));
    }

    const response = await fetch(`${API_URL}/feed/discover?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchFeed'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

// ============ VOTE API ============

export interface VoteParams {
    pollId: string;
    choice: any;  // HotOrNotChoice | BestPieceChoice | RateItChoice | CompetitionChoice
    score?: number; // For RATE_IT polls
    source?: string; // "home_feed" to track stylist points eligibility
}

/**
 * Cast a vote on a poll
 */
export const castVote = async (data: VoteParams): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls/${data.pollId}/vote`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ choice: data.choice, score: data.score, source: data.source }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || error.error || i18next.t('apiErrors.castVote'));
    }
};

// ============ COMMENT API ============

export interface CommentResponse {
    id: string;
    pollId: string;
    content: string;
    likeCount: number;
    createdAt: string;
    commentor: {
        id: string;
        username: string;
        avatarUrl: string | null;
        gender: string;
    };
    isLiked?: boolean;
}

/**
 * Get comments for a poll
 */
export const getPollComments = async (pollId: string, cursor?: string, limit = 20): Promise<{
    data: CommentResponse[];
    nextCursor: string | null;
    hasMore: boolean;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/polls/${pollId}/comments?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchComments'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

/**
 * Create a comment
 */
export const createComment = async (pollId: string, content: string): Promise<CommentResponse> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls/${pollId}/comments`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ content }),
    });

    if (!response.ok) {
        const error = await response.json();
        // Handle 404 specifically for poll not found or blocked user scenarios
        if (response.status === 404 || response.status === 403) {
            throw new Error(i18next.t('apiErrors.pollNotFound'));
        }
        throw new Error(error.error || i18next.t('apiErrors.createComment'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Delete a comment
 */
export const deleteComment = async (pollId: string, commentId: string): Promise<void> => {
    const headers = await getHeaders();
    // Fastify throws error if Content-Type is application/json but body is empty
    delete (headers as any)['Content-Type'];

    const response = await fetch(`${API_URL}/polls/${pollId}/comments/${commentId}`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.deleteComment'));
    }
};

/**
 * Like a comment
 */
export const likeComment = async (pollId: string, commentId: string): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls/${pollId}/comments/${commentId}/like`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.likeComment'));
    }
};

/**
 * Unlike a comment
 */
export const unlikeComment = async (pollId: string, commentId: string): Promise<void> => {
    const headers = await getHeaders();
    // Fastify throws error if Content-Type is application/json but body is empty
    delete (headers as any)['Content-Type'];

    const response = await fetch(`${API_URL}/polls/${pollId}/comments/${commentId}/like`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.unlikeComment'));
    }
};

// ============ FOLLOW API ============

/**
 * Follow a user
 */
export const followUser = async (userId: string): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/users/${userId}/follow`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.followUser'));
    }
};

/**
 * Unfollow a user
 */
export const unfollowUser = async (userId: string): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/users/${userId}/follow`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({}),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.unfollowUser'));
    }
};

/**
 * Get followers list
 */
export const getFollowers = async (userId: string, cursor?: string, limit = 20): Promise<{
    data: { id: string; username: string; avatarUrl: string | null; isFollowing: boolean }[];
    nextCursor: string | null;
    hasMore: boolean;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/users/${userId}/followers?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchFollowers'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

/**
 * Get following list
 */
export const getFollowing = async (userId: string, cursor?: string, limit = 20): Promise<{
    data: { id: string; username: string; avatarUrl: string | null; isFollowing: boolean }[];
    nextCursor: string | null;
    hasMore: boolean;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/users/${userId}/following?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchFollowing'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

// ============ BLOCK API ============

export interface BlockedUser {
    id: string;
    username: string;
    avatarUrl: string | null;
}

/**
 * Block a user
 */
export const blockUser = async (userId: string): Promise<void> => {
    const headers = await getHeaders();
    // Fastify throws error if Content-Type is application/json but body is empty
    delete (headers as any)['Content-Type'];

    const response = await fetch(`${API_URL}/feed/block/${userId}`, {
        method: 'POST',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.blockUser'));
    }
};

/**
 * Unblock a user
 */
export const unblockUser = async (userId: string): Promise<void> => {
    const headers = await getHeaders();
    // Fastify throws error if Content-Type is application/json but body is empty
    delete (headers as any)['Content-Type'];

    const response = await fetch(`${API_URL}/feed/block/${userId}`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.unblockUser'));
    }
};

/**
 * Get blocked users list
 */
export const getBlockedUsers = async (): Promise<BlockedUser[]> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/feed/blocked`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchBlockedUsers'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Check if a user is blocked
 */
export const checkBlockStatus = async (userId: string): Promise<boolean> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/feed/block/${userId}/status`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.checkBlockStatus'));
    }

    const json = await response.json();
    return json.data.isBlocked;
};

// ============ CHAT API ============

export interface ConversationUser {
    id: string;
    username: string;
    avatarUrl: string | null;
}

export interface Conversation {
    id: string;
    participantA: string;
    participantB: string;
    lastMessage: string | null;
    lastMessageAt: string;
    createdAt: string;
    otherUser: ConversationUser;
    unreadCount: number;
    isMuted?: boolean;
}

export interface Message {
    id: string;
    senderId: string;
    receiverId: string;
    content: string;
    isRead: boolean;
    createdAt: string;
    sender?: ConversationUser;
}

/**
 * Get all conversations for the current user
 */
export const getConversations = async (cursor?: string, limit = 20): Promise<{
    data: Conversation[];
    nextCursor: string | null;
    hasMore: boolean;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/chat/conversations?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchConversations'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

/**
 * Get messages for a conversation
 */
export const getMessages = async (conversationId: string, cursor?: string, limit = 20): Promise<{
    data: Message[];
    nextCursor: string | null;
    hasMore: boolean;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/chat/conversations/${conversationId}/messages?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchMessages'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        hasMore: json.hasMore,
    };
};

/**
 * Create or get an existing conversation with another user
 */
export const createOrGetConversation = async (userId: string): Promise<{
    id: string;
    otherUser: ConversationUser;
}> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/chat/conversations/${userId}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.createConversation'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Send a message in a conversation
 */
export const sendMessage = async (conversationId: string, content: string): Promise<Message> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/chat/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ content }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.sendMessage'));
    }

    const json = await response.json();
    return json.data;
};

/**
 * Get unread chat count for the current user
 */
export const getUnreadChatCount = async (): Promise<number> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/chat/unread-count`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchUnreadCount'));
    }

    const json = await response.json();
    return json.data.count;
};

/**
 * Delete a conversation (soft delete for user)
 */
export const deleteConversation = async (conversationId: string): Promise<void> => {
    const headers = await getHeaders();
    // Fastify throws error if Content-Type is application/json but body is empty
    delete (headers as any)['Content-Type'];

    const response = await fetch(`${API_URL}/chat/conversations/${conversationId}`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.deleteConversation'));
    }
};

/**
 * Mute/Unmute a conversation
 */
export const muteConversation = async (conversationId: string, muted: boolean): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/chat/conversations/${conversationId}/mute`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ muted }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.muteConversation'));
    }
};

// ============ REPORT API ============

export type ReportTargetType = 'USER' | 'POLL' | 'COMMENT' | 'MESSAGE';

export interface SubmitReportParams {
    targetType: ReportTargetType;
    targetId: string;
    reasons: string[];
}

export interface SubmitReportResponse {
    success: boolean;
    reportId: string;
}

/**
 * Submit a report for a user, poll, comment, or message
 */
export const submitReport = async (data: SubmitReportParams): Promise<SubmitReportResponse> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/reports`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.submitReport'));
    }

    const json = await response.json();
    return json;
};

// ============ LEADERBOARD API ============

export type LeaderboardPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface LeaderboardEntry {
    id: string;
    username: string;
    avatarUrl: string | null;
    score: number;
    rank: number;
}

export interface StylistLeaderboardResponse {
    success: boolean;
    data: LeaderboardEntry[];
    userRank: {
        id: string;
        username: string;
        avatarUrl: string | null;
        rank: number;
        score: number;
    } | null;
    remainingTime: {
        hours: number;
        minutes: number;
        seconds: number;
        totalSeconds: number;
    };
    periodEnd: string;
    period: LeaderboardPeriod;
}

/**
 * Get best stylist leaderboard with user's own rank
 */
export const getStylistLeaderboard = async (
    period: LeaderboardPeriod = 'DAILY'
): Promise<StylistLeaderboardResponse> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/leaderboards/best-stylist?period=${period}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchLeaderboard'));
    }

    const json = await response.json();
    return json;
};

/**
 * Get top 3 stylists preview for favorites page (monthly)
 */
export const getTopStylistsPreview = async (): Promise<LeaderboardEntry[]> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/leaderboards/best-stylist/preview`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchLeaderboard'));
    }

    const json = await response.json();
    return json.data;
};

// ============ BEST STYLES LEADERBOARD API ============

export interface BestStyleEntry {
    id: string;
    creatorId: string;
    ratingAverage: number;
    voteCount: number;
    rank: number;
    title?: string | null;
    commentCount?: number;
    media: {
        id: string;
        url: string;
        type: string;
        order: number;
        thumbnailUrl?: string;
    }[];
    creator: {
        id: string;
        username: string;
        avatarUrl: string | null;
    };
    commentsAllowed?: boolean;
    goProfileAllowed?: boolean;
}

export interface BestStylesLeaderboardResponse {
    success: boolean;
    data: BestStyleEntry[];
    remainingTime: {
        hours: number;
        minutes: number;
        seconds: number;
        totalSeconds: number;
    };
    periodEnd: string;
    period: LeaderboardPeriod;
}

/**
 * Get best styles leaderboard for a specific period
 */
export const getBestStylesLeaderboard = async (
    period: LeaderboardPeriod = 'DAILY'
): Promise<BestStylesLeaderboardResponse> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/leaderboards/best-styles?period=${period}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchLeaderboard'));
    }

    const json = await response.json();
    return json;
};

/**
 * Get top 3 RateIt polls preview for favorites page (last 2 months)
 */
export const getTopStylesPreview = async (): Promise<BestStyleEntry[]> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/leaderboards/best-styles/preview`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchLeaderboard'));
    }

    const json = await response.json();
    return json.data;
};

// ============ COMPETITION CHAMPIONSHIP LEADERBOARD API ============

export interface ChampionshipLeaderboardResponse {
    success: boolean;
    data: LeaderboardEntry[];
    userRank: {
        id: string;
        username: string;
        avatarUrl: string | null;
        rank: number;
        score: number;
    } | null;
    remainingTime: {
        hours: number;
        minutes: number;
        seconds: number;
        totalSeconds: number;
    };
    periodEnd: string;
    period: LeaderboardPeriod;
}

/**
 * Get competition championship leaderboard with user's own rank
 */
export const getCompetitionChampionshipLeaderboard = async (
    period: LeaderboardPeriod = 'DAILY'
): Promise<ChampionshipLeaderboardResponse> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/leaderboards/competition?period=${period}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchLeaderboard'));
    }

    const json = await response.json();
    return json;
};

/**
 * Get top 3 champions preview for favorites page (monthly)
 */
export const getTopChampionsPreview = async (): Promise<LeaderboardEntry[]> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/leaderboards/competition/preview`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchLeaderboard'));
    }

    const json = await response.json();
    return json.data;
};

// ============ NOTIFICATION API ============

export interface NotificationItem {
    id: string;
    userId: string;
    type: string;
    title: string;
    body: string;
    content?: any;
    data: Record<string, unknown> | null;
    isRead: boolean;
    createdAt: string;
}

/**
 * Get user's notifications (paginated)
 */
export const getNotifications = async (cursor?: string, limit = 20): Promise<{
    data: NotificationItem[];
    nextCursor: string | null;
    unreadCount: number;
}> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_URL}/notifications?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchNotifications'));
    }

    const json = await response.json();
    return {
        data: json.data,
        nextCursor: json.nextCursor,
        unreadCount: json.unreadCount,
    };
};

/**
 * Get unread notification count
 */
export const getUnreadNotificationCount = async (): Promise<number> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/notifications/unread-count`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchNotifications'));
    }

    const json = await response.json();
    return json.data.count;
};

/**
 * Mark a single notification as read
 */
export const markNotificationRead = async (notificationId: string): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({}),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchNotifications'));
    }
};

/**
 * Mark all notifications as read
 */
export const markAllNotificationsRead = async (): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/notifications/read-all`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || i18next.t('apiErrors.fetchNotifications'));
    }
};
