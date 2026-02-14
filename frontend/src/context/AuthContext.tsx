import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  FirebaseAuthTypes,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  sendEmailVerification,
  updatePassword,
  reload,
  deleteUser as deleteFirebaseUser,
  GoogleAuthProvider,
  GithubAuthProvider,
  FacebookAuthProvider,
  AppleAuthProvider,
  signInWithCredential,
} from "@react-native-firebase/auth";
import { OneSignal } from 'react-native-onesignal';
import { getApps } from "@react-native-firebase/app";
import { GoogleSignin, isSuccessResponse } from "@react-native-google-signin/google-signin";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import i18next from "@/i18n";

// Configure Google Sign-In
// iOS uses iosClientId, Android uses webClientId
GoogleSignin.configure({
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
  useCallback,
  useMemo,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../api/queries/queryKeys";

import { getUserProfile, updateUserProfile, syncUserWithBackend, deleteUser, checkBackendHealth, exchangeFacebookCode } from "../api/client";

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
  badges: any[];
  votesCount: number;
  usernameChangedAt: string | null;
  language?: string;
}

interface AuthContextType {
  user: FirebaseAuthTypes.User | null;
  userData: UserProfile | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithGitHub: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  updateUserStatus: (data: {
    lastStepDone?: boolean;
    welcomeDone?: boolean;
    gender?: string;
    bio?: string;
    username?: string;
    avatarUrl?: string | null;
  }) => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
  forceDeleteAccount: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  changePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [userData, setUserData] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const queryClient = useQueryClient();
  const lastFetchedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!getApps().length) {
      console.error("Firebase is not initialized. Make sure google-services.json/GoogleService-Info.plist are correctly configured and you are using a Development Build (not Expo Go).");
      setAuthLoading(false);
      return;
    }

    const auth = getAuth();

    // Timeout to prevent infinite loading - if auth takes too long, force logout
    const authTimeout = setTimeout(() => {
      if (authLoading) {
        console.warn("Auth timeout - forcing logout to prevent infinite loading");
        setUser(null);
        setUserData(null);
        setAuthLoading(false);
        lastFetchedUserId.current = null;
        signOut(auth).catch(() => { });
      }
    }, 10000); // 10 second timeout

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      clearTimeout(authTimeout); // Clear timeout once auth state is received
      setUser(firebaseUser);

      if (firebaseUser) {
        // Prevent duplicate fetches for the same user
        if (lastFetchedUserId.current === firebaseUser.uid) {
          return;
        }
        lastFetchedUserId.current = firebaseUser.uid;

        // Associate this device with the user's Firebase UID for push notifications
        OneSignal.login(firebaseUser.uid);

        try {
          // Verify if user still exists in Firebase (in case they were deleted from console)
          await reload(firebaseUser);
        } catch (error: any) {
          // Handle keychain errors and other auth errors - redirect to login
          console.error("User invalid or deleted from Firebase", error);
          await signOut(auth).catch(() => { });
          setUser(null);
          setUserData(null);
          setAuthLoading(false);
          lastFetchedUserId.current = null;
          // Clear query cache
          queryClient.setQueryData(queryKeys.user.profile(), null);
          return;
        }

        // Fetch backend user profile with timeout
        try {
          let profile = await Promise.race([
            getUserProfile(),
            new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Profile fetch timeout')), 8000))
          ]) as any;

          // If profile is missing (404) but firebase user exists, try to sync
          if (!profile && firebaseUser.email) {
            try {
              const username = firebaseUser.email.split('@')[0] + Math.floor(Math.random() * 1000);
              profile = await syncUserWithBackend({
                email: firebaseUser.email,
                username,
                firebaseCreatedAt: firebaseUser.metadata.creationTime,
              });
            } catch (syncError) {
              console.error("Auto-sync failed", syncError);
            }
          }

          setUserData(profile);
          // Populate React Query cache to prevent redundant fetches by useUserProfile
          if (profile) {
            queryClient.setQueryData(queryKeys.user.profile(), profile);
          }
        } catch (profileError) {
          console.error("Failed to fetch profile, continuing without it", profileError);
          setUserData(null);
        }
      } else {
        setUserData(null);
        lastFetchedUserId.current = null;
        queryClient.setQueryData(queryKeys.user.profile(), null);
      }

      if (authLoading) setAuthLoading(false);
    });

    return () => {
      clearTimeout(authTimeout);
      unsubscribe();
    };
  }, []); // Only run once on mount

  const login = useCallback(async (email: string, password: string) => {
    const auth = getAuth();
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signup = useCallback(async (email: string, password: string) => {
    // 1. Check backend connectivity first
    const client = await import("../api/client");
    const isBackendAlive = await client.checkBackendHealth();
    if (!isBackendAlive) {
      throw new Error(i18next.t('auth.errors.backendUnreachable'));
    }

    const auth = getAuth();
    // 2. Create user in Firebase
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    // 3. Sync with backend
    try {
      const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
      const language = i18next.language?.startsWith('tr') ? 'tr' : 'en';
      const profile = await syncUserWithBackend({
        email,
        username,
        firebaseCreatedAt: userCredential.user.metadata.creationTime,
        avatarUrl: userCredential.user.photoURL || undefined,
        language,
      });
      setUserData(profile);
    } catch (e) {
      console.error("Failed to sync new user with backend", e);
      // Sync failed (very unlikely if health check passed), but still clean up
      try {
        await deleteFirebaseUser(userCredential.user);
      } catch (delErr) {
        console.error("Failed to cleanup firebase user", delErr);
      }
      throw e;
    }

    await sendEmailVerification(userCredential.user);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    // 1. Check backend connectivity first
    const client = await import("../api/client");
    const isBackendAlive = await client.checkBackendHealth();
    if (!isBackendAlive) {
      throw new Error(i18next.t('auth.errors.backendUnreachable'));
    }

    // 2. Start Google Sign-In flow
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const signInResult = await GoogleSignin.signIn();

    // 3. Check if sign-in was successful and get idToken
    if (!isSuccessResponse(signInResult)) {
      throw new Error(i18next.t('auth.errors.googleCancelled'));
    }

    const idToken = signInResult.data?.idToken;
    if (!idToken) {
      throw new Error(i18next.t('auth.errors.googleNoToken'));
    }

    // 4. Create Firebase credential and sign in
    const auth = getAuth();
    const googleCredential = GoogleAuthProvider.credential(idToken);
    const userCredential = await signInWithCredential(auth, googleCredential);

    // 5. Sync with backend
    try {
      const email = userCredential.user.email!;
      const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
      const language = i18next.language?.startsWith('tr') ? 'tr' : 'en';
      const profile = await syncUserWithBackend({
        email,
        username,
        firebaseCreatedAt: userCredential.user.metadata.creationTime,
        avatarUrl: userCredential.user.photoURL || undefined,
        language,
      });
      setUserData(profile);
    } catch (e) {
      console.error("Failed to sync Google user with backend", e);
      // Note: Don't delete Firebase user here since it might be an existing account
      throw e;
    }
  }, []);

  const signInWithGitHub = useCallback(async () => {
    // 1. Check backend connectivity first
    const isBackendAlive = await checkBackendHealth();
    if (!isBackendAlive) {
      throw new Error(i18next.t('auth.errors.backendUnreachable'));
    }

    // 2. Configure GitHub OAuth
    const clientId = process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID;
    if (!clientId) {
      throw new Error(i18next.t('auth.errors.configMissing'));
    }

    // 3. Import WebBrowser and build OAuth URL
    const WebBrowser = await import('expo-web-browser');
    const { makeRedirectUri } = await import('expo-auth-session');

    const redirectUri = makeRedirectUri({ scheme: 'stylescore' });
    console.log('GitHub OAuth redirect URI:', redirectUri);

    const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=read:user%20user:email`;

    // 4. Open GitHub OAuth in browser
    const result = await WebBrowser.openAuthSessionAsync(githubAuthUrl, redirectUri);

    if (result.type !== 'success') {
      throw new Error(i18next.t('auth.errors.githubCancelled'));
    }

    // 5. Extract authorization code from URL
    const url = new URL(result.url);
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');

    if (error) {
      throw new Error(url.searchParams.get('error_description') || i18next.t('auth.errors.githubFailed'));
    }

    if (!code) {
      throw new Error(i18next.t('auth.errors.githubNoCode'));
    }

    console.log('GitHub authorization code received');

    // 6. Exchange code for access token via backend
    const { exchangeGitHubCode } = await import('../api/client');
    const { accessToken } = await exchangeGitHubCode(code, redirectUri);

    // 7. Create GitHub credential and sign in with Firebase
    const auth = getAuth();
    const githubCredential = GithubAuthProvider.credential(accessToken);
    const userCredential = await signInWithCredential(auth, githubCredential);
    console.log('Signed in with GitHub provider:', userCredential.user.uid);

    // 8. Sync user with backend
    try {
      const email = userCredential.user.email || `${userCredential.user.uid}@github.user`;
      // Sanitize displayName to only allow letters, numbers, and underscores
      const rawDisplayName = userCredential.user.displayName || 'user';
      const sanitizedName = rawDisplayName.replace(/[^a-zA-Z0-9_]/g, '');
      const displayName = sanitizedName.length > 0 ? sanitizedName : 'user';
      const username = displayName + Math.floor(Math.random() * 1000);
      const language = i18next.language?.startsWith('tr') ? 'tr' : 'en';
      const profile = await syncUserWithBackend({
        email,
        username,
        firebaseCreatedAt: userCredential.user.metadata.creationTime,
        avatarUrl: userCredential.user.photoURL || undefined,
        language,
      });
      setUserData(profile);
    } catch (e) {
      console.error('Failed to sync GitHub user with backend', e);
      throw e;
    }
  }, []);

  const signInWithFacebook = useCallback(async () => {
    // 1. Check backend connectivity first
    const isBackendAlive = await checkBackendHealth();
    if (!isBackendAlive) {
      throw new Error(i18next.t('auth.errors.backendUnreachable'));
    }

    // 2. Configure Facebook OAuth
    const appId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID;
    if (!appId) {
      throw new Error(i18next.t('auth.errors.configMissing'));
    }

    // 3. Import WebBrowser and build OAuth URL
    const WebBrowser = await import('expo-web-browser');
    const { makeRedirectUri } = await import('expo-auth-session');

    const redirectUri = makeRedirectUri({ scheme: 'stylescore' });
    console.log('Facebook OAuth redirect URI:', redirectUri);

    const facebookAuthUrl = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=email,public_profile&response_type=code`;

    // 4. Open Facebook OAuth in browser
    const result = await WebBrowser.openAuthSessionAsync(facebookAuthUrl, redirectUri);

    if (result.type !== 'success') {
      throw new Error(i18next.t('auth.errors.facebookCancelled'));
    }

    // 5. Extract authorization code from URL
    const url = new URL(result.url);
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');

    if (error) {
      throw new Error(url.searchParams.get('error_description') || i18next.t('auth.errors.facebookFailed'));
    }

    if (!code) {
      throw new Error(i18next.t('auth.errors.facebookNoCode'));
    }

    console.log('Facebook authorization code received');

    // 6. Exchange code for access token via backend
    const { accessToken } = await exchangeFacebookCode(code, redirectUri);

    // 7. Create Facebook credential and sign in with Firebase
    const auth = getAuth();
    const facebookCredential = FacebookAuthProvider.credential(accessToken);
    const userCredential = await signInWithCredential(auth, facebookCredential);
    console.log('Signed in with Facebook provider:', userCredential.user.uid);

    // 8. Sync user with backend
    try {
      const email = userCredential.user.email || `${userCredential.user.uid}@facebook.user`;
      const rawDisplayName = userCredential.user.displayName || 'user';
      const sanitizedName = rawDisplayName.replace(/[^a-zA-Z0-9_]/g, '');
      const displayName = sanitizedName.length > 0 ? sanitizedName : 'user';
      const username = displayName + Math.floor(Math.random() * 1000);
      const language = i18next.language?.startsWith('tr') ? 'tr' : 'en';
      const profile = await syncUserWithBackend({
        email,
        username,
        firebaseCreatedAt: userCredential.user.metadata.creationTime,
        avatarUrl: userCredential.user.photoURL || undefined,
        language,
      });
      setUserData(profile);
    } catch (e) {
      console.error('Failed to sync Facebook user with backend', e);
      throw e;
    }
  }, []);

  const signInWithApple = useCallback(async () => {
    // 1. Check backend connectivity first
    const isBackendAlive = await checkBackendHealth();
    if (!isBackendAlive) {
      throw new Error(i18next.t('auth.errors.backendUnreachable'));
    }

    // 2. Generate a random nonce for security
    const rawNonce = Math.random().toString(36).substring(2, 10) +
      Math.random().toString(36).substring(2, 10);
    const hashedNonce = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      rawNonce
    );

    // 3. Request Apple authentication
    const appleCredential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      ],
      nonce: hashedNonce,
    });

    // 4. Check if we got the identity token
    if (!appleCredential.identityToken) {
      throw new Error(i18next.t('auth.errors.appleCancelled'));
    }

    console.log('Apple authentication successful');

    // 5. Create Firebase credential using AppleAuthProvider (static method)
    const auth = getAuth();
    const credential = AppleAuthProvider.credential(
      appleCredential.identityToken,
      rawNonce
    );

    // 6. Sign in with Firebase
    const userCredential = await signInWithCredential(auth, credential);
    console.log('Signed in with Apple provider:', userCredential.user.uid);

    // 7. Sync user with backend
    try {
      // Apple may not always return email (only on first sign-in)
      const email = appleCredential.email || userCredential.user.email || `${userCredential.user.uid}@privaterelay.appleid.com`;

      // Get display name from Apple credential or fallback
      let displayName = 'user';
      if (appleCredential.fullName?.givenName) {
        displayName = appleCredential.fullName.givenName;
        if (appleCredential.fullName?.familyName) {
          displayName += appleCredential.fullName.familyName;
        }
      }

      // Sanitize displayName to only allow letters, numbers, and underscores
      const sanitizedName = displayName.replace(/[^a-zA-Z0-9_]/g, '');
      const finalDisplayName = sanitizedName.length > 0 ? sanitizedName : 'user';
      const username = finalDisplayName + Math.floor(Math.random() * 1000);

      const language = i18next.language?.startsWith('tr') ? 'tr' : 'en';
      const profile = await syncUserWithBackend({
        email,
        username,
        firebaseCreatedAt: userCredential.user.metadata.creationTime,
        avatarUrl: userCredential.user.photoURL || undefined,
        language,
      });
      setUserData(profile);
    } catch (e) {
      console.error('Failed to sync Apple user with backend', e);
      throw e;
    }
  }, []);

  const logout = useCallback(async () => {
    const auth = getAuth();
    await signOut(auth);
    setUserData(null);
    lastFetchedUserId.current = null;
    // Clear ALL query cache to prevent old user's data from appearing for new user
    queryClient.clear();
    // Disassociate device from user for push notifications
    OneSignal.logout();
  }, [queryClient]);

  const reloadUser = useCallback(async () => {
    const auth = getAuth();
    if (auth.currentUser) {
      try {
        await reload(auth.currentUser);
        setUser(auth.currentUser);
        // Also reload backend profile
        const profile = await getUserProfile();
        setUserData(profile);
      } catch (error: any) {
        // Handle keychain/auth errors - logout user
        console.error("reloadUser failed, logging out", error);
        await signOut(auth).catch(() => { });
        setUser(null);
        setUserData(null);
        lastFetchedUserId.current = null;
        queryClient.clear();
        throw error; // Re-throw so caller knows it failed
      }
    }
  }, [queryClient]);

  const resendVerificationEmail = useCallback(async () => {
    const auth = getAuth();
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const deleteAccount = useCallback(async (password?: string) => {
    const auth = getAuth();
    if (auth.currentUser) {
      try {
        if (password && auth.currentUser.email) {
          // Password provided - reauthenticate first
          const credential = EmailAuthProvider.credential(
            auth.currentUser.email,
            password
          );
          await reauthenticateWithCredential(auth.currentUser, credential);

          // Reauthentication succeeded - safe to delete from backend first
          // (we need valid token for backend, and Firebase delete invalidates it)
          await deleteUser();

          // Then delete from Firebase
          await deleteFirebaseUser(auth.currentUser);
        } else {
          // No password provided - try Firebase delete first
          // If it needs reauthentication, it will throw and we won't touch backend
          await deleteFirebaseUser(auth.currentUser);

          // Firebase deletion succeeded without password (unlikely but possible)
          // Try to cleanup backend (token might still be valid briefly)
          try {
            await deleteUser();
          } catch (backendError) {
            // This is expected - Firebase user is deleted so token is invalid
            console.info("Backend cleanup skipped (Firebase user already deleted)");
          }
        }

        // Clear local state
        setUser(null);
        setUserData(null);
      } catch (error) {
        console.error("Failed to delete account", error);
        throw error;
      }
    }
  }, []);

  // Force delete account using Admin SDK - no re-authentication required
  // Used for "New Registration" flow where we need to delete unverified accounts
  const forceDeleteAccount = useCallback(async () => {
    const auth = getAuth();
    if (auth.currentUser) {
      try {
        // Backend handles both DB deletion and Firebase Auth deletion via Admin SDK
        // Admin SDK doesn't require re-authentication
        await deleteUser();

        // Sign out locally (Firebase user is already deleted by backend)
        await signOut(auth).catch(() => { });

        // Clear local state
        setUser(null);
        setUserData(null);
      } catch (error) {
        console.error("Failed to force delete account", error);
        throw error;
      }
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const auth = getAuth();
    await sendPasswordResetEmail(auth, email);
  }, []);

  const changePassword = useCallback(async (password: string) => {
    const auth = getAuth();
    if (auth.currentUser) {
      await updatePassword(auth.currentUser, password);
    }
  }, []);

  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    const handleLanguageChange = async (lng: string) => {
      // If user is logged in and language is different from what we have locally
      if (user && userData && userData.language !== lng) {
        try {
          // Normalize language code (e.g., 'tr-TR' -> 'tr')
          const normalizedLang = lng.startsWith('tr') ? 'tr' : 'en';

          // Only update if normalized language is different
          if (userData.language !== normalizedLang) {
            console.log('Language changed to', normalizedLang, 'syncing with backend...');
            await updateUserStatus({ language: normalizedLang });
          }
        } catch (error) {
          console.error('Failed to sync language change', error);
        }
      }
    };

    i18next.on('languageChanged', handleLanguageChange);

    return () => {
      i18next.off('languageChanged', handleLanguageChange);
    };
  }, [user, userData]); // Re-bind listener when user/userData changes to have fresh closure

  const updateUserStatus = useCallback(async (data: {
    lastStepDone?: boolean;
    welcomeDone?: boolean;
    displayName?: string;
    gender?: string;
    bio?: string;
    username?: string;
    avatarUrl?: string | null;
    language?: string;
  }) => {
    try {
      // Optimistic update for language to prevent loop in listener
      if (data.language && userData) {
        setUserData({ ...userData, language: data.language });
      }

      if (!userData && !data.language) return; // Allow language update even if full profile not loaded? tricky.

      const updatedProfile = await updateUserProfile(data);
      setUserData(updatedProfile);
      // Also update React Query cache so profile pages show updated data immediately
      queryClient.setQueryData(queryKeys.user.profile(), updatedProfile);
    } catch (error) {
      console.error("Failed to update user status", error);
      // Revert optimistic update if needed?
      // actually if it fails, we might want to reload user to get true state
      // but let's keep it simple for now
      throw error;
    }
  }, [userData, queryClient]);

  // Memoize context value
  const value = useMemo(() => ({
    login,
    signup,
    signInWithGoogle,
    signInWithFacebook,
    signInWithGitHub,
    signInWithApple,
    logout,
    reloadUser,
    resendVerificationEmail,
    updateUserStatus,
    deleteAccount,
    forceDeleteAccount,
    sendPasswordReset,
    changePassword,
    authLoading,
    user,
    userData
  }), [login, signup, signInWithGoogle, signInWithFacebook, signInWithGitHub, signInWithApple, logout, reloadUser, resendVerificationEmail, updateUserStatus, deleteAccount, forceDeleteAccount, sendPasswordReset, changePassword, authLoading, user, userData]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within a AppProvider");
  }
  return context;
};
