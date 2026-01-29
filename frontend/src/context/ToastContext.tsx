import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { Toast, ToastVariant } from "@/components/Toast";

interface ToastOptions {
    title?: string;
    variant?: ToastVariant;
    duration?: number;
    persistent?: boolean; // If true, toast won't auto-hide
}

interface ToastContextType {
    showToast: (message: string, options?: ToastOptions) => void;
    updateToast: (message: string) => void; // Update current toast message
    hideToast: () => void; // Manually hide toast
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

interface ToastState {
    visible: boolean;
    message: string;
    title?: string;
    variant: ToastVariant;
    duration: number;
    persistent: boolean;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<ToastState>({
        visible: false,
        message: "",
        variant: "info",
        duration: 3000,
        persistent: false,
    });

    const showToast = useCallback((message: string, options?: ToastOptions) => {
        setToast({
            visible: true,
            message,
            title: options?.title,
            variant: options?.variant ?? "info",
            duration: options?.duration ?? 3000,
            persistent: options?.persistent ?? false,
        });
    }, []);

    const updateToast = useCallback((message: string) => {
        setToast((prev) => ({ ...prev, message }));
    }, []);

    const hideToast = useCallback(() => {
        setToast((prev) => ({ ...prev, visible: false }));
    }, []);

    const contextValue = useMemo(() => ({ showToast, updateToast, hideToast }), [showToast, updateToast, hideToast]);

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            <Toast
                visible={toast.visible}
                message={toast.message}
                title={toast.title}
                variant={toast.variant}
                duration={toast.persistent ? 0 : toast.duration}
                onHide={hideToast}
                persistent={toast.persistent}
            />
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useToast must be used within a ToastProvider");
    }
    return context;
}
