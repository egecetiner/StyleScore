import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const SignUpComponent = lazy(() => import("@/components/Form/SignUp"));

export default function SignUp() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SignUpComponent />
    </Suspense>
  );
}
