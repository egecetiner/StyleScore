import DetailsHeader from "@/components/Headers/DetailsHeader";
import { Stack, router } from "expo-router";
import { useEffect } from "react";
import { useSocket } from "@/context/SocketContext";
import { useTranslation } from "react-i18next";

export default function ChatsLayout() {
  const { initSocketIfNeeded } = useSocket();
  const { t } = useTranslation();
  useEffect(() => {
    initSocketIfNeeded();
  }, [initSocketIfNeeded]);

  return (
    <Stack>
      <Stack.Screen name="chat" options={{
        header: () => {
          return <DetailsHeader title={t('chat.messages')} />;
        },
      }} />
      <Stack.Screen name="messages" options={{
        header: (props) => {
          const userId = props?.route?.params?.userId as string | undefined;
          const avatarUrl = props?.route?.params?.avatarUrl as string | undefined;
          return (
            <DetailsHeader
              title={props?.route?.params?.username}
              avatarUrl={avatarUrl ?? ""}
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
