import { useThemeColor } from "@/hooks/useThemeColor";
import { AntDesign } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

export default function Messages() {
    const backgroundColor = useThemeColor("background");
    const buttonBackground = useThemeColor("buttonInsideInput");
    const inputBackground = useThemeColor("inputBackground");
    const borderColor = useThemeColor("borderColor");
    const textColor = useThemeColor("text");
      const [message, setMessage] = useState<string>("");
  return <View style={{ flex: 1, backgroundColor: backgroundColor }}>
   <View
            style={[
              styles.textInputContainer,
              { backgroundColor: inputBackground, borderColor: borderColor },
            ]}
          >
            <TextInput
              multiline
              placeholder={"Bir yorum yap"}
              onChangeText={setMessage}
              value={message}
              style={[
                styles.textInput,
                {
                  color: textColor,
                  backgroundColor: inputBackground,
                  borderColor: borderColor,
                },
              ]}
            />

            {message !== "" && (
              <View
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  borderRadius: 10,
                  backgroundColor: buttonBackground,
                  paddingLeft: 8,
                  paddingRight: 8,
                  height: 30,
                }}
              >
                <AntDesign name="arrowup" size={18} color={textColor} />
              </View>
            )}
          </View>
  </View>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  textInput: {
    paddingRight: 16,
    fontSize: 14,
    fontFamily: "Sen",
    flex: 1,
    alignSelf: "center",
    paddingVertical: "auto",
  },
  textInputContainer: {
    flexDirection: "row",
    marginBottom: 20,
    marginTop: 10,
    marginHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    display: "flex",
    alignItems: "flex-end",
    paddingRight: 8,
    paddingLeft: 16,
    paddingBottom: 8,
    paddingTop: 8,
    maxHeight: 100,
    minHeight: 48,
  },
});
