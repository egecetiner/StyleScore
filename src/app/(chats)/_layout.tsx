import DetailsHeader from "@/components/Headers/DetailsHeader";
import { Stack } from "expo-router";

export default function ChatsLayout() {

  return (
    <Stack>
      <Stack.Screen name="chat"      options={{
                    header: () => {
                      return <DetailsHeader title="Mesajlar" />;
                    },
                  }} />
      <Stack.Screen name="messages"    options={{
          header: (props) => {
            return <DetailsHeader title={props?.route?.params?.username} />;
          },
        }} />
    </Stack>
  );
}
