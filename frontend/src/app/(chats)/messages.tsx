import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const MessagesComponent = lazy(() => import("@/components/MessagesComponent"));

const Messages = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <MessagesComponent />
    </Suspense>
  );
};

export default Messages;
