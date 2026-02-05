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
} from "@react-native-firebase/auth";
import { getApps } from "@react-native-firebase/app";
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

import { getUserProfile, updateUserProfile, syncUserWithBackend, deleteUser, checkBackendHealth } from "../api/client";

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
}

interface AuthContextType {
  user: FirebaseAuthTypes.User | null;
  userData: UserProfile | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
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
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        // Prevent duplicate fetches for the same user
        if (lastFetchedUserId.current === firebaseUser.uid) {
          return;
        }
        lastFetchedUserId.current = firebaseUser.uid;

        try {
          // Verify if user still exists in Firebase (in case they were deleted from console)
          await reload(firebaseUser);
        } catch (error) {
          console.error("User invalid or deleted from Firebase", error);
          await signOut(auth);
          setUser(null);
          setUserData(null);
          setAuthLoading(false);
          lastFetchedUserId.current = null;
          // Clear query cache
          queryClient.setQueryData(queryKeys.user.profile(), null);
          return;
        }

        // Fetch backend user profile
        let profile = await getUserProfile();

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
      } else {
        setUserData(null);
        lastFetchedUserId.current = null;
        queryClient.setQueryData(queryKeys.user.profile(), null);
      }

      if (authLoading) setAuthLoading(false);
    });
    return unsubscribe; // unsubscribe on unmount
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
      throw new Error(`Backend is not reachable at ${client.API_URL}. Please check your connection.`);
    }

    const auth = getAuth();
    // 2. Create user in Firebase
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    // 3. Sync with backend
    try {
      const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
      const profile = await syncUserWithBackend({
        email,
        username,
        firebaseCreatedAt: userCredential.user.metadata.creationTime,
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

  const logout = useCallback(async () => {
    const auth = getAuth();
    await signOut(auth);
    setUserData(null);
    lastFetchedUserId.current = null;
    // Clear ALL query cache to prevent old user's data from appearing for new user
    queryClient.clear();
  }, [queryClient]);

  const reloadUser = useCallback(async () => {
    const auth = getAuth();
    if (auth.currentUser) {
      await reload(auth.currentUser);
      setUser(auth.currentUser);
      // Also reload backend profile
      const profile = await getUserProfile();
      setUserData(profile);
    }
  }, []);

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

  const updateUserStatus = useCallback(async (data: {
    lastStepDone?: boolean;
    welcomeDone?: boolean;
    displayName?: string;
    gender?: string;
    bio?: string;
    username?: string;
    avatarUrl?: string | null;
  }) => {
    try {
      if (!userData) return;
      const updatedProfile = await updateUserProfile(data);
      setUserData(updatedProfile);
      // Also update React Query cache so profile pages show updated data immediately
      queryClient.setQueryData(queryKeys.user.profile(), updatedProfile);
    } catch (error) {
      console.error("Failed to update user status", error);
      throw error;
    }
  }, [userData, queryClient]);

  // Memoize context value
  const value = useMemo(() => ({
    login,
    signup,
    logout,
    reloadUser,
    resendVerificationEmail,
    updateUserStatus,
    deleteAccount,
    sendPasswordReset,
    changePassword,
    authLoading,
    user,
    userData
  }), [login, signup, logout, reloadUser, resendVerificationEmail, updateUserStatus, deleteAccount, sendPasswordReset, changePassword, authLoading, user, userData]);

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
