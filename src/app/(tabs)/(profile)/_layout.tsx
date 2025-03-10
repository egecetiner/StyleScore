import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import DetailsHeader from "@/components/Headers/DetailsHeader";
import BasicHeader from "@/components/Headers/BasicHeader";

export default function ProfileRouter() {
  const { t } = useTranslation();

  return (
    <Stack>
      <Stack.Screen
        name="profile"
        options={{
          header: () => {
            return <BasicHeader title={t("profile")} />;
          },
        }}
      />
      <Stack.Screen
        name="myPolls"
        options={{
          header: ({ route }) => {
            return (
              <DetailsHeader
                pathname={route.name}
                title={t("myPolls")}
                hasFilter={true}
              />
            );
          },
        }}
      />
      {/* <Stack.Screen name="changePassword" options={{
                header: (props) => {
                    return (
                        <DetailsHeaderNoFilter title="Change Password"/>
                    )
                },
            }} /> */}
      <Stack.Screen
        name="changeLanguage"
        options={{
          header: () => {
            return (
              <DetailsHeader hasFilter={true} title={t("changeLanguage")} />
            );
          },
        }}
      />
    </Stack>
  );
}
