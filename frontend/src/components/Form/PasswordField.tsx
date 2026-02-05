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

// Turkish characters mapping to ASCII equivalents for font masking
const turkishCharMap: Record<string, string> = {
    'ö': 'o', 'Ö': 'O',
    'ü': 'u', 'Ü': 'U',
    'ş': 's', 'Ş': 'S',
    'ğ': 'g', 'Ğ': 'G',
    'ı': 'i', 'İ': 'I',
    'ç': 'c', 'Ç': 'C',
};

// Convert Turkish characters to ASCII for visual masking (font compatibility)
const normalizeForMasking = (text: string): string => {
    return text.split('').map(char => turkishCharMap[char] || char).join('');
};

// Only allow standard ASCII characters and Turkish letters in passwords
// This filters out symbols like ₺, €, £ that the masking font doesn't support
const sanitizePassword = (text: string): string => {
    // Allow: a-z, A-Z, 0-9, common symbols, and Turkish letters
    return text.replace(/[^a-zA-Z0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~öÖüÜşŞğĞıİçÇ ]/g, '');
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
                            value={!isPasswordVisible ? normalizeForMasking(field.value || '') : field.value}
                            autoCapitalize="none"
                            onChangeText={(text) => field.onChange(sanitizePassword(text))}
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
