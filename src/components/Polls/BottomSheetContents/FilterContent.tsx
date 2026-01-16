import { View } from "react-native";
import GenericButton from "@/components/GenericButton";
import { useTranslation } from "react-i18next";
import {
  useGenderLabels,
  genderTypes,
  usePollTitles,
  pollTypes,
} from "@/utils/constants/basicConstants";
import { styles } from "../Polls.styles";
import FilterSection from "./FilterSection";
import { FilterContentProps, Genders, PollType } from "@/utils/types";
import { FC, useState } from "react";
import { BottomSheetView } from "@gorhom/bottom-sheet";

const FilterContent: FC<FilterContentProps> = ({
  filters,
  onPressButton
}) => {
  const titles = usePollTitles();
  const genders = useGenderLabels();
  const { t } = useTranslation();
  const [tempFilters, setTempFilters] = useState(() => ({
    pollTypes: !!filters?.pollTypes ? filters?.pollTypes : pollTypes,
    pollGender: !!filters?.pollGender ? filters?.pollGender : genderTypes,
    resultGender: !!filters?.resultGender ? filters?.resultGender : genderTypes,
  }));
  const [openStates, setOpenStates] = useState({
    pollType: false,
    resultGender: false,
    pollGender: false,
  });

  const toggleSelection = (
    key: keyof typeof tempFilters,
    value: PollType & Genders
  ) => {
    setTempFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((item) => item !== value)
        : [...prev[key], value],
    }));
  };

  const toggleState = (key: keyof typeof openStates) => {
    setOpenStates(
      (prev) =>
        Object.fromEntries(
          Object.keys(prev).map((k) => [k, k === key ? !prev[key] : false])
        ) as typeof openStates
    );
  };

  return (
    <BottomSheetView>
      <View>
        <FilterSection
          label={t("pollType")}
          isOpen={openStates.pollType}
          toggle={() => toggleState("pollType")}
          items={pollTypes}
          selectedItems={tempFilters.pollTypes}
          toggleSelection={(item) => toggleSelection("pollTypes", item)}
          labels={titles}
          hasPollIcons={true}
        />

        <FilterSection
          label={t("resultGender")}
          isOpen={openStates.resultGender}
          toggle={() => toggleState("resultGender")}
          items={genderTypes}
          selectedItems={tempFilters.resultGender}
          toggleSelection={(item) => toggleSelection("resultGender", item)}
          labels={genders}
          hasGenderIcons={true}
        />
        <FilterSection
          label={t("pollGender")}
          isOpen={openStates.pollGender}
          toggle={() => toggleState("pollGender")}
          items={genderTypes}
          selectedItems={tempFilters.pollGender}
          toggleSelection={(item) => toggleSelection("pollGender", item)}
          labels={genders}
          hasGenderIcons={true}
        />
      </View>
      <GenericButton
        containerStyle={styles.buttonContainer}
        handlePress={() => onPressButton(tempFilters)}
        text={t("filter")}
      />
    </BottomSheetView>
  );
};

export default FilterContent;
