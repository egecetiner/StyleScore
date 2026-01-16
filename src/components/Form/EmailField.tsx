import { TextInput } from "react-native";
import { Controller, Control } from "react-hook-form";
import { useTranslation } from "react-i18next";

type Props = {
  control: Control<any>;
  styles: any;
  textColor: string;
  inputBackground: string;
  borderColor: string;
};

const EmailField = ({
  control,
  styles,
  textColor,
  inputBackground,
  borderColor,
}: Props) => {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name="email"
      render={({ field }) => (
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
              borderColor,
            },
          ]}
        />
      )}
    />
  );
};

export default EmailField;
