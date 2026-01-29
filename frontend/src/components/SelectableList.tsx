import { useCallback, memo } from "react";
import { Text, View, StyleSheet, TouchableOpacity } from "react-native";
import { Entypo } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollIcon from "./Polls/PollIcon";
import { PollType, SelectableListProps } from "@/utils/types";
import { genderIcons } from "@/utils/constants/basicConstants";

export const SelectableList = memo(<T,>({
  items,
  selectedItems,
  toggleSelection,
  label,
  hasPollIcons,
  hasGenderIcons,
  containerStyle,
}: SelectableListProps<T>) => {
  const borderColor = useThemeColor("borderColor");
  const textColor = useThemeColor("text");

  const renderItem = useCallback(
    (item: any, index: number) => {
      //selectedItems undefined değilse multi bu component
      const isSelected =
        selectedItems &&
        (item.value
          ? selectedItems.some(
            (selectedItem: any) => selectedItem.value === item.value
          )
          : selectedItems.some((selectedItem: any) => selectedItem === item));
      const IconComponent = genderIcons[item as keyof typeof genderIcons];
      const GenericIconComponent = item?.icon;
      return (
        <TouchableOpacity
          activeOpacity={1}
          onPress={() =>
            toggleSelection ? toggleSelection(item) : item.onPress(item)
          }
          key={index}
          style={[
            styles.itemContainer,
            index !== items.length - 1 && [
              styles.borderBottom,
              { borderBottomColor: borderColor },
            ],
            containerStyle,
          ]}
        >
          <View style={styles.row}>
            {hasPollIcons && (
              <View style={styles.iconContainer}>
                <PollIcon pollType={item as PollType} size={20} />
              </View>
            )}
            {hasGenderIcons && (
              <View style={styles.iconContainer}>
                {IconComponent && <IconComponent width={20} height={20} />}
              </View>
            )}
            {item?.icon && (
              <View style={styles.iconContainer}>
                <GenericIconComponent width={20} height={20} color={item?.iconColor} />
              </View>
            )}
            <Text style={[styles.text, { color: textColor }]}>
              {item?.label ? item.label : label[item]}
            </Text>
          </View>

          {isSelected && <Entypo name="check" size={20} color="black" />}
        </TouchableOpacity>
      );
    },
    [selectedItems, items, toggleSelection, borderColor, textColor, label, hasPollIcons, hasGenderIcons, containerStyle]
  );

  return <>{items.map(renderItem)}</>;
});

SelectableList.displayName = "SelectableList";

const styles = StyleSheet.create({
  itemContainer: {
    marginLeft: 32,
    marginRight: 32,
    paddingBottom: 15,
    paddingTop: 15,
    height: 50,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  iconContainer: {
    marginRight: 16,
  },
  row: {
    flexDirection: "row",
  },
  text: {
    fontSize: 16,
    lineHeight: 20,
    fontFamily: "ibmplexsans-regular",
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
});
