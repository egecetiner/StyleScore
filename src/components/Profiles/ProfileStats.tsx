import { View, Text, StyleSheet, Pressable } from "react-native";

type StatItem = {
  value: number | string;
  label: string;
  onPress?: () => void;
};

type Props = {
  stats: StatItem[];
  textColor: string;
};

export default function ProfileStats({ stats, textColor }: Props) {
  return (
    <View style={styles.container}>
      {stats.map((item, index) => {
        const StatWrapper = item.onPress ? Pressable : View;
        return (
          <StatWrapper
            key={item.label}
            style={index !== 0 && styles.statItem}
            onPress={item.onPress}
            accessibilityRole={item.onPress ? "button" : "text"}
            accessibilityLabel={`${item.value} ${item.label}`}
          >
            <Text style={[styles.value, { color: textColor }]}>
              {item.value}
            </Text>
            <Text style={[styles.label, { color: textColor }]}>
              {item.label}
            </Text>
          </StatWrapper>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
  },

  statItem: {
    marginLeft: 24,
  },

  value: {
    fontFamily: "IBMPlexSansSemiBold",
    fontSize: 16,
  },

  label: {
    fontFamily: "IBMPlexSansRegular",
    fontSize: 16,
  },
});
