import OtherProfileComponent from "@/components/Profiles/OtherProfile";
import { useLocalSearchParams } from "expo-router";

const OtherProfile = () => {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <OtherProfileComponent userId={id} />
  );
};

export default OtherProfile;