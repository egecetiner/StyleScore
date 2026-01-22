import { getAuth } from "@react-native-firebase/auth";

// TODO: Move to environment variable
// Use your local network IP for development (find with `ifconfig | grep inet`)
// Backend routes are under /api/v1
const API_URL = "http://192.168.1.102:3000/api/v1";

interface UserProfile {
    id: string;
    username: string;
    displayName: string | null;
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
    displayName?: string;
    bio?: string;
    avatarUrl?: string;
    gender?: string;
    lastStepDone?: boolean;
    welcomeDone?: boolean;
}

const getHeaders = async () => {
    const auth = getAuth();
    const token = await auth.currentUser?.getIdToken();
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
            throw new Error('Failed to fetch user profile');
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

export const syncUserWithBackend = async (data: { email: string; username: string; displayName?: string; gender?: string; avatarUrl?: string }) => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/users/sync`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        throw new Error('Failed to sync user with backend');
    }

    const json = await response.json();
    return json.data;
};

export const deleteUser = async (): Promise<void> => {
    const headers = await getHeaders();
    const response = await fetch(`${API_URL}/users/me`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({}),
    });

    if (!response.ok) {
        throw new Error('Failed to delete user');
    }
};

export const checkDisplayNameAvailability = async (displayName: string): Promise<boolean> => {
    try {
        const headers = await getHeaders();
        const response = await fetch(`${API_URL}/users/check-displayname/${encodeURIComponent(displayName)}`, {
            method: 'GET',
            headers,
        });

        if (!response.ok) {
            return false;
        }

        const json = await response.json();
        return json.data.available;
    } catch (error) {
        console.error('Error checking displayName availability:', error);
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
