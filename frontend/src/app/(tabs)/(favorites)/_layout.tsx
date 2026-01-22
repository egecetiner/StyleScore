import DetailsHeader from "@/components/Headers/DetailsHeader";
import { Stack } from "expo-router";


export default function FavoritesRouter() {


  return (

    <Stack  >
      <Stack.Screen
        name="favorites"
        options={{
          headerShown: false
        }}
      />
      <Stack.Screen
        name="stylists"
        options={{
          header: (props) => {
            return <DetailsHeader title={(props?.route?.params as any)?.title} />;
          },
        }}
      />
      <Stack.Screen
        name="champs"
        options={{
          header: (props) => {
            return <DetailsHeader title={(props?.route?.params as any)?.title} />;
          },
        }}
      />
      <Stack.Screen
        name="bestStyles"
        options={{
          header: (props) => {
            return <DetailsHeader title={(props?.route?.params as any)?.title} />;
          },
        }}
      />

    </Stack>
  );
}
