import React, { createContext, useContext, useState, useCallback, useMemo, useRef } from "react";
import { Toast, ToastVariant } from "@/components/Toast";

interface ToastOptions {
    title?: string;
    variant?: ToastVariant;
    duration?: number;
    persistent?: boolean; // If true, toast won't auto-hide
}

interface ToastContextType {
    showToast: (message: string, options?: ToastOptions) => void;
    updateToast: (message: string) => void; // Update current toast message (updates the most recent toast)
    hideToast: () => void; // Manually hide most recent toast
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export interface ToastItem {
    id: string;
    visible: boolean;
    message: string;
    title?: string;
    variant: ToastVariant;
    duration: number;
    persistent: boolean;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const toastIdRef = useRef(0);

    const showToast = useCallback((message: string, options?: ToastOptions) => {
        const newToast: ToastItem = {
            id: `toast-${toastIdRef.current++}`,
            visible: true,
            message,
            title: options?.title,
            variant: options?.variant ?? "info",
            duration: options?.duration ?? 3000,
            persistent: options?.persistent ?? false,
        };

        setToasts((prev) => [...prev, newToast]);
    }, []);

    const updateToast = useCallback((message: string) => {
        setToasts((prev) => {
            if (prev.length === 0) return prev;
            const updated = [...prev];
            updated[updated.length - 1] = { ...updated[updated.length - 1], message };
            return updated;
        });
    }, []);

    const hideToast = useCallback(() => {
        setToasts((prev) => {
            if (prev.length === 0) return prev;
            const updated = [...prev];
            updated[updated.length - 1] = { ...updated[updated.length - 1], visible: false };
            return updated;
        });
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const contextValue = useMemo(() => ({ showToast, updateToast, hideToast }), [showToast, updateToast, hideToast]);

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            {toasts.map((toast, index) => (
                <Toast
                    key={toast.id}
                    visible={toast.visible}
                    message={toast.message}
                    title={toast.title}
                    variant={toast.variant}
                    duration={toast.persistent ? 0 : toast.duration}
                    onHide={() => removeToast(toast.id)}
                    persistent={toast.persistent}
                    index={index}
                />
            ))}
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
