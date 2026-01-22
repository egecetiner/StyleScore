import { useState } from "react";
import { View, TextInput, TouchableOpacity, Text } from "react-native";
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
    errorColor?: string;
};

const PasswordField = ({
    control,
    styles,
    textColor,
    inputBackground,
    borderColor,
    buttonDisabledText,
    errorColor = "#E74C4C",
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
                render={({ field, fieldState }) => (
                    <View>
                        <TextInput
                            placeholder={"******"}
                            value={field.value}
                            autoCapitalize="none"
                            onChangeText={field.onChange}
                            style={[
                                styles.textInput,
                                styles.passwordInput,
                                {
                                    color: textColor,
                                    backgroundColor: inputBackground,
                                    borderColor: fieldState.error ? errorColor : borderColor,
                                    fontFamily: !isPasswordVisible ? "passworddotsregular" : "ibmplexsans-regular",
                                },
                            ]}
                        />
                        {fieldState.error && (
                            <Text style={[styles.errorText, { color: errorColor }]}>
                                {fieldState.error.message}
                            </Text>
                        )}
                    </View>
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
