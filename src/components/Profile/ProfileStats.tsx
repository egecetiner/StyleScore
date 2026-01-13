import { View, Text, StyleSheet } from "react-native";

type StatItem = {
  value: number | string;
  label: string;
};

type Props = {
  stats: StatItem[];
  textColor: string;
};

export default function ProfileStats({ stats, textColor }: Props) {
  return (
    <View style={styles.container}>
      {stats.map((item, index) => (
        <View key={item.label} style={index !== 0 && styles.statItem}>
          <Text style={[styles.value, { color: textColor }]}>
            {item.value}
          </Text>
          <Text style={[styles.label, { color: textColor }]}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
