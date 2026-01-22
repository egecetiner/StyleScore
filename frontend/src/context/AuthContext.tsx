import auth, {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  FirebaseAuthTypes,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  updatePassword,
  deleteUser as firebaseDeleteUser
} from "@react-native-firebase/auth";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getUserProfile, updateUserProfile, syncUserWithBackend, deleteUser } from "../api/client";
import { queryKeys } from "../api/queries";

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
    avatarUrl?: string;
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
  
  // Ref to prevent duplicate API calls
  const isFetchingProfile = useRef(false);
  const lastFetchedUserId = useRef<string | null>(null);

  useEffect(() => {
    const firebaseAuth = auth();
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        // Skip if already fetching or same user
        if (isFetchingProfile.current || lastFetchedUserId.current === firebaseUser.uid) {
          setAuthLoading(false);
          return;
        }
        
        isFetchingProfile.current = true;
        
        try {
          // Verify if user still exists in Firebase (in case they were deleted from console)
          await firebaseUser.reload();
        } catch (error) {
          console.error("User invalid or deleted from Firebase", error);
          await signOut(firebaseAuth);
          setUser(null);
          setUserData(null);
          setAuthLoading(false);
          isFetchingProfile.current = false;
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
            });
          } catch (syncError) {
            console.error("Auto-sync failed", syncError);
          }
        }

        setUserData(profile);
        // Update TanStack Query cache
        if (profile) {
          queryClient.setQueryData(queryKeys.user.profile(), profile);
        }
        lastFetchedUserId.current = firebaseUser.uid;
        isFetchingProfile.current = false;
      } else {
        setUserData(null);
        lastFetchedUserId.current = null;
        // Clear all queries on logout
        queryClient.clear();
      }

      setAuthLoading(false);
    });
    return unsubscribe; // unsubscribe on unmount
  }, [queryClient]); // Added queryClient to deps

  const login = async (email: string, password: string) => {
    const firebaseAuth = auth();
    await signInWithEmailAndPassword(firebaseAuth, email, password);
  };

  const signup = async (email: string, password: string) => {
    const firebaseAuth = auth();
    const userCredential = await createUserWithEmailAndPassword(firebaseAuth, email, password);

    // Sync with backend
    try {
      const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
      const profile = await syncUserWithBackend({
        email,
        username,
      });
      setUserData(profile);
      // Update TanStack Query cache
      queryClient.setQueryData(queryKeys.user.profile(), profile);
    } catch (e) {
      console.error("Failed to sync new user with backend", e);
    }

    await userCredential.user.sendEmailVerification();
  };

  const logout = async () => {
    const firebaseAuth = auth();
    await signOut(firebaseAuth);
    setUserData(null);
    // Clear all cached data on logout
    queryClient.clear();
  };

  const reloadUser = async () => {
    const firebaseAuth = auth();
    if (firebaseAuth.currentUser) {
      await firebaseAuth.currentUser.reload();
      setUser(firebaseAuth.currentUser);
      // Also reload backend profile
      const profile = await getUserProfile();
      setUserData(profile);
      // Update TanStack Query cache
      if (profile) {
        queryClient.setQueryData(queryKeys.user.profile(), profile);
      }
    }
  };

  const resendVerificationEmail = async () => {
    const firebaseAuth = auth();
    if (firebaseAuth.currentUser) {
      await firebaseAuth.currentUser.sendEmailVerification();
    }
  };

  const deleteAccount = async (password?: string) => {
    const firebaseAuth = auth();
    if (firebaseAuth.currentUser) {
      try {
        // Re-authenticate if password provided (for requires-recent-login)
        if (password && firebaseAuth.currentUser.email) {
          const credential = EmailAuthProvider.credential(
            firebaseAuth.currentUser.email,
            password
          );
          await reauthenticateWithCredential(firebaseAuth.currentUser, credential);
        }

        // Get token BEFORE deleting from Firebase (token will be invalid after)
        const token = await firebaseAuth.currentUser.getIdToken();

        // Delete from backend FIRST while we have valid token
        try {
          await deleteUser(token);
        } catch (backendError) {
          // Log but continue - we'll still delete from Firebase
          // Backend cleanup job will handle orphaned records if needed
          console.error("Backend delete failed:", backendError);
        }

        // Then delete from Firebase
        // Using modular API (firebaseDeleteUser) instead of deprecated .delete()
        await firebaseDeleteUser(firebaseAuth.currentUser);

        // Clear local state and cache
        setUser(null);
        setUserData(null);
        queryClient.clear();
      } catch (error) {
        console.error("Failed to delete account", error);
        throw error;
      }
    }
  };

  const sendPasswordReset = async (email: string) => {
    const firebaseAuth = auth();
    await sendPasswordResetEmail(firebaseAuth, email);
  };

  const changePassword = async (password: string) => {
    const firebaseAuth = auth();
    if (firebaseAuth.currentUser) {
      await updatePassword(firebaseAuth.currentUser, password);
    }
  };

  const updateUserStatus = async (data: {
    lastStepDone?: boolean;
    welcomeDone?: boolean;
    gender?: string;
    bio?: string;
    username?: string;
    avatarUrl?: string;
  }) => {
    try {
      if (!userData) return;
      const updatedProfile = await updateUserProfile(data);
      setUserData(updatedProfile);
      // Update TanStack Query cache
      queryClient.setQueryData(queryKeys.user.profile(), updatedProfile);
    } catch (error) {
      console.error("Failed to update user status", error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{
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
    }}>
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
