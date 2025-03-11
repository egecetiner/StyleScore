import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { Entypo } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import { styles } from "./Polls.styles";
import PollIcon from "./PollIcon";
import { PollType } from "@/utils/types";

interface SelectableListProps<T> {
  items: T[];
  selectedItems: T[];
  toggleSelection: (item: T) => void;
  label: any;
  hasIcons?: boolean;
}

export const SelectableList = <T,>({
  items,
  selectedItems,
  toggleSelection,
  label,
  hasIcons,
}: SelectableListProps<T>) => {
  const renderItem = useCallback(
    (item: T, index: number) => {
      const borderColor = useThemeColor("borderColor");
      const textColor = useThemeColor("text");
      const isSelected = selectedItems.includes(item);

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
                <PollIcon pollType={item as PollType} />
              </View>
            )}
            <Text style={[styles.text, { color: textColor }]}>{label[item]}</Text>
          </View>

          {isSelected && <Entypo name="check" size={20} color="black" />}
        </Pressable>
      );
    },
    [selectedItems]
  );

  return <>{items.map(renderItem)}</>;
};
