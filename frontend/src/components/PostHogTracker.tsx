import { usePostHog } from "posthog-react-native";
import { usePathname } from "expo-router";
import { useEffect, memo } from "react";

const PostHogTracker = memo(() => {
    const posthog = usePostHog();
    const pathname = usePathname();

    // Track app opened sadece MOUNT'ta
    useEffect(() => {
        if (posthog) {
            posthog.capture('app_opened', {
                platform: 'react-native',
                timestamp: new Date().toISOString(),
            });
        }
    }, [posthog]); // pathname YOK - sadece bir kez

    // Track screen views
    useEffect(() => {
        if (posthog && pathname) {
            posthog.screen(pathname);
        }
    }, [posthog, pathname]);

    return null; // UI render etmeyen tracker
});

PostHogTracker.displayName = 'PostHogTracker';

export default PostHogTracker;
