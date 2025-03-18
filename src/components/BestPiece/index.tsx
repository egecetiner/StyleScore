import TitleContainer from "@/components/TitleContainer";
import { BestPieceProps, PollType } from "@/utils/types";
import { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Animated,
  Dimensions,
  Platform,
  Text,
  Pressable,
} from "react-native";
import { styles } from "./BestPiece.styles";
import PollChoice from "./PollChoice";
import { updatePosition } from "@/utils/scripts/updatePosition";
import * as Haptics from "expo-haptics";
import MediaContainer from "@/components/MediaContainer";
import { useThemeColor } from "@/hooks/useThemeColor";
import { voteNumberBestPiece } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import {
  openComment,
  openMessage,
  openPollSettings,
  openResults,
} from "@/utils/scripts/openBottomSheet";
import { usePathname } from "expo-router";
import CommentIcon from "@/assets/icons/comment.svg";
import SendMessage from "@/assets/icons/send-message.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";

const BestPiece = ({
  item,
  isVisible,
  isVoteRequired,
  openBottomSheet,
  resultGender,
}: BestPieceProps) => {
  const { width } = Dimensions.get("window");
  const borderColor = useThemeColor("borderColor");
  const text = useThemeColor("text");
  const { t } = useTranslation();
  const componentWidth = useMemo(() => (width - 48) / 2, [width]);
  const pollChoiceCount = item.medias.length;
  const [voteData, setVoteData] = useState(() => ({
    percentages: Array(pollChoiceCount).fill("0"),
    positions: Array(pollChoiceCount).fill(componentWidth),
  }));

  const [isVoted, setIsVoted] = useState(false);
  const pathname = usePathname();
  const positionAnims = useMemo(
    () =>
      new Array(pollChoiceCount)
        .fill(null)
        .map(() => new Animated.Value(componentWidth)),
    [componentWidth, pollChoiceCount]
  );

  useEffect(() => {
    voteData.positions.forEach((position, index) => {
      updatePosition(position, positionAnims[index]);
    });
  }, [voteData.positions, positionAnims]);

  useEffect(() => {
    if (!isVoteRequired || isVoted) {
      setIsVoted(true);
      calculateVotes(resultGender);
    }
  }, [isVoteRequired, resultGender]);

  const calculateVotes = useCallback(
    (gender: string[]) => {
      const pollChoiceCount = item.medias.length;
      const allKeys = ["first", "second", "third", "fourth"];
      const relevantKeys = allKeys.slice(0, pollChoiceCount);

      const totals = new Array(pollChoiceCount).fill(0);

      if (gender.length === 4) {
        for (let i = 0; i < pollChoiceCount; i++) {
          const key = relevantKeys[i] as keyof Omit<typeof item.votes, "all">;
          if (item.votes[key].all === 0) {
            totals[i] = 0;
          } else {
            // @ts-ignore: Unreachable code error
            totals[i] = item.votes[key].all / item.votes.all;
          }
        }
      } else {
        for (let i = 0; i < pollChoiceCount; i++) {
          const key = relevantKeys[i];
          gender.forEach((genderType) => {
            // @ts-ignore: Unreachable code error
            const voteCount = item.votes[key]?.[genderType] ?? 0;
            if (voteCount > 0) {
              totals[i] += voteCount / item.votes.all;
            }
          });
        }
      }

      const percentages = totals.map((total) => (total * 100).toFixed(0));
      const positions = totals.map(
        (total) => componentWidth - componentWidth * total
      );
      setVoteData({ percentages, positions });
    },
    [item.votes, componentWidth, resultGender]
  );

  const handleVote = useCallback(() => {
    if (Platform.OS === "ios" ) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsVoted(true);
    calculateVotes(resultGender);
  }, [calculateVotes]);

  const renderPollChoice = useCallback(
    (index: number) => (
      <PollChoice
        index={index}
        key={index}
        percentage={voteData.percentages[index]}
        positionAnim={positionAnims[index]}
        text={`${t("media")}#${index + 1}`}
        isVoted={isVoted}
        handleVote={handleVote}
        style={[
          { width: componentWidth },
          index % 2 === 0
            ? styles.pollChoiceContainerLeft
            : styles.pollChoiceContainerRight,
        ]}
      />
    ),
    [voteData.percentages, positionAnims, isVoted, handleVote, componentWidth]
  );

  const chunkedIndices = useMemo(() => {
    const indices = [...Array(pollChoiceCount).keys()];
    const chunks: number[][] = [];
    for (let i = 0; i < indices.length; i += 2) {
      chunks.push(indices.slice(i, i + 2));
    }
    return chunks;
  }, [pollChoiceCount]);

  return (
    <View style={{ borderColor }}>
      <TitleContainer
        title={item.title}
        pollType={PollType.BestPiece}
        openPollSettings={() =>
          openPollSettings(openBottomSheet, item, isVoted)
        }
      />
      <MediaContainer isVisible={isVisible} medias={item.medias} />
      {chunkedIndices.map((chunk, chunkIndex) => (
        <View
          key={chunkIndex}
          style={[
            styles.choiceContainer,
            chunkIndex === 0
              ? styles.choiceContainerTop
              : styles.choiceContainerBottom,
          ]}
        >
          {chunk.map(renderPollChoice)}
        </View>
      ))}

      <View style={styles.actionContainer}>
        <Pressable
          style={styles.iconButton}
          onPress={() => openResults(openBottomSheet, item, isVoted)}
        >
          <ResponsesIcon width={20} height={20} color={text} />
          <Text style={[styles.voteNumber, { color: text }]}>
            {isVoted ? voteNumberBestPiece(item, resultGender) + 1: voteNumberBestPiece(item, resultGender) }
          </Text>
        </Pressable>
        <Pressable
          style={styles.iconButtonWithMargin}
          onPress={() => openComment(openBottomSheet, item, isVoted)}
        >
          <CommentIcon width={20} height={20} color={text} />
          <Text style={[styles.voteNumber, { color: text }]}>
            {voteNumberBestPiece(item, resultGender)}
          </Text>
        </Pressable>

        {pathname === "/myPolls" ? null : (
          <Pressable
            style={styles.iconButtonWithMargin}
            onPress={() => openMessage(openBottomSheet, item, isVoted)}
          >
            <SendMessage width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {t("message")}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

export default BestPiece;
