import { View, TextInput, Text } from "react-native";
import { Controller, Control } from "react-hook-form";
import { useTranslation } from "react-i18next";

type Props = {
  control: Control<any>;
  styles: any;
  textColor: string;
  inputBackground: string;
  borderColor: string;
  errorColor?: string;
};

const EmailField = ({
  control,
  styles,
  textColor,
  inputBackground,
  borderColor,
  errorColor = "#E74C4C",
}: Props) => {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name="email"
      render={({ field, fieldState }) => (
        <View>
          <TextInput
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder={t("email")}
            value={field.value}
            onChangeText={field.onChange}
            style={[
              styles.textInput,
              {
                color: textColor,
                backgroundColor: inputBackground,
                borderColor: fieldState.error ? errorColor : borderColor,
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
  );
};

export default EmailField;
