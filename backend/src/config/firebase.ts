import * as admin from 'firebase-admin';
import { config } from './index.js';

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: config.FIREBASE_PROJECT_ID,
            privateKey: config.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
            clientEmail: config.FIREBASE_CLIENT_EMAIL,
        }),
    });
}

export const firebaseAuth = admin.auth();
export const firebaseAdmin = admin;

export interface DecodedFirebaseToken {
    uid: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
    iat: number;
    exp: number;
    aud: string;
    iss: string;
    sub: string;
}

/**
 * Verify Firebase ID token
 * @param idToken - Firebase ID token from client
 * @returns Decoded token or null if invalid
 */
export async function verifyFirebaseToken(
    idToken: string
): Promise<DecodedFirebaseToken | null> {
    try {
        const decodedToken = await firebaseAuth.verifyIdToken(idToken);
        return decodedToken as DecodedFirebaseToken;
    } catch (error) {
        console.error('Firebase token verification failed:', error);
        return null;
    }
}
