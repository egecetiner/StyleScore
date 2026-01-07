import { TextInput } from "react-native";
import { Controller, Control } from "react-hook-form";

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
  return (
    <Controller
      control={control}
      name="email"
      render={({ field }) => (
        <TextInput
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="Email"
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
