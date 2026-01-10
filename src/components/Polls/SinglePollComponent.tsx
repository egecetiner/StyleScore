import { useState, useRef, useEffect } from "react";

import { singlePollData } from "@/utils/mockData";
import { BottomSheetType, Genders, Poll } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { genderTypes, pollTypes } from "@/utils/constants/basicConstants";

import PollItem from "@/components/Polls/PollItem";
import Header from "@/components/Headers/BasicHeader";
import { View } from "react-native";
import { router } from "expo-router";
import { PollsBottomSheetContent } from "./BottomSheetContents";

export default function SinglePollComponent() {
    const backgroundColor = useThemeColor("background");

    const [bottomSheetType, setBottomSheetType] = useState<BottomSheetType | "">("");
    const [bottomSheetPollItem, setBottomSheetPollItem] = useState<
        Poll | undefined
    >(undefined);
    const [bottomSheetPollItemIsVoted, setBottomSheetPollItemIsVoted] =
        useState<boolean>(false);
    const bottomSheetModalRef = useRef<BottomSheetModal>(null);

    useEffect(() => {
        if (bottomSheetType !== "") {
            bottomSheetModalRef.current?.present();
        }
    }, [bottomSheetType]);

    const openBottomSheet = (
        pollItem: Poll,
        bottomSheetType: BottomSheetType,
        isVoted: boolean
    ) => {
        setBottomSheetType(bottomSheetType);
        setBottomSheetPollItem(pollItem);
        setBottomSheetPollItemIsVoted(isVoted);
    };


    const handleDismiss = () => {
        setBottomSheetType("");
        setBottomSheetPollItem(undefined);
        bottomSheetModalRef.current?.dismiss();
    };

    return (
        <GestureHandlerRootView style={{ flex: 1, backgroundColor }}>

            <Header
                title={"Anket"}
                onPressBack={() => {
                    router.back()
                }}
            />

            <View style={{ flex: 1 }}>
                <PollItem
                    visibleItemIds={[singlePollData.id]}
                    item={singlePollData}
                    isVoteRequired={false}
                    openBottomSheet={openBottomSheet}
                    resultGender={genderTypes}
                />
            </View>

            {bottomSheetType && (
                <CustomBottomSheet
                    ref={bottomSheetModalRef}
                    containerStyle={{
                        paddingBottom: 30,
                        flexGrow: 1,
                    }}
                    onDismiss={handleDismiss}
                >
                    <PollsBottomSheetContent
                        bottomSheetType={bottomSheetType}
                        bottomSheetPollItem={bottomSheetPollItem}
                        bottomSheetPollItemIsVoted={bottomSheetPollItemIsVoted}
                        filtersResultGender={genderTypes}
                        handleDismiss={handleDismiss}
                    />
                </CustomBottomSheet>
            )}



        </GestureHandlerRootView>
    );
}
