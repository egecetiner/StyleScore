import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const FollowingComponent = lazy(() => import("@/components/FollowingComponent"));

const Following = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <FollowingComponent />
        </Suspense>
    );
};

export default Following;
