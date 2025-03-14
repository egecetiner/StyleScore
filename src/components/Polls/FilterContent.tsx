import { View } from "react-native";
import GenericButton from "@/components/GenericButton";
import { useTranslation } from "react-i18next";
import {
  genderLabels,
  genderTypes,
  pollTitles,
  pollTypes,
} from "@/utils/constants/BasicConstants";
import { styles } from "./Polls.styles";
import FilterSection from "./FilterSection";
import { FilterContentProps } from "@/utils/types";
import { FC, useState } from "react";

const FilterContent: FC<FilterContentProps> = ({
  filters,
  toggleSelection,
  hasPollTypeFilter,
  hasPollbyGenderFilter,
}) => {
  const [openStates, setOpenStates] = useState({
    pollType: false,
    resultGender: false,
    pollGender: false,
  });
  const toggleState = (key: keyof typeof openStates) => {
    setOpenStates(
      (prev) =>
        Object.fromEntries(
          Object.keys(prev).map((k) => [k, k === key ? !prev[key] : false])
        ) as typeof openStates
    );
  };
  const titles = pollTitles();
  const genders = genderLabels();
  const { t } = useTranslation();

  return (
    <View style={styles.filterContainer}>
      <View style={styles.filterTop}>
        {hasPollTypeFilter ? (
          <FilterSection
            label={t("pollType")}
            isOpen={openStates.pollType}
            toggle={() => toggleState("pollType")}
            items={pollTypes}
            selectedItems={filters.pollTypes}
            toggleSelection={(item) => toggleSelection("pollTypes", item)}
            labels={titles}
            hasIcons={true}
          />
        ) : null}

        <FilterSection
          label={t("resultGender")}
          isOpen={openStates.resultGender}
          toggle={() => toggleState("resultGender")}
          items={genderTypes}
          selectedItems={filters.resultGender}
          toggleSelection={(item) => toggleSelection("resultGender", item)}
          labels={genders}
        />
        {hasPollbyGenderFilter ? (
          <FilterSection
            label={t("pollGender")}
            isOpen={openStates.pollGender}
            toggle={() => toggleState("pollGender")}
            items={genderTypes}
            selectedItems={filters.pollGender}
            toggleSelection={(item) => toggleSelection("pollGender", item)}
            labels={genders}
          />
        ) : null}
      </View>
      <GenericButton
        containerStyle={styles.buttonContainer}
        handlePress={() => {
          console.log("asd");
        }}
        text={t("filter")}
      />
    </View>
  );
};

export default FilterContent;
