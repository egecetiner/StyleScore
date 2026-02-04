import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const WelcomeComponent = lazy(() => import("@/components/Welcome"));

export default function Welcome() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <WelcomeComponent />
    </Suspense>
  );
}
