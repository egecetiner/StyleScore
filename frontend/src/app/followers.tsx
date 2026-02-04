import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const FollowersComponent = lazy(() => import("@/components/FollowersComponent"));

const Followers = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <FollowersComponent />
        </Suspense>
    );
};

export default Followers;
