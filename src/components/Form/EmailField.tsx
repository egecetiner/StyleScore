import React, { useMemo } from "react";
import { View, TextInput, Text } from "react-native";
import { Controller, Control } from "react-hook-form";

type Props = {
  control: Control<any>;
  styles: any;
  textColor: string;
  inputBackground: string;
  borderColor: string;
  errorColor?: string;
};

const EmailField = React.memo(({
  control,
  styles,
  textColor,
  inputBackground,
  borderColor,
  errorColor = "#E74C4C",
}: Props) => {
  return (
    <Controller
      control={control}
      name="email"
      render={({ field, fieldState }) => {
        const inputStyle = useMemo(() => [
          styles.textInput,
          {
            color: textColor,
            backgroundColor: inputBackground,
            borderColor: fieldState.error ? errorColor : borderColor,
          },
        ], [styles.textInput, textColor, inputBackground, borderColor, fieldState.error, errorColor]);

        return (
          <View>
            <TextInput
              keyboardType="email-address"
              textContentType="emailAddress"
              autoCapitalize="none"
              placeholder={"example@email.com"}
              value={field.value}
              onChangeText={(text) => field.onChange(text.toLowerCase())}
              style={inputStyle}
            />
            {fieldState.error && (
              <Text style={[styles.errorText, { color: errorColor }]}>
                {fieldState.error.message}
              </Text>
            )}
          </View>
        );
      }}
    />
  );
});

EmailField.displayName = "EmailField";

export default EmailField;
