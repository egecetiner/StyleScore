import BasicHeader from "@/components/Headers/BasicHeader";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import { router, Stack } from "expo-router";
export default function ProfileRouter() {

  return (
    <Stack>
      <Stack.Screen
        name="profile"
        options={{
          headerShown: false
        }}
      />
       <Stack.Screen
        name="singlePoll"
        options={{
          headerShown: false
        }}
      />
        <Stack.Screen
        name="settings"
        options={{
          header: () => {
            return <DetailsHeader  title={"Settings"} />;
          },
        }}
      />
    </Stack>
  );
}
