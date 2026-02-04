import DetailsHeader from "@/components/Headers/DetailsHeader";
import { Stack, router } from "expo-router";
import { useEffect } from "react";
import { useSocket } from "@/context/SocketContext";

export default function ChatsLayout() {
  const { initSocketIfNeeded } = useSocket();

  useEffect(() => {
    initSocketIfNeeded();
  }, [initSocketIfNeeded]);

  return (
    <Stack>
      <Stack.Screen name="chat" options={{
        header: () => {
          return <DetailsHeader title="Mesajlar" />;
        },
      }} />
      <Stack.Screen name="messages" options={{
        header: (props) => {
          const userId = props?.route?.params?.userId as string | undefined;
          return (
            <DetailsHeader
              title={props?.route?.params?.username}
              onTitlePress={userId ? () => router.navigate({
                pathname: "/otherProfile",
                params: { id: userId }
              }) : undefined}
            />
          );
        },
      }} />
    </Stack>
  );
}
