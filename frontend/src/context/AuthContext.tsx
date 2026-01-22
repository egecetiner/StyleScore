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
  updatePassword,
  deleteUser as firebaseDeleteUser
} from "@react-native-firebase/auth";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

import { getUserProfile, updateUserProfile, syncUserWithBackend, deleteUser } from "../api/client";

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

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        try {
          // Verify if user still exists in Firebase (in case they were deleted from console)
          await firebaseUser.reload();
        } catch (error) {
          console.error("User invalid or deleted from Firebase", error);
          await signOut(auth);
          setUser(null);
          setUserData(null);
          setAuthLoading(false);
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
      } else {
        setUserData(null);
      }

      if (authLoading) setAuthLoading(false);
    });
    return unsubscribe; // unsubscribe on unmount
  }, [authLoading]);

  const login = async (email: string, password: string) => {
    const auth = getAuth();
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signup = async (email: string, password: string) => {
    const auth = getAuth();
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    // Sync with backend
    try {
      const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
      const profile = await syncUserWithBackend({
        email,
        username,
      });
      setUserData(profile);
    } catch (e) {
      console.error("Failed to sync new user with backend", e);
      // Optional: Maybe delete firebase user if sync fails? 
      // For now, let's proceed. API might be down or something.
    }

    await userCredential.user.sendEmailVerification();
  };

  const logout = async () => {
    const auth = getAuth();
    await signOut(auth);
    setUserData(null);
  };

  const reloadUser = async () => {
    const auth = getAuth();
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      // Also reload backend profile
      const profile = await getUserProfile();
      setUserData(profile);
    }
  };

  const resendVerificationEmail = async () => {
    const auth = getAuth();
    if (auth.currentUser) {
      await auth.currentUser.sendEmailVerification();
    }
  };

  const deleteAccount = async (password?: string) => {
    const auth = getAuth();
    if (auth.currentUser) {
      try {
        // Re-authenticate if password provided (for requires-recent-login)
        if (password && auth.currentUser.email) {
          const credential = EmailAuthProvider.credential(
            auth.currentUser.email,
            password
          );
          await reauthenticateWithCredential(auth.currentUser, credential);
        }

        // Get token BEFORE deleting from Firebase (token will be invalid after)
        const token = await auth.currentUser.getIdToken();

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
        await firebaseDeleteUser(auth.currentUser);

        // Clear local state
        setUser(null);
        setUserData(null);
      } catch (error) {
        console.error("Failed to delete account", error);
        throw error;
      }
    }
  };

  const sendPasswordReset = async (email: string) => {
    const auth = getAuth();
    await sendPasswordResetEmail(auth, email);
  };

  const changePassword = async (password: string) => {
    const auth = getAuth();
    if (auth.currentUser) {
      await updatePassword(auth.currentUser, password);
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
