import React, { createContext, useContext, useState, useCallback, useMemo, useRef } from "react";
import { Toast, ToastVariant } from "@/components/Toast";

interface ToastOptions {
    title?: string;
    variant?: ToastVariant;
    duration?: number;
    persistent?: boolean; // If true, toast won't auto-hide
    onPress?: () => void; // Callback when toast is tapped
    category?: string; // To prevent stacking: if provided, removes other toasts with same category
    image?: string | null; // URL for the toast image (e.g. user avatar)
}

interface ToastContextType {
    showToast: (message: string, options?: ToastOptions) => void;
    updateToast: (message: string) => void; // Update current toast message (updates the most recent toast)
    hideToast: () => void; // Manually hide most recent toast
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export interface ToastItem {
    id: string;
    message: string;
    title?: string;
    variant: ToastVariant;
    duration: number;
    persistent: boolean;
    onPress?: () => void;
    category?: string;
    image?: string | null;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const toastIdRef = useRef(0);

    const showToast = useCallback((message: string, options?: ToastOptions) => {
        const newToast: ToastItem = {
            id: `toast-${toastIdRef.current++}`,
            message,
            title: options?.title,
            variant: options?.variant ?? "info",
            duration: options?.duration ?? 3000,
            persistent: options?.persistent ?? false,
            onPress: options?.onPress,
            category: options?.category,
            image: options?.image,
        };

        setToasts((prev) => {
            // If category is provided, remove existing toasts with same category
            const filtered = options?.category
                ? prev.filter((t) => t.category !== options.category)
                : prev;
            return [...filtered, newToast];
        });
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
        // Remove the most recent toast
        setToasts((prev) => prev.slice(0, -1));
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
                    visible={true}
                    message={toast.message}
                    title={toast.title}
                    variant={toast.variant}
                    duration={toast.persistent ? 0 : toast.duration}
                    onHide={() => removeToast(toast.id)}
                    onPress={toast.onPress}
                    persistent={toast.persistent}
                    index={index}
                    totalToasts={toasts.length}
                    image={toast.image}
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
