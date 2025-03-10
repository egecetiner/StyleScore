import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import BasicHeader from "@/components/Headers/BasicHeader";

export default function FavoritesRouter() {
  const { t } = useTranslation();

  return (
    <Stack>
      <Stack.Screen
        name="favorites"
        options={{
          header: () => {
            return <BasicHeader title={t("favorites")} />;
          },
        }}
      />
      <Stack.Screen
        name="details"
        options={{
          header: ({ route }) => {
            return (
              <DetailsHeader
                pathname={route.name}
                title={route?.params?.title}
                hasFilter={true}
              />
            );
          },
        }}
      />
    </Stack>
  );
}
