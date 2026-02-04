import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const EditProfileComponent = lazy(() => import("@/components/EditProfileComponent"));

const EditProfile = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <EditProfileComponent />
        </Suspense>
    );
};

export default EditProfile;
