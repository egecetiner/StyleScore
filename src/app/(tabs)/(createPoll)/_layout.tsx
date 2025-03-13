import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import Header from "@/components/Headers/BasicHeader";
import DetailsHeader from "@/components/Headers/DetailsHeader";

export default function CreatePollRouter() {
  const { t } = useTranslation();

  return (
    <Stack>
      <Stack.Screen
        name="createPoll"
        options={{
          header: () => {
            return <Header title={t("createPoll")} />;
          },
        }}
      />
      <Stack.Screen
        name="addContent"
        options={{
          header: (props) => {
            return <DetailsHeader title={props?.route?.params?.title} />;
          },
        }}
      />

      <Stack.Screen
        name="preview"
        options={{
          header: (props) => {
            return <DetailsHeader title={t("preview")} />;
          },
        }}
      />
    </Stack>
  );
}
