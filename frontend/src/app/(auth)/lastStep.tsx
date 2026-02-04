import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const LastStepComponent = lazy(() => import("@/components/LastStepComponent"));

const LastStep = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <LastStepComponent />
    </Suspense>
  );
};

export default LastStep;
