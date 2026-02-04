import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";

const ChatComponent = lazy(() => import("@/components/ChatComponent"));

const Chat = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ChatComponent />
    </Suspense>
  );
};

export default Chat;
