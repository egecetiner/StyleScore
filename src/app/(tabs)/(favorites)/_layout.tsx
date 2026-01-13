import DetailsHeader from "@/components/Headers/DetailsHeader";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

export default function FavoritesRouter() {
  const { t } = useTranslation();
  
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
            return <DetailsHeader title={props?.route?.params?.title} />;
          },
        }}
      />
         <Stack.Screen
        name="champs"
         options={{
          header: (props) => {
            return <DetailsHeader title={props?.route?.params?.title} />;
          },
        }}
      />
         <Stack.Screen
        name="bestStyles"
        options={{
          header: (props) => {
            return <DetailsHeader title={props?.route?.params?.title} />;
          },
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
