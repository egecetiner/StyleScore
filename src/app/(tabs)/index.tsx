import {
  StyleSheet,
  View,
  FlatList,
  ViewToken,
  Text,
  TouchableOpacity,
} from "react-native";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import ProgressBar from "@/components/ProgressBar";
import HotOrNot from "@/components/HotOrNot";
import BestPiece from "@/components/BestPiece";
import RateIt from "@/components/RateIt";
import Competition from "@/components/Competition";
import { pollData } from "@/utils/mockData";
import { PollType, Poll, Genders } from "@/utils/types";
import { useThemeColor } from "@/hooks/useThemeColor";
import { usePathname } from "expo-router";
import { useAppContext } from "@/context/AppContext";
import {
  GestureHandlerRootView,
  Pressable,
} from "react-native-gesture-handler";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import GenericButton from "@/components/GenericButton";
import ArrowDown from "@/assets/icons/arrow-down.svg";
import ArrowUp from "@/assets/icons/arrow-up.svg";
import {
  genderLabels,
  genderTypes,
  pollTitles,
  pollTypes,
} from "@/utils/constants/BasicConstants";
import BestPieceIcon from "@/assets/icons/best-piece-add.svg";
import HotOrNotIcon from "@/assets/icons/hot-or-not.svg";
import TopRatedIcon from "@/assets/icons/rate-it-add.svg";
import CompetitionIcon from "@/assets/icons/competition-add.svg";
import Entypo from '@expo/vector-icons/Entypo';
import { useTranslation } from "react-i18next";

