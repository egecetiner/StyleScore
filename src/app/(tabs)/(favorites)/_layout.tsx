import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

export default function FavoritesRouter() {
  const { t } = useTranslation();

  return (
    <Stack>
      <Stack.Screen
        name="favorites"
        options={{
          headerShown: false
        }}
      />
    </Stack>
  );
}
