import React, { useEffect } from "react";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { SocketProvider } from "@/context/SocketContext";
import { AppProvider } from "@/context/AppContext";
import { useCheckNetwork } from "@/utils/hooks/useCheckNetwork";

// Network checker - only once on mount
function NetworkChecker() {
    const { checkNetwork } = useCheckNetwork();

    useEffect(() => {
        checkNetwork();
    }, []);

    return null;
}

export function CombinedProvider({ children }: { children: React.ReactNode }) {
    return (
        <ThemeProvider>
            <ToastProvider>
                <NetworkChecker />
                <AuthProvider>
                    <SocketProvider>
                        <AppProvider>
                            {children}
                        </AppProvider>
                    </SocketProvider>
                </AuthProvider>
            </ToastProvider>
        </ThemeProvider>
    );
}
