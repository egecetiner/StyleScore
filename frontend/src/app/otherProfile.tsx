import React, { Suspense, lazy } from "react";
import { useLocalSearchParams } from "expo-router";
import { LoadingFallback } from "@/components/LoadingFallback";

const OtherProfileComponent = lazy(() => import("@/components/Profiles/OtherProfile"));

const OtherProfile = () => {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <Suspense fallback={<LoadingFallback />}>
      <OtherProfileComponent userId={id} />
    </Suspense>
  );
};

export default OtherProfile;