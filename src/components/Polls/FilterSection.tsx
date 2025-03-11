import { TouchableOpacity, Text } from "react-native";
import { SelectableList } from "./SelectableList";
import ArrowDown from "@/assets/icons/arrow-down.svg";
import ArrowUp from "@/assets/icons/arrow-up.svg";
import { useThemeColor } from "@/hooks/useThemeColor";
import { styles } from "./Polls.styles";
import { FC } from "react";
import { FilterSectionProps } from "@/utils/types";

const FilterSection: FC<FilterSectionProps> = ({
  label,
  isOpen,
  toggle,
  items,
  selectedItems,
  toggleSelection,
  labels,
  hasIcons = false,
}) => {
  const textColor = useThemeColor("text");
  const containerStyle = [
    styles.filterSectionContainer,
    {
      marginTop: hasIcons ? 0 : 20,
    },
  ];
  return (
    <>
      <TouchableOpacity onPress={toggle} style={containerStyle}>
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
        {isOpen ? (
          <ArrowUp color={textColor} />
        ) : (
          <ArrowDown color={textColor} />
        )}
      </TouchableOpacity>

      {isOpen && (
        <SelectableList
          items={items}
          selectedItems={selectedItems}
          toggleSelection={toggleSelection}
          label={labels}
          hasIcons={hasIcons}
        />
      )}
    </>
  );
};

export default FilterSection;
