/**
 * Tracks the current navigation route and params globally.
 * Used by notification click handlers (outside React component tree)
 * to check if the user is already on the target screen before navigating.
 *
 * Updated by RootLayoutContent via usePathname/useSegments hooks.
 */

interface NavigationState {
    pathname: string;
    params: Record<string, string>;
}

let currentState: NavigationState | null = null;

export function setNavigationState(pathname: string, params: Record<string, string> = {}): void {
    currentState = { pathname, params };
}

export function getNavigationState(): NavigationState | null {
    return currentState;
}

/**
 * Check if the user is already on a specific path with matching params.
 * Returns true if the current route matches the given path and all
 * provided params match (extra params on the current route are ignored).
 */
export function isOnRoute(pathname: string, params?: Record<string, string>): boolean {
    if (!currentState) return false;

    // Compare pathname (normalize trailing slashes)
    const normalizedCurrent = currentState.pathname.replace(/\/+$/, '');
    const normalizedTarget = pathname.replace(/\/+$/, '');

    if (normalizedCurrent !== normalizedTarget) return false;

    // If no params to check, path match is enough
    if (!params) return true;

    // Check that all provided params match
    for (const [key, value] of Object.entries(params)) {
        if (currentState.params[key] !== value) return false;
    }

    return true;
}