export default function Polls() {
  const [visibleItemIds, setVisibleItemIds] = useState<number[]>([]);
    const { t } = useTranslation();
  const backgroundColor = useThemeColor("background");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const borderColor = useThemeColor("borderColor");
  const textColor = useThemeColor("text");
  const pathname = usePathname();
  const { openFilters, setOpenFilters } = useAppContext();
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const snapPoints = useMemo(() => [520, 520], []);
  const [openStates, setOpenStates] = useState({
    pollType: false,
    resultGender: false,
    pollGender: false,
  });
  const [selectedPollTypes, setSelectedPollTypes] = useState<string[]>([]);
  const [selectedPollGender, setSelectedPollGender] = useState<string[]>([]);
  const [selectedResultGender, setSelectedResultGender] = useState<string[]>(
    []
  );
  const titles = pollTitles();
  const genders = genderLabels();

  useEffect(() => {
    if (openFilters === "index") {
      bottomSheetModalRef.current?.present();
    }
  }, [openFilters]);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;
  const toggleState = (key: keyof typeof openStates) => {
    setOpenStates(
      (prev) =>
        Object.fromEntries(
          Object.keys(prev).map((k) => [k, k === key ? !prev[key] : false])
        ) as typeof openStates
    );
  };
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<ViewToken> }) => {
      const currentlyVisibleIds = viewableItems.map((viewableItem) => {
        return viewableItem.item.id;
      });
      setVisibleItemIds(currentlyVisibleIds);
    }
  ).current;
  const renderPollItem = useCallback(
    ({ item }: { item: Poll }) => {
      const isVisible = visibleItemIds.includes(item.id) && pathname === "/";

      switch (item.pollType) {
        case PollType.HotOrNot:
          return (
            <HotOrNot item={item} isVisible={isVisible} isVoteRequired={true} />
          );
        case PollType.BestPiece:
          return (
            <BestPiece
              item={item}
              isVisible={isVisible}
              isVoteRequired={true}
            />
          );
        case PollType.RateIt:
          return <RateIt item={item} isVisible={isVisible} />;
        case PollType.Competition:
          return <Competition item={item} isVisible={isVisible} />;
        default:
          return null;
      }
    },
    [visibleItemIds, pathname]
  );

  const toggleSelectionPollType = (pollType: string) => {
    setSelectedPollTypes((prev) =>
      prev.includes(pollType)
        ? prev.filter((item) => item !== pollType)
        : [...prev, pollType]
    );
  };

  const toggleSelectionPollGender = (gender: Genders) => {
    setSelectedPollGender((prev) =>
      prev.includes(gender)
        ? prev.filter((item) => item !== gender)
        : [...prev, gender]
    );
  };

  const toggleSelectionResultGender = (gender: Genders) => {
    setSelectedResultGender((prev) =>
      prev.includes(gender)
        ? prev.filter((item) => item !== gender)
        : [...prev, gender]
    );
  };

  const memoizedPollData = useMemo(() => pollData as Poll[], []);

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    []
  );

  const PollIcon: React.FC<{ pollType: PollType }> = ({ pollType }) => {
    switch (pollType) {
      case PollType.HotOrNot:
        return <HotOrNotIcon width={20} height={20} color={textColor} />;
      case PollType.BestPiece:
        return <BestPieceIcon width={20} height={20} color={textColor} />;
      case PollType.RateIt:
        return <TopRatedIcon width={20} height={20} color={textColor} />;
      case PollType.Competition:
        return <CompetitionIcon width={20} height={20} color={textColor} />;
      default:
        return null;
    }
  };

  // render
  const renderPollGenderItem = useCallback(
    (gender: Genders, index: number) => {
      const isSelected = selectedPollGender.includes(gender);
      return (
        <Pressable
          onPress={() => toggleSelectionPollGender(gender)}
          key={index}
          style={[
            styles.itemContainer,
            index !== genderTypes.length - 1 && {
              borderBottomWidth: 1,
              borderBottomColor: borderColor,
            }
          ]}
        >
          <Text style={{ color: textColor, fontSize: 16,   lineHeight: 20,fontFamily: "IBMPlexSansRegular", }}>
            {genders[gender]}
          </Text>
          {isSelected ? <Entypo name="check" size={20} color="black" /> : null}
        </Pressable>
      );
    },
    [selectedPollGender]
  );
  const renderResultGenderItem = useCallback(
    (gender: Genders, index: number) => {
      const isSelected = selectedResultGender.includes(gender);
      return (
        <Pressable
          onPress={() => toggleSelectionResultGender(gender)}
          key={index}
          style={[
            styles.itemContainer,
            index !== genderTypes.length - 1 && {
              borderBottomWidth: 1,
              borderBottomColor: borderColor,
            }
          ]}
        >
          <Text style={{ color: textColor, fontSize: 16,   lineHeight: 20,fontFamily: "IBMPlexSansRegular", }}>
            {genders[gender]}
          </Text>
          {isSelected ? <Entypo name="check" size={20} color="black" /> : null}
        </Pressable>
      );
    },
    [selectedResultGender]
  );

  const renderPollTypes = useCallback(
    (pollType: PollType, index: number) => {
      const isSelected = selectedPollTypes.includes(pollType);

      return (
        <Pressable
          onPress={() => toggleSelectionPollType(pollType)}
          key={index}
          style={[
            styles.itemContainer,
            index !== pollTypes.length - 1 && {
              borderBottomWidth: 1,
              borderBottomColor: borderColor,
            }
          ]}
        >
          <View style={{flexDirection: "row"}}>
          <PollIcon pollType={pollType} />
          <Text
            style={{
              color: textColor,
              fontSize: 16,
              marginLeft: 16,
              lineHeight: 20,
              fontFamily: "IBMPlexSansRegular",
            }}
          >
            {titles[pollType]}
          </Text>
          </View>
          {isSelected ? <Entypo name="check" size={20} color="black" /> : null}
        </Pressable>
      );
    },
    [selectedPollTypes]
  );

  const BottomSheetContent = () => {
    return (
      <View
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexGrow: 1,
        }}
      >
        <View style={{ height: 360 }}>
          <TouchableOpacity
            onPress={() => toggleState("pollType")}
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              marginRight: 24,
            }}
          >
            <Text style={[styles.label, { color: textColor }]}>{t("pollType")}</Text>
            {openStates.pollType ? (
              <ArrowUp color={textColor} />
            ) : (
              <ArrowDown color={textColor} />
            )}
          </TouchableOpacity>

          {openStates.pollType ? <>{pollTypes.map(renderPollTypes)}</> : null}

          <TouchableOpacity
            onPress={() => toggleState("resultGender")}
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              marginRight: 24,
              marginTop: 20,
            }}
          >
            <Text style={[styles.label, { color: textColor }]}>
              {t("resultGender")}
            </Text>
            {openStates.resultGender ? (
              <ArrowUp color={textColor} />
            ) : (
              <ArrowDown color={textColor} />
            )}
          </TouchableOpacity>
          {openStates.resultGender ? (
            <>{genderTypes.map(renderResultGenderItem)}</>
          ) : null}

          <TouchableOpacity
            onPress={() => toggleState("pollGender")}
            style={{
              display: "flex",
              flexDirection: "row",
              justifyContent: "space-between",
              marginRight: 24,
              marginTop: 20,
            }}
          >
            <Text style={[styles.label, { color: textColor }]}>
              {t("surveyGender")}
            </Text>
            {openStates.pollGender ? (
              <ArrowUp color={textColor} />
            ) : (
              <ArrowDown color={textColor} />
            )}
          </TouchableOpacity>

          {openStates.pollGender ? (
            <>{genderTypes.map(renderPollGenderItem)}</>
          ) : null}
        </View>
        <GenericButton
          containerStyle={styles.buttonContainer}
          handlePress={() => {
            console.log("asd");
          }}
          text={"Filtrele"}
        />
      </View>
    );
  };

  return (
    <GestureHandlerRootView
      style={[styles.container, { backgroundColor: backgroundColor }]}
    >
      <FlatList
        ListHeaderComponent={<ProgressBar />}
        showsVerticalScrollIndicator={false}
        data={memoizedPollData}
        renderItem={renderPollItem}
        keyExtractor={(item) => item.id.toString()}
        disableScrollViewPanResponder={true}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />

      <BottomSheetModal
        backdropComponent={renderBackdrop}
        ref={bottomSheetModalRef}
        index={0}
        onDismiss={() => {
          setOpenFilters("");
          setOpenStates({
            pollType: false,
            resultGender: false,
            pollGender: false,
          });
        }}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backgroundStyle={{ backgroundColor: bottomSheetBackground }}
        enableContentPanningGesture={true}
        enablePanDownToClose={true}
      >
        <BottomSheetView
          style={[
            styles.contentContainer,
            { backgroundColor: bottomSheetBackground },
          ]}
        >
          <BottomSheetContent />
        </BottomSheetView>
      </BottomSheetModal>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    marginTop: 20,
    paddingBottom: 30,
    flexGrow: 1,
  },
  label: {
    fontFamily: "SenBold",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
  },
  itemContainer: {
    marginLeft: 32,
    marginRight: 32,
    paddingBottom: 15,
    paddingTop: 15,
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  buttonContainer: {
    marginTop: 10,
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
});
