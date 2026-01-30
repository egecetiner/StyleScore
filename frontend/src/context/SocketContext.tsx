import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useRef } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { io, Socket } from 'socket.io-client';
import { getAuth, getIdToken, onAuthStateChanged } from '@react-native-firebase/auth';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queries/queryKeys';
import { API_URL } from '@/api/client';

interface SocketContextType {
    socket: Socket | null;
    isConnected: boolean;
    sendMessage: (receiverId: string, content: string, tempId?: string) => void;
    markAsRead: (senderId: string) => void;
    deleteMessage: (messageId: string) => Promise<boolean>;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

// Get socket URL from API URL (remove /api/v1)
const getSocketUrl = () => {
    return API_URL.replace('/api/v1', '');
};

export const SocketProvider = ({ children }: { children: ReactNode }) => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const queryClient = useQueryClient();
    const socketRef = useRef<Socket | null>(null);
    const isConnectingRef = useRef(false);
    const reconnectAttempts = useRef(0);
    const maxReconnectAttempts = 5;

    useEffect(() => {
        const auth = getAuth();
        let unsubscribeAuth: (() => void) | undefined;

        const cleanupSocket = () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
                setSocket(null);
                setIsConnected(false);
                isConnectingRef.current = false;
            }
        };

        const initSocket = async (user: any) => {
            if (!user) {
                cleanupSocket();
                return;
            }

            // If socket already exists and is connected/connecting, don't recreate
            // Also check if we are currently in the process of connecting
            if (socketRef.current?.connected || isConnectingRef.current) {
                return;
            }

            try {
                isConnectingRef.current = true;
                const token = await getIdToken(user);
                const socketUrl = getSocketUrl();

                // Double check to prevent race conditions after await
                if (socketRef.current) {
                    socketRef.current.disconnect();
                }

                const newSocket = io(socketUrl, {
                    auth: { token },
                    transports: ['websocket'],
                    reconnection: true,
                    reconnectionAttempts: maxReconnectAttempts,
                    reconnectionDelay: 1000,
                    reconnectionDelayMax: 5000,
                    forceNew: true, // Ensure we get a fresh connection
                });

                // Store in ref immediately
                socketRef.current = newSocket;
                setSocket(newSocket);

                newSocket.on('connect', () => {
                    console.log('Socket connected');
                    setIsConnected(true);
                    isConnectingRef.current = false;
                    reconnectAttempts.current = 0;
                });

                newSocket.on('disconnect', (reason) => {
                    console.log('Socket disconnected:', reason);
                    setIsConnected(false);
                    isConnectingRef.current = false;
                });

                newSocket.on('connect_error', (error) => {
                    console.error('Socket connection error:', error.message);
                    isConnectingRef.current = false;
                    reconnectAttempts.current++;
                });

                // Handle incoming chat messages
                newSocket.on('chat:message', (message: any) => {
                    newSocket.emit('chat:delivered', {
                        senderId: message.senderId,
                        messageIds: [message.id]
                    });

                    DeviceEventEmitter.emit('chat:newMessage', { senderId: message.senderId });

                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
                });

                // Handle delivery confirmation
                newSocket.on('chat:delivered', (data: { deliveredTo: string; messageIds: string[] }) => {
                    queryClient.setQueriesData(
                        { queryKey: queryKeys.chat.all },
                        (old: any) => {
                            if (!old?.pages) return old;
                            return {
                                ...old,
                                pages: old.pages.map((page: any) => ({
                                    ...page,
                                    data: page.data?.map((msg: any) =>
                                        data.messageIds.includes(msg.id)
                                            ? { ...msg, isDelivered: true }
                                            : msg
                                    ),
                                })),
                            };
                        }
                    );
                });

                newSocket.on('chat:read', (data: { readerId: string }) => {
                    queryClient.setQueriesData(
                        { queryKey: queryKeys.chat.all },
                        (old: any) => {
                            if (!old?.pages) return old;
                            return {
                                ...old,
                                pages: old.pages.map((page: any) => ({
                                    ...page,
                                    data: page.data?.map((msg: any) =>
                                        msg.receiverId === data.readerId
                                            ? { ...msg, isRead: true, isDelivered: true }
                                            : msg
                                    ),
                                })),
                            };
                        }
                    );
                    // Also invalidate conversations to update unreadCount
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                });

                // Handle blocked notification (triggered when someone blocks you)
                newSocket.on('chat:blocked', (data: { blockerUserId: string }) => {
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
                    DeviceEventEmitter.emit('chat:blocked', data);
                });

                // Handle message deletion
                newSocket.on('chat:deleted', (data: { messageId: string; deletedBy: string }) => {
                    // Remove the message from cache
                    queryClient.setQueriesData(
                        { queryKey: queryKeys.chat.all },
                        (old: any) => {
                            if (!old?.pages) return old;
                            return {
                                ...old,
                                pages: old.pages.map((page: any) => ({
                                    ...page,
                                    data: page.data?.filter((msg: any) => msg.id !== data.messageId),
                                })),
                            };
                        }
                    );
                    // Also refresh conversations to update lastMessage
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                });

            } catch (error) {
                console.error('Failed to initialize socket:', error);
                isConnectingRef.current = false;
            }
        };

        // Listen for auth state changes
        unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            if (user) {
                // Only init if not already existing
                if (!socketRef.current) {
                    initSocket(user);
                }
            } else {
                cleanupSocket();
            }
        });

        // Initial check
        if (auth.currentUser && !socketRef.current) {
            initSocket(auth.currentUser);
        }

        return () => {
            if (unsubscribeAuth) unsubscribeAuth();
            cleanupSocket();
        };
    }, []); // Empty dependency array ensures this runs once

    // Send message via socket
    const sendMessage = useCallback((receiverId: string, content: string, tempId?: string) => {
        if (!socketRef.current?.connected) {
            console.warn('Socket not connected, cannot send message');
            return;
        }

        socketRef.current.emit('chat:send', { receiverId, content, tempId }, (response: any) => {
            if (response.success) {
                queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
            } else {
                queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
            }
        });
    }, [queryClient]);

    // Mark messages as read
    const markAsRead = useCallback((senderId: string) => {
        if (!socketRef.current?.connected) return;
        socketRef.current.emit('chat:read', { senderId });
        queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
    }, [queryClient]);

    // Delete message for everyone
    const deleteMessage = useCallback((messageId: string): Promise<boolean> => {
        return new Promise((resolve) => {
            if (!socketRef.current?.connected) {
                console.warn('Socket not connected, cannot delete message');
                resolve(false);
                return;
            }

            socketRef.current.emit('chat:delete', { messageId }, (response: any) => {
                if (response.success) {
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                    resolve(true);
                } else {
                    resolve(false);
                }
            });
        });
    }, [queryClient]);

    return (
        <SocketContext.Provider value={{
            socket,
            isConnected,
            sendMessage,
            markAsRead,
            deleteMessage,
        }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
};
