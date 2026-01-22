import TitleContainer from "@/components/TitleContainer";
import { BestPieceProps, PollType } from "@/utils/types";
import { useState, useEffect, useMemo, useCallback, memo } from "react";
import {
  View,
  Animated,
  Dimensions,
  Platform,
  Text,
  TouchableOpacity,
} from "react-native";
import { styles } from "./BestPiece.styles";
import PollChoice from "./PollChoice";
import { updatePosition } from "@/utils/scripts/updatePosition";
import * as Haptics from "expo-haptics";
import MediaContainer from "@/components/MediaContainer";
import { StylistPointsAnimation } from "@/components/StylistPointsAnimation";

import { useAppContext } from "@/context/AppContext";
import { voteNumberBestPiece } from "@/utils/scripts/voteNumber";
import { useTranslation } from "react-i18next";
import {
  openComment,
  openPollSettings,
  openResults,
} from "@/utils/scripts/openBottomSheet";
import CommentIcon from "@/assets/icons/comment.svg";
import GoProfileIcon from "@/assets/icons/go-profile.svg";
import ResponsesIcon from "@/assets/icons/responses.svg";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { truncateName } from "@/utils/scripts/basicScripts";
import { usePostHog } from "posthog-react-native";

const { width } = Dimensions.get("window");

