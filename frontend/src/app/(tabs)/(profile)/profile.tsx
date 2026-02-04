import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const ProfileComponent = lazy(() => import("@/components/Profiles/Profile"));

const Profile = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ProfileComponent />
    </Suspense>
  );
};

export default Profile;