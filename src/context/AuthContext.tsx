import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

interface AuthContextType {
  user: any;
  authLoading: boolean;
  login: (userData: any) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const json = await AsyncStorage.getItem("user");
      if (json) {
        const parsed = JSON.parse(json);

        // Burada backend'e istek atıp kullanıcıyı doğrula
        // const response = await fetch(`https://your-api.com/users/${parsed.token}`);
        // const valid = await response.ok;
        const valid = true;
        if (valid) setUser(parsed);
        else await AsyncStorage.removeItem("user");
      }
      setAuthLoading(false);
    };
    loadUser();
  }, []);

  const login = async (userData: any) => {
    await AsyncStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    await AsyncStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ login, logout, authLoading, user }}>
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
