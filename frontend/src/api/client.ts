import { getAuth, getIdToken } from "@react-native-firebase/auth";

// TODO: Move to environment variable
// Use your local network IP for development (find with `ifconfig | grep inet`)
// Backend routes are under /api/v1
const API_URL = "http://192.168.1.102:3000/api/v1";

interface UserProfile {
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
}

interface UpdateUserParams {
    username?: string;
    bio?: string;
    avatarUrl?: string;
    gender?: string;
    lastStepDone?: boolean;
    welcomeDone?: boolean;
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
            throw new Error(`Failed to fetch user profile: ${response.status}`);
        }

        const json = await response.json();
        return json.data;
    } catch (error) {
        console.error('Error fetching user profile:', error);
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
        throw new Error('Failed to update user profile');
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
        throw new Error(`Failed to sync user with backend: ${response.status} - ${errorText}`);
    }

    const json = await response.json();
    return json.data;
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
        throw new Error(`Failed to delete user: ${response.status} - ${errorText}`);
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
            return false;
        }

        const json = await response.json();
        return json.data.available;
    } catch (error) {
        console.error('Error checking username availability:', error);
        return false;
    }
};

// ============ UPLOAD API ============

export interface UploadAvatarResult {
    url: string;
    publicId: string;
}

/**
 * Upload avatar image to server
 * @param base64Image - Base64 encoded image string (including data:image/... prefix)
 */
export const uploadAvatar = async (base64Image: string): Promise<UploadAvatarResult> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/upload/avatar`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ image: base64Image }),
    });

    if (!response.ok) {
        const error = await response.json();
        console.error('Upload avatar error response:', error);
        throw new Error(error.error || error.details || 'Failed to upload avatar');
    }

    const json = await response.json();
    return json.data;
};

/**
 * Upload poll media to server
 * @param base64Image - Base64 encoded image string
 */
export const uploadMedia = async (base64Image: string): Promise<UploadAvatarResult> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/upload/media`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ image: base64Image }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload media');
    }

    const json = await response.json();
    return json.data;
};

// ============ POLL API ============

export interface CreatePollMedia {
    url: string;
    type: 'IMAGE' | 'VIDEO';
    order?: number;
    userId?: string;
}

export interface CreatePollParams {
    type: 'HOT_OR_NOT' | 'BEST_PIECE' | 'RATE_IT' | 'COMPETITION';
    title?: string;
    commentsAllowed?: boolean;
    goProfileAllowed?: boolean;
    media: CreatePollMedia[];
    expiresAt?: string;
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
    participants: string[];  // Only relevant for COMPETITION
    createdAt: string;
    updatedAt: string;
    expiresAt: string | null;
    media: {
        id: string;
        url: string;
        type: string;
        order: number;
        userId: string | null;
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
        throw new Error(error.error || 'Failed to create poll');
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
        throw new Error(error.error || 'Failed to fetch user polls');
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
        throw new Error(error.error || 'Failed to fetch poll');
    }

    const json = await response.json();
    return json.data;
};

/**
 * Delete a poll
 */
export const deletePoll = async (pollId: string): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls/${pollId}`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete poll');
    }
};

// ============ FEED API ============

export interface FeedItem extends PollResponse {
    hasVoted?: boolean;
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
 */
export const getDiscoverFeed = async (cursor?: string, limit = 20, type?: string): Promise<FeedResult> => {
    const headers = await getHeaders();
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit.toString());
    if (type) params.append('type', type);

    const response = await fetch(`${API_URL}/feed/discover?${params.toString()}`, {
        method: 'GET',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch discover feed');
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
    choice: string;
    score?: number; // For RATE_IT polls
}

/**
 * Cast a vote on a poll
 */
export const castVote = async (data: VoteParams): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/polls/${data.pollId}/vote`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ choice: data.choice, score: data.score }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to cast vote');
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
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to follow user');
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
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to unfollow user');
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
        throw new Error(error.error || 'Failed to fetch followers');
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
        throw new Error(error.error || 'Failed to fetch following');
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
    const response = await fetch(`${API_URL}/feed/block/${userId}`, {
        method: 'POST',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to block user');
    }
};

/**
 * Unblock a user
 */
export const unblockUser = async (userId: string): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/feed/block/${userId}`, {
        method: 'DELETE',
        headers,
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to unblock user');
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
        throw new Error(error.error || 'Failed to fetch blocked users');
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
        throw new Error(error.error || 'Failed to check block status');
    }

    const json = await response.json();
    return json.data.isBlocked;
};
