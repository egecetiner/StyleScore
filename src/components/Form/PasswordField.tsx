import { useState } from "react";
import { View, TextInput, TouchableOpacity } from "react-native";
import { Controller, Control, useWatch } from "react-hook-form";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

type Props = {
    control: Control<any>;
    styles: any;
    textColor: string;
    inputBackground: string;
    borderColor: string;
    buttonDisabledText: string;
};

const PasswordField = ({
    control,
    styles,
    textColor,
    inputBackground,
    borderColor,
    buttonDisabledText,
}: Props) => {
    const { t } = useTranslation();
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    const passwordValue = useWatch({
        control,
        name: "password",
    });

    return (
        <View>
            <Controller
                control={control}
                name="password"
                render={({ field }) => (
                    <TextInput
                        placeholder={t("password")}
                        value={field.value}
                        onChangeText={field.onChange}
                        secureTextEntry={!isPasswordVisible}
                        style={[
                            styles.textInput,
                            styles.passwordInput,
                            {
                                color: textColor,
                                backgroundColor: inputBackground,
                                borderColor,
                            },
                        ]}
                    />
                )}
            />

            {passwordValue !== "" && (
                <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setIsPasswordVisible((p) => !p)}
                >
                    <Ionicons
                        name={isPasswordVisible ? "eye-off" : "eye"}
                        size={20}
                        color={buttonDisabledText}
                    />
                </TouchableOpacity>
            )}
        </View>
    );
};

export default PasswordField;
