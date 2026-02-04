import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const PollsComponent = lazy(() => import("@/components/Polls"));

export default function Polls() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <PollsComponent />
    </Suspense>
  );
}
