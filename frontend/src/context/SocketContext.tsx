import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useRef } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { io, Socket } from 'socket.io-client';
import { getAuth, getIdToken } from '@react-native-firebase/auth';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queries/queryKeys';
import { API_URL } from '@/api/client';

interface SocketContextType {
    socket: Socket | null;
    isConnected: boolean;
    sendMessage: (receiverId: string, content: string, tempId?: string) => void;
    markAsRead: (senderId: string) => void;
    setTyping: (receiverId: string, isTyping: boolean) => void;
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
                console.log('Cleaning up socket connection');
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

                console.log('Connecting to socket at:', socketUrl);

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
                    console.log('Received chat message:', message);

                    // Emit delivery confirmation back to sender via server
                    newSocket.emit('chat:delivered', {
                        senderId: message.senderId,
                        messageIds: [message.id]
                    });

                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
                });

                // Handle delivery confirmation
                newSocket.on('chat:delivered', (data: { deliveredTo: string; messageIds: string[] }) => {
                    console.log('Messages delivered to:', data.deliveredTo, 'messageIds:', data.messageIds);
                    // Optimistically update the message cache to set isDelivered: true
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

                newSocket.on('chat:typing', (data: any) => {
                    console.log('Typing indicator:', data);
                });

                newSocket.on('chat:read', (data: { readerId: string }) => {
                    console.log('Messages read by:', data.readerId);
                    // Optimistically update the message cache to set isRead: true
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
                    console.log('You were blocked by:', data.blockerUserId);
                    // Invalidate chat data
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
                    // Emit custom event for messages screen to handle navigation
                    DeviceEventEmitter.emit('chat:blocked', data);
                });

                // Handle user deleted notification (triggered when a user you interact with deletes their account)
                newSocket.on('user:deleted', (data: { deletedUserId: string }) => {
                    console.log('User deleted their account:', data.deletedUserId);
                    // Invalidate chat data
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
                    queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
                    // Invalidate follow lists (follower/following counts changed)
                    queryClient.invalidateQueries({ queryKey: queryKeys.follows.all });
                    // Invalidate current user profile (follower/following counts)
                    queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
                    // Remove deleted user's cached profile
                    queryClient.removeQueries({ queryKey: queryKeys.user.byId(data.deletedUserId) });
                    // Emit custom event for navigation handling
                    DeviceEventEmitter.emit('user:deleted', data);
                });

            } catch (error) {
                console.error('Failed to initialize socket:', error);
                isConnectingRef.current = false;
            }
        };

        // Listen for auth state changes
        unsubscribeAuth = auth.onAuthStateChanged((user) => {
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
                console.log('Message sent successfully');
                queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
            } else {
                console.error('Failed to send message:', response.error);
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

    // Set typing indicator
    const setTyping = useCallback((receiverId: string, isTyping: boolean) => {
        if (!socketRef.current?.connected) return;
        socketRef.current.emit('chat:typing', { receiverId, isTyping });
    }, []);

    return (
        <SocketContext.Provider value={{
            socket,
            isConnected,
            sendMessage,
            markAsRead,
            setTyping,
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
