import { TabIconTypes } from "@/utils/types";

const TabIcon = ({ color, isDarkMode, ActiveIcon, InactiveIcon, DarkIcon, textColor }: TabIconTypes) => {
    if (color === "black") {
        if (isDarkMode && DarkIcon) {
            return <DarkIcon />
        } else {
            return <ActiveIcon color={textColor} />
        }
    }
    return <InactiveIcon color={textColor} />;
};

export default TabIcon
