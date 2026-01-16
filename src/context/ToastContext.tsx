import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { Toast, ToastVariant } from "@/components/Toast";

interface ToastOptions {
    title?: string;
    variant?: ToastVariant;
    duration?: number;
}

interface ToastContextType {
    showToast: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

interface ToastState {
    visible: boolean;
    message: string;
    title?: string;
    variant: ToastVariant;
    duration: number;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<ToastState>({
        visible: false,
        message: "",
        variant: "info",
        duration: 3000,
    });

    const showToast = useCallback((message: string, options?: ToastOptions) => {
        setToast({
            visible: true,
            message,
            title: options?.title,
            variant: options?.variant ?? "info",
            duration: options?.duration ?? 3000,
        });
    }, []);

    const hideToast = useCallback(() => {
        setToast((prev) => ({ ...prev, visible: false }));
    }, []);

    const contextValue = useMemo(() => ({ showToast }), [showToast]);

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            <Toast
                visible={toast.visible}
                message={toast.message}
                title={toast.title}
                variant={toast.variant}
                duration={toast.duration}
                onHide={hideToast}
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
