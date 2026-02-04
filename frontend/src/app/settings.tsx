import React, { Suspense, lazy } from "react";
import { LoadingFallback } from "@/components/LoadingFallback";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import DetailsHeader from "@/components/Headers/DetailsHeader";

const SettingsComponent = lazy(() => import("@/components/Settings"));

const Settings = () => {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen
        options={{
          header: () => <DetailsHeader title={t("detailsSettings")} />,
        }}
      />
      <Suspense fallback={<LoadingFallback />}>
        <SettingsComponent />
      </Suspense>
    </>
  );
};

export default Settings;
