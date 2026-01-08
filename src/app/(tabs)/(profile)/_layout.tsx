import BasicHeader from "@/components/Headers/BasicHeader";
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
        name="votedPolls"
        options={{
        header: () => {
            return <BasicHeader onPressBack={()=>router.back()} title={"Oyladığım Anketler"} />;
          }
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
            return <BasicHeader onPressBack={()=>router.back()} title={"Settings"} />;
          },
        }}
      />
    </Stack>
  );
}
