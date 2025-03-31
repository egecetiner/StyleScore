import { Stack, Tabs } from "expo-router";

export default function ProfileRouter() {

  return (
    <Stack>
      <Tabs.Screen
        name="home"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
}
