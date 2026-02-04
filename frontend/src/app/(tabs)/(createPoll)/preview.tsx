import React, { Suspense, lazy } from "react";
import { useLocalSearchParams } from "expo-router";
import { LoadingFallback } from "@/components/LoadingFallback";

const PreviewComponent = lazy(() => import("@/components/Preview"));

export default function Preview() {
  const params = useLocalSearchParams();

  return (
    <Suspense fallback={<LoadingFallback />}>
      <PreviewComponent params={params} />
    </Suspense>
  );
}
