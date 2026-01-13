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
         <Stack.Screen
        name="otherProfile"
        options={{
          headerShown: false
        }}
      />
    </Stack>
  );
}
