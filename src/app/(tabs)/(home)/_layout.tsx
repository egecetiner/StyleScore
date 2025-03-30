import { Stack, Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import BasicHeader from "@/components/Headers/BasicHeader";
import { Pressable } from "react-native";
import TabIcon from "@/components/TabIcon";

export default function ProfileRouter() {
  const { t } = useTranslation();

  return (
    <Stack>
      <Tabs.Screen
        name="index"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="chat"
        options={{
          header: () => {
            return <DetailsHeader title="Mesajlar" />;
          },
        }}
      />

      <Stack.Screen
        name="messages"
        options={{
          header: (props) => {
            return <DetailsHeader title={props?.route?.params?.username} gender={props?.route?.params?.gender} />;
          },
        }}
      />
    </Stack>
  );
}
