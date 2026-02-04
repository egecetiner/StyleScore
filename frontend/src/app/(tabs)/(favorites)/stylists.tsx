import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const StylistsList = lazy(() => import("@/components/Favorites/StylistsList"));

const Stylists = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <StylistsList />
        </Suspense>
    );
};

export default Stylists;
