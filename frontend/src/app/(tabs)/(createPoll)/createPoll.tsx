import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const CreatePollComponent = lazy(() => import("@/components/CreatePoll"));

const CreatePoll = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <CreatePollComponent />
    </Suspense>
  );
};

export default CreatePoll;
