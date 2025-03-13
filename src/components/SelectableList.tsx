import { useCallback } from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { Entypo } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import PollIcon from "./Polls/PollIcon";
import { PollType, SelectableListProps } from "@/utils/types";

export const SelectableList = <T,>({
  items,
  selectedItems,
  toggleSelection,
  label,
  hasIcons,
}: SelectableListProps<T>) => {
  const renderItem = useCallback(
    (item: any, index: number) => {
      const borderColor = useThemeColor("borderColor");
      const textColor = useThemeColor("text");
      //selectedItems undefined değilse multi bu component
      const isSelected = selectedItems && selectedItems.includes(item);

      return (
        <Pressable
          onPress={() => toggleSelection(item)}
          key={index}
          style={[
            styles.itemContainer,
            index !== items.length - 1 && [
              styles.borderBottom,
              { borderBottomColor: borderColor },
            ],
          ]}
        >
          <View style={styles.row}>
            {hasIcons && (
              <View style={styles.iconContainer}>
                <PollIcon pollType={item as PollType} size={20} />
              </View>
            )}
            <Text style={[styles.text, { color: textColor }]}>
              {item.label ? item.label : label[item]}
            </Text>
          </View>

          {isSelected && <Entypo name="check" size={20} color="black" />}
        </Pressable>
      );
    },
    [selectedItems]
  );

  return <>{items.map(renderItem)}</>;
};

const styles = StyleSheet.create({
  itemContainer: {
    marginLeft: 32,
    marginRight: 32,
    paddingBottom: 15,
    paddingTop: 15,
    display: "flex",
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
    fontFamily: "IBMPlexSansRegular",
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
});
