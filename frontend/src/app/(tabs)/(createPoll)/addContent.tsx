import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const AddContentComponent = lazy(() => import("@/components/AddContent"));

const AddContent = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AddContentComponent />
    </Suspense>
  );
};

export default AddContent;
