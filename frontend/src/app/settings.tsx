import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const SettingsComponent = lazy(() => import("@/components/Settings"));

const Settings = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SettingsComponent />
    </Suspense>
  );
};

export default Settings;
