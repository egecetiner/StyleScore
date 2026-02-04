import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const ResetPasswordComponent = lazy(() => import("@/components/Form/ResetPassword"));

export default function ResetPassword() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ResetPasswordComponent />
    </Suspense>
  );
}
