/**
 * Tracks which chat screen the user is currently viewing.
 * Used to suppress foreground push notifications when on chat screens.
 */

type ChatScreenState =
    | { screen: 'chats' }                           // On chat list
    | { screen: 'messages'; userId: string }         // In specific conversation
    | null;                                          // Not on any chat screen

let currentState: ChatScreenState = null;

export function setChatScreenState(state: ChatScreenState): void {
    currentState = state;
}

export function getChatScreenState(): ChatScreenState {
    return currentState;
}