const BestPiece = memo(
  ({
    item,
    isVisible,
    isVoteRequired,
    openBottomSheet,
    resultGender,
    colors,
  }: BestPieceProps) => {
    const { borderColor, text } = colors;
    const { t } = useTranslation();
    const { incrementVoteCount, voteCount } = useAppContext();
    const [pointsEarned, setPointsEarned] = useState(0); // State for dynamic points
    const componentWidth = useMemo(() => (width - 48) / 2, []);
    const pollChoiceCount = item.medias.length;
    const [voteData, setVoteData] = useState(() => ({
      percentages: Array(pollChoiceCount).fill("0"),
      positions: Array(pollChoiceCount).fill(componentWidth),
    }));

    const posthog = usePostHog();

    const [isVoted, setIsVoted] = useState(false);
    const [showPointsAnimation, setShowPointsAnimation] = useState(false);
    const positionAnims = useMemo(
      () =>
        new Array(pollChoiceCount)
          .fill(null)
          .map(() => new Animated.Value(componentWidth)),
      [componentWidth, pollChoiceCount]
    );

    useEffect(() => {
      if (!isVoteRequired) {
        positionAnims.forEach((anim, index) => {
          anim.setValue(voteData.positions[index]);
        });
        return;
      }
      voteData.positions.forEach((position, index) => {
        updatePosition(position, positionAnims[index]);
      });
      return () => {
        positionAnims.forEach((anim) => anim.stopAnimation());
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [voteData.positions, positionAnims]);

    useEffect(() => {
      if (item.votedChoice) {
        // Daha önce oy verilmişse
        setIsVoted(true);
        calculateVotes(resultGender);
      } else if (!isVoteRequired) {
        // Oy zorunlu değilse
        setIsVoted(true);
        calculateVotes(resultGender);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item.votedChoice, isVoteRequired, resultGender]);

    const calculateVotes = useCallback(
      (gender: string[]) => {
        const pollChoiceCount = item.medias.length;
        const allKeys = ["first", "second", "third", "fourth"];
        const relevantKeys = allKeys.slice(0, pollChoiceCount);

        const totals = new Array(pollChoiceCount).fill(0);
        let selectedGenderTotalVotes = 0;

        // Seçili cinsiyetlerin toplam oy sayısını hesapla
        gender.forEach((genderType: string) => {
          selectedGenderTotalVotes += (Object.values(item.votes) as any[])
            .slice(1) // "all" key'ini atlıyoruz
            .reduce((acc: number, vote: any) => acc + (vote[genderType] ?? 0), 0);
        });

        if (selectedGenderTotalVotes === 0) {
          setVoteData({
            percentages: new Array(pollChoiceCount).fill("0"),
            positions: new Array(pollChoiceCount).fill(componentWidth),
          });
          return;
        }

        // Seçili cinsiyetlerin oy dağılımını hesapla
        for (let i = 0; i < pollChoiceCount; i++) {
          const key = relevantKeys[i];
          gender.forEach((genderType: string) => {
            totals[i] += (item.votes as any)[key]?.[genderType] ?? 0;
          });
        }

        // Yüzdeleri hesapla
        const percentages = totals.map((total) =>
          ((total / selectedGenderTotalVotes) * 100).toFixed(0)
        );

        // Çubuk pozisyonlarını hesapla
        const positions = totals.map(
          (total) =>
            componentWidth - componentWidth * (total / selectedGenderTotalVotes)
        );

        setVoteData({ percentages, positions });
      },
      [item.votes, componentWidth, resultGender]
    );

    const checkMajorityAndShowAnimation = useCallback((votedIndex: number) => {
      // Calculate current percentages to determine majority
      const pollChoiceCount = item.medias.length;
      const allKeys = ["first", "second", "third", "fourth"];
      const relevantKeys = allKeys.slice(0, pollChoiceCount);

      const totals = new Array(pollChoiceCount).fill(0);
      let selectedGenderTotalVotes = 0;

      resultGender.forEach((genderType: string) => {
        selectedGenderTotalVotes += (Object.values(item.votes) as any[])
          .slice(1)
          .reduce((acc: number, vote: any) => acc + (vote[genderType] ?? 0), 0);
      });

      if (selectedGenderTotalVotes === 0) return;

      for (let i = 0; i < pollChoiceCount; i++) {
        const key = relevantKeys[i];
        resultGender.forEach((genderType: string) => {
          totals[i] += (item.votes as any)[key]?.[genderType] ?? 0;
        });
      }

      // Find the highest voted choice
      const maxVotes = Math.max(...totals);
      const majorityIndex = totals.indexOf(maxVotes);

      // Show animation if user voted on the majority choice
      if (votedIndex === majorityIndex && maxVotes > 0) {
        let points = item.medias.length;
        // Double points if user is on their 10th vote
        if (voteCount === 10) {
          points *= 2;
        }
        setPointsEarned(points);
        setShowPointsAnimation(true);
      }
    }, [item.votes, item.medias.length, resultGender, voteCount]);

    const handleVote = useCallback((index?: number) => {
      if (Platform.OS === "ios" && !isVoted) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      if (!isVoted) {
        incrementVoteCount();
        // Check majority before marking as voted
        // For BestPiece, we use the voted index to check for majority
        if (index !== undefined) {
          checkMajorityAndShowAnimation(index);

          posthog?.capture("vote_casted", {
            poll_id: item.id,
            poll_type: PollType.BestPiece,
            voted_item_id: item.medias[index]?.uri,
            value: index,
          });
        }
        // @ts-ignore
        item.votedChoice = item.medias;
      }
      setIsVoted(true);
      calculateVotes(resultGender);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [calculateVotes, checkMajorityAndShowAnimation]);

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
          votedChoice={item.votedChoice}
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
      <View style={[styles.container, { borderColor }]}>
        <TitleContainer
          title={item.title}
          pollType={PollType.BestPiece}
          openPollSettings={() =>
            openPollSettings(posthog, openBottomSheet, item, isVoted)
          }
        />
        <MediaContainer isVisible={isVisible} medias={item.medias} />
        {showPointsAnimation && (
          <StylistPointsAnimation
            points={pointsEarned}
            onComplete={() => setShowPointsAnimation(false)}
          />
        )}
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
          <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButton}
            onPress={() => openResults(posthog, openBottomSheet, item, isVoted)}
          >
            <ResponsesIcon width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {voteNumberBestPiece(item, resultGender)}
            </Text>
          </TouchableOpacity>
          {item.commentsAllowed && <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButtonWithMargin}
            onPress={() => openComment(posthog, openBottomSheet, item, isVoted)}
          >
            <CommentIcon width={20} height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {item.comments?.length ?? 0}
            </Text>
          </TouchableOpacity>}


          <TouchableOpacity
            activeOpacity={1}
            style={styles.iconButtonWithMargin}
            onPress={() => router.navigate({
              pathname: routerPathnames.otherProfile,
              params: {
                id: 1123123
              }
            })}
          >
            <GoProfileIcon height={20} color={text} />
            <Text style={[styles.voteNumber, { color: text }]}>
              {truncateName("Egectnrasdasdasdasdasdasdasdasdas", 7)}
            </Text>
          </TouchableOpacity>

        </View>
      </View>
    );
  }
);

export default BestPiece;
