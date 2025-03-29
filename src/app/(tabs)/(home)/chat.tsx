import { useThemeColor } from "@/hooks/useThemeColor";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { userData } from "@/utils/mockData";
import { genderIcons } from "@/utils/constants/BasicConstants";
import { router } from "expo-router";

export default function Chat() {
  const backgroundColor = useThemeColor("background");
  const borderColor = useThemeColor("borderColor");
  const textColor = useThemeColor("text");

  const renderItem = ({ item }: { item: (typeof userData.chats)[0] }) => {
    const IconComponent = genderIcons[item.gender as keyof typeof genderIcons];

    return (
      <TouchableOpacity
        onPress={() => {
          router.push({
            pathname: "/(tabs)/(home)/messages",
            params: {
              id: 1123123,
              username: "e.akbudak",
              userId: 1231234,
              name: "ege akbudak",
              gender: "men",
            },
          });
        }}
        style={styles.itemContainer}
      >
        <View style={styles.itemContent}>
          {IconComponent && <IconComponent width={14} height={14} />}
          <Text
            style={[
              styles.username,
              { color: textColor, fontFamily: item.isRead ? "Sen" : "SenBold" },
            ]}
          >
            {item.username}
          </Text>
        </View>

        <Text
          style={[
            styles.lastMessage,
            { color: textColor, fontFamily: item.isRead ? "Sen" : "SenBold" },
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {item.lastMessage}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <FlatList
        ItemSeparatorComponent={() => (
          <View style={[styles.divider, { backgroundColor: borderColor }]} />
        )}
        data={userData.chats}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        ListFooterComponent={() => (
          <View style={[styles.footer, { backgroundColor: borderColor }]} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  divider: {
    height: 1,
    width: "100%",
    marginLeft: 16
  },
  footer:  {
    height: 1,
    width: "100%",
  },
  itemContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  itemContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  username: {
    fontSize: 16,
    marginLeft: 6,
  },
  lastMessage: {
    fontSize: 14,
    marginTop: 2,
  },
});
