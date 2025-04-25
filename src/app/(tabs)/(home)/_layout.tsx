import { Stack, Tabs } from "expo-router";

export default function HomeRouter() {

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
