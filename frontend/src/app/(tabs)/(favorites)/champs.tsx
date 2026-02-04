import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const ChampionsList = lazy(() => import("@/components/Favorites/ChampionsList"));

const Champs = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <ChampionsList />
        </Suspense>
    );
};

export default Champs;
