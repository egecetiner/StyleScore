import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const FavoritesComponent = lazy(() => import("@/components/Favorites"));

const Favorites = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <FavoritesComponent />
        </Suspense>
    );
};

export default Favorites;
