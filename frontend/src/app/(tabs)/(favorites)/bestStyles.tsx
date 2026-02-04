import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const StylesList = lazy(() => import("@/components/Favorites/StylesList"));

const BestStyles = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <StylesList />
        </Suspense>
    );
};

export default BestStyles;
