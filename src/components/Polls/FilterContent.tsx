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
import { FC, useEffect } from "react";
import { BottomSheetView } from "@gorhom/bottom-sheet";

const FilterContent: FC<FilterContentProps> = ({
  filters,
  toggleSelection,
  hasPollTypeFilter,
  hasPollbyGenderFilter,
  toggleState,
  openStates,
}) => {
  const titles = pollTitles();
  const genders = genderLabels();
  const { t } = useTranslation();

  return (
    <BottomSheetView>
      <View>
        {hasPollTypeFilter ? (
          <FilterSection
            label={t("pollType")}
            isOpen={openStates.pollType}
            toggle={() => toggleState("pollType")}
            items={pollTypes}
            selectedItems={filters.pollTypes}
            toggleSelection={(item) => toggleSelection("pollTypes", item)}
            labels={titles}
            hasPollIcons={true}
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
          hasGenderIcons={true}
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
            hasGenderIcons={true}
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
    </BottomSheetView>
  );
};

export default FilterContent;
