import { useState, useRef, useEffect } from "react";

import { singlePollData } from "@/utils/mockData";
import { BottomSheetType, Poll, PollType } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import CustomBottomSheet from "@/components/CustomBottomSheet";
import { genderTypes } from "@/utils/constants/basicConstants";

import PollItem from "@/components/Polls/PollItem";
import SettingsContent from "@/components/Polls/BottomSheetContents/SettingsContent";
import MessageContent from "@/components/Polls/BottomSheetContents/MessageContent";
import CommentContent from "@/components/Polls/BottomSheetContents/CommentContent";
import ResultHotOrNot from "@/components/Polls/BottomSheetContents/ResultContents/ResultHotOrNot";
import ResultBestPiece from "@/components/Polls/BottomSheetContents/ResultContents/ResultBestPiece";
import ResultRateIt from "@/components/Polls/BottomSheetContents/ResultContents/ResultRateIt";
import ResultCompetition from "@/components/Polls/BottomSheetContents/ResultContents/ResultCompetition";
import Header from "@/components/Headers/BasicHeader";
import { View } from "react-native";
import { router } from "expo-router";

export default function SinglePollComponent() {
    const backgroundColor = useThemeColor("background");

    const [bottomSheetType, setBottomSheetType] = useState("");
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


    const BottomSheetContent = () => {
        switch (bottomSheetType) {
            case BottomSheetType.PollSettings:
                return (
                    <SettingsContent
                        bottomSheetPollItem={bottomSheetPollItem}
                        handleDismiss={handleDismiss}
                    />
                );
            case BottomSheetType.Message:
                return (
                    <MessageContent
                        bottomSheetPollItem={bottomSheetPollItem}
                        handleDismiss={handleDismiss}
                        isVoted={bottomSheetPollItemIsVoted}
                    />
                );
            case BottomSheetType.Comment:
                return (
                    <CommentContent
                        bottomSheetPollItem={bottomSheetPollItem}
                        handleDismiss={handleDismiss}
                        isVoted={bottomSheetPollItemIsVoted}
                    />
                );
            case BottomSheetType.Result:
                switch (bottomSheetPollItem?.pollType) {
                    case PollType.HotOrNot:
                        return (
                            <ResultHotOrNot
                                item={bottomSheetPollItem}
                                isVoted={bottomSheetPollItemIsVoted}
                                handleDismiss={handleDismiss}
                                resultGender={genderTypes}
                            />
                        );
                    case PollType.BestPiece:
                        return (
                            <ResultBestPiece
                                item={bottomSheetPollItem}
                                isVoted={bottomSheetPollItemIsVoted}
                                handleDismiss={handleDismiss}
                                resultGender={genderTypes}
                            />
                        );

                    case PollType.RateIt:
                        return (
                            <ResultRateIt
                                item={bottomSheetPollItem}
                                isVoted={bottomSheetPollItemIsVoted}
                                handleDismiss={handleDismiss}
                                resultGender={genderTypes}
                            />
                        );
                    case PollType.Competition:
                        return (
                            <ResultCompetition
                                item={bottomSheetPollItem}
                                isVoted={bottomSheetPollItemIsVoted}
                                handleDismiss={handleDismiss}
                                resultGender={genderTypes}
                            />
                        );
                    default:
                        return null;
                }
        }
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


            <CustomBottomSheet
                ref={bottomSheetModalRef}
                containerStyle={{
                    paddingBottom: 30,
                    flexGrow: 1,
                }}
                onDismiss={handleDismiss}
            >
                <BottomSheetContent />
            </CustomBottomSheet>
        </GestureHandlerRootView>
    );
}
