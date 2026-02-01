import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { SelectableList } from "../../SelectableList";
import DeletePollIcon from "@/assets/icons/delete-poll.svg";
import BlockUserIcon from "@/assets/icons/block.svg";
import ReportPollIcon from "@/assets/icons/report.svg";
import UserIcon from "@/assets/icons/user-alt.svg";
import UserShieldIcon from "@/assets/icons/user-shield.svg";
import { BottomSheetSettingsType, Poll, PollType } from "@/utils/types";
import { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../GenericButton";
import ThanksIcon from "@/assets/icons/thanks-staff.svg";
import { useTranslation } from "react-i18next";
import { BottomSheetView } from "@gorhom/bottom-sheet";
import BackIcon from "@/assets/icons/back.svg";
import CopyIcon from "@/assets/icons/copy.svg";
import { useReportItems } from "@/utils/constants/basicConstants";
import * as Clipboard from "expo-clipboard";
import { Entypo, MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuthContext } from "@/context/AuthContext";
import { useDeletePoll, useUpdatePoll } from "@/api/queries/usePollQueries";
import { useBlockUser, useUnblockUser, useBlockStatus } from "@/api/queries/useBlockQueries";
import { useSubmitReport } from "@/api/queries/useReportQueries";
import { ReportTargetType } from "@/api/client";
import { router } from "expo-router";
import { useToast } from "@/context/ToastContext";
import { routerPathnames } from "@/utils/constants/routes";
import { useInvalidateFeed } from "@/api/queries/useFeedQueries";
import { useSocket } from "@/context/SocketContext";

enum SettingsStep {
  Main,
  Report,
  Thanks,
  BlockConfirm,
}

const SettingsContent = ({
  handleDismiss,
  type,
  commentItem,
  messageItem,
  conversationId,
  pollItem: initialPollItem,
  onDelete,
  onPollUpdate,
  userId,
  chatPartnerId,
  isBlocked,
}: {
  handleDismiss?: any;
  commentItem?: any
  messageItem?: any
  conversationId?: string
  pollItem?: Poll
  type: BottomSheetSettingsType
  onDelete?: (id: string) => void
  onPollUpdate?: (updatedPoll: Poll) => void
  userId?: string
  chatPartnerId?: string
  isBlocked?: boolean
}) => {
  const { t } = useTranslation();
  const { userData } = useAuthContext();
  const reportItems = useReportItems();
  const [step, setStep] = useState(SettingsStep.Main);
  const [selectedReasons, setSelectedReasons] = useState([]);
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("inputBackground");
  const borderColor = useThemeColor("borderColor");
  const { showToast } = useToast();
  const { invalidateDiscoverFeed } = useInvalidateFeed();
  const { deleteMessage } = useSocket();

  // Keep local copy of poll to update immediately when settings change
  const [pollItem, setPollItem] = useState<Poll | undefined>(initialPollItem);

  const deletePollMutation = useDeletePoll();
  const updatePollMutation = useUpdatePoll();
  const blockMutation = useBlockUser();
  const unblockMutation = useUnblockUser();
  const reportMutation = useSubmitReport();

  // Check if the poll creator is blocked (for Poll type settings)
  const pollCreatorId = type === BottomSheetSettingsType.Poll ? pollItem?.creatorId : undefined;
  const { data: isPollCreatorBlocked } = useBlockStatus(pollCreatorId);

  // Store target user ID for block confirmation
  const [blockTargetUserId, setBlockTargetUserId] = useState<string | undefined>(undefined);

  // Determine target type and ID for reports based on context
  const getReportTarget = (): { targetType: ReportTargetType; targetId: string } | null => {
    switch (type) {
      case BottomSheetSettingsType.Profile:
        if (userId) return { targetType: 'USER', targetId: userId };
        break;
      case BottomSheetSettingsType.Poll:
        if (pollItem?.id) return { targetType: 'POLL', targetId: String(pollItem.id) };
        break;
      case BottomSheetSettingsType.Comment:
        if (commentItem?.id) return { targetType: 'COMMENT', targetId: commentItem.id };
        break;
      case BottomSheetSettingsType.Message:
        if (messageItem?.id) return { targetType: 'MESSAGE', targetId: messageItem.id };
        break;
    }
    return null;
  };

  // Handle report submission
  const handleSubmitReport = () => {
    const target = getReportTarget();
    if (!target || selectedReasons.length === 0) {
      setStep(SettingsStep.Thanks);
      return;
    }

    const reasonValues = selectedReasons.map((r: any) => r.value);

    reportMutation.mutate(
      {
        targetType: target.targetType,
        targetId: target.targetId,
        reasons: reasonValues,
      },
      {
        onSuccess: () => {
          setStep(SettingsStep.Thanks);
        },
        onError: (error) => {
          console.error('Failed to submit report:', error);
          // Still show thanks screen even if submission fails
          setStep(SettingsStep.Thanks);
        },
      }
    );
  };

  // Helper function to handle block user action
  const handleBlockUser = (targetUserId: string | undefined) => {
    if (!targetUserId || targetUserId === "undefined" || targetUserId === "null") return;
    setBlockTargetUserId(targetUserId);
    setStep(SettingsStep.BlockConfirm);
  };

  // Helper function to handle unblock user action (no confirmation needed)
  const handleUnblockUser = (targetUserId: string | undefined) => {
    if (!targetUserId || targetUserId === "undefined" || targetUserId === "null") return;
    unblockMutation.mutate(targetUserId, {
      onSuccess: () => {
        handleDismiss?.();
      },
      onError: () => {
        handleDismiss?.();
        showToast(t("profileNotFound"), { variant: "error" });
        invalidateDiscoverFeed();
        router.replace(routerPathnames.home);
      },
    });
  };

  // Execute block action
  const executeBlock = () => {
    if (!blockTargetUserId) return;
    blockMutation.mutate(blockTargetUserId, {
      onSuccess: () => {
        handleDismiss?.();
        // Navigate to home after blocking - don't use back() as it could return to blocked profile
        if (type === BottomSheetSettingsType.Profile) {
          invalidateDiscoverFeed();
          router.replace(routerPathnames.home);
        }
      },
      onError: () => {
        handleDismiss?.();
        showToast(t("profileNotFound"), { variant: "error" });
        invalidateDiscoverFeed();
        router.replace(routerPathnames.home);
      },
    });
  };

  const toggleSelection = (item: any) => {
    setSelectedReasons((prev: any) =>
      prev.some((reason: any) => reason.value === item.value)
        ? prev.filter((reason: any) => reason.value !== item.value)
        : [...prev, item]
    );
  };
  const isMyMessage = messageItem?.senderId === userData?.id;

  const messageSettingsItems = [
    {
      label: t("copyMessage"),
      icon: CopyIcon,
      onPress: async () => {
        await Clipboard.setStringAsync(messageItem.content || messageItem.text || "");
        handleDismiss?.();
        showToast(t("copied"), { variant: "info" });
      },
    }
  ];

  if (isMyMessage) {
    messageSettingsItems.push({
      label: t("deleteMessage"),
      icon: DeletePollIcon,
      onPress: async () => {
        if (messageItem?.id) {
          const success = await deleteMessage(messageItem.id);
          if (success) {
            handleDismiss?.();
          }
        }
      },
    });
  } else {
    messageSettingsItems.push({
      label: t("reportMessage"),
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    });
  }

  const chatSettingsItems = [
    {
      label: t("deleteConversation"),
      icon: DeletePollIcon,
      onPress: () => {
        if (onDelete && conversationId) {
          onDelete(conversationId);
        }
      },
    },
    {
      label: t("blockUser"),
      icon: BlockUserIcon,
      iconColor: "#C02F2F",
      onPress: () => handleBlockUser(chatPartnerId),
    },
  ];


  const profileSettingsItems = [
    {
      label: t("reportUser"),
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: isBlocked ? t("unblock") : t("blockUser"),
      icon: BlockUserIcon,
      iconColor: isBlocked ? textColor : "#C02F2F",
      onPress: () => isBlocked ? handleUnblockUser(userId) : handleBlockUser(userId),
    },
  ];

  const commentSettingsItems = [
    {
      label: t("reportComment"),
      icon: ReportPollIcon,
      onPress: () => setStep(SettingsStep.Report),
    },
    {
      label: t("blockUser"),
      icon: BlockUserIcon,
      iconColor: "#C02F2F",
      onPress: () => handleBlockUser(commentItem?.commentorId),
    },
  ];

  if (type === BottomSheetSettingsType.Comment && commentItem?.commentorId === userData?.id) {
    commentSettingsItems.splice(0, commentSettingsItems.length); // Clear report/block options
    commentSettingsItems.push({
      label: t("deleteComment"),
      icon: DeletePollIcon,
      onPress: () => {
        if (onDelete && commentItem?.id) {
          onDelete(commentItem.id);
        }
      },
    });
  }

  // For competition polls, compute userMedia from current pollItem state
  const competitionPoll = pollItem as any;
  const userMedia = pollItem?.pollType === PollType.Competition
    ? competitionPoll?.medias?.find((media: any) => media.userId === userData?.id)
    : null;
  const isProfileAllowed = userMedia?.goProfileAllowed ?? true;

  // Build poll settings items dynamically based on ownership and poll type
  const buildPollSettingsItems = () => {
    if (!pollItem) {
      // Default fallback - report/block (other's poll)
      return [
        {
          label: t("reportPoll"),
          icon: ReportPollIcon,
          onPress: () => setStep(SettingsStep.Report),
        },
        {
          label: t("blockUser"),
          icon: BlockUserIcon,
          iconColor: "#C02F2F",
          onPress: () => pollItem?.creatorId && handleBlockUser(pollItem.creatorId),
        },
      ];
    }

    const isOwnPoll = pollItem.creatorId === userData?.id;
    const isCompetition = pollItem.pollType === PollType.Competition;
    const isParticipant = isCompetition && !!userMedia;

    // Scenario 1: Own non-competition poll
    if (isOwnPoll && !isCompetition) {
      return [
        {
          label: t("deletePoll"),
          icon: DeletePollIcon,
          onPress: () => {
            deletePollMutation.mutate(String(pollItem.id), {
              onSuccess: () => handleDismiss?.(),
            });
          },
        },
        {
          label: pollItem.commentsAllowed ? t("closeComments") : t("openComments"),
          icon: (props: any) => (
            <MaterialCommunityIcons
              name={pollItem.commentsAllowed ? "comment-off-outline" : "comment-outline"}
              size={props.width || 24}
              color={textColor}
            />
          ),
          onPress: () => {
            const newValue = !pollItem.commentsAllowed;
            const updatedPoll = { ...pollItem, commentsAllowed: newValue };
            setPollItem(updatedPoll);
            onPollUpdate?.(updatedPoll);
            updatePollMutation.mutate({
              pollId: String(pollItem.id),
              data: { commentsAllowed: newValue }
            }, {
              onSuccess: () => handleDismiss?.(),
            });
          },
        },
        {
          label: pollItem.goProfileAllowed ? t("closeProfile") : t("openProfile"),
          icon: (props: any) => {
            if (pollItem.goProfileAllowed) {
              return <UserShieldIcon width={20} height={20} color={textColor} />;
            }
            return <UserIcon width={20} height={20} color={textColor} />;
          },
          onPress: () => {
            const newValue = !pollItem.goProfileAllowed;
            const updatedPoll = { ...pollItem, goProfileAllowed: newValue };
            setPollItem(updatedPoll);
            onPollUpdate?.(updatedPoll);
            updatePollMutation.mutate({
              pollId: String(pollItem.id),
              data: { goProfileAllowed: newValue }
            }, {
              onSuccess: () => handleDismiss?.(),
            });
          },
        },
      ];
    }

    // Scenario 2: Competition poll where user is a participant
    if (isCompetition && isParticipant) {
      return [{
        label: t("leaveCompetition"),
        icon: DeletePollIcon,
        onPress: () => {
          deletePollMutation.mutate(String(pollItem.id), {
            onSuccess: () => handleDismiss?.(),
          });
        },
      },
      {
        label: isProfileAllowed ? t("closeProfile") : t("openProfile"),
        icon: (props: any) => {
          if (isProfileAllowed) {
            return <UserShieldIcon width={20} height={20} color={textColor} />;
          }
          return <UserIcon width={20} height={20} color={textColor} />;
        },
        onPress: () => {
          const newValue = !isProfileAllowed;

          // Update local pollItem state
          const updatedPoll = {
            ...pollItem,
            medias: pollItem.medias?.map((m: any) =>
              m.userId === userData?.id
                ? { ...m, goProfileAllowed: newValue }
                : m
            ),
          } as Poll;
          setPollItem(updatedPoll);
          onPollUpdate?.(updatedPoll);

          updatePollMutation.mutate({
            pollId: String(pollItem.id),
            data: { goProfileAllowed: newValue },
            userId: userData?.id,
          }, {
            onSuccess: () => handleDismiss?.(),
          });
        },
      }, {
        label: t("reportPoll"),
        icon: ReportPollIcon,
        onPress: () => setStep(SettingsStep.Report),
      }
      ];
    }

    // Scenario 3: Other's non-competition poll
    if (!isOwnPoll && !isCompetition) {
      return [
        {
          label: t("reportPoll"),
          icon: ReportPollIcon,
          onPress: () => setStep(SettingsStep.Report),
        },
        {
          label: isPollCreatorBlocked ? t("unblock") : t("blockUser"),
          icon: BlockUserIcon,
          iconColor: isPollCreatorBlocked ? textColor : "#C02F2F",
          onPress: () => isPollCreatorBlocked ? handleUnblockUser(pollItem.creatorId) : handleBlockUser(pollItem.creatorId),
        },
      ];
    }

    // Scenario 4: Competition poll where user is NOT a participant
    if (isCompetition && !isParticipant) {
      return [
        {
          label: t("reportPoll"),
          icon: ReportPollIcon,
          onPress: () => setStep(SettingsStep.Report),
        },
      ];
    }

    // Default fallback
    return [
      {
        label: t("reportPoll"),
        icon: ReportPollIcon,
        onPress: () => setStep(SettingsStep.Report),
      },
    ];
  };

  const pollSettingsItems = buildPollSettingsItems();

  let items;

  switch (type) {
    case BottomSheetSettingsType.Message:
      items = messageSettingsItems;
      break;

    case BottomSheetSettingsType.Comment:
      items = commentSettingsItems;
      break;

    case BottomSheetSettingsType.Chat:
      items = chatSettingsItems;
      break;

    case BottomSheetSettingsType.Profile:
      items = profileSettingsItems;
      break;

    case BottomSheetSettingsType.Poll:
    default:
      items = pollSettingsItems;
  }
  return (
    <BottomSheetView>
      {step === SettingsStep.Main && (
        <View style={styles.settingsContainer}>
          <SelectableList items={items} />
        </View>
      )}

      {step === SettingsStep.Report && (
        <>
          <View style={styles.headerContainer}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setStep(SettingsStep.Main)}
              style={styles.backButton}
            >
              <BackIcon color={textColor} width={20} height={20} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginRight: 65 }}>
              <Text style={[styles.headerText, { color: textColor }]}>
                {t("reportReason")}
              </Text>
            </View>

          </View>

          <SelectableList
            toggleSelection={toggleSelection}
            selectedItems={selectedReasons}
            items={reportItems}
          />
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={handleSubmitReport}
            text={t("report")}
            disabled={reportMutation.isPending}
            loading={reportMutation.isPending}
          />
        </>
      )}

      {step === SettingsStep.Thanks && (
        <>
          <Text style={[styles.headerText, { color: textColor }]}>
            {t("thanksTitle")}
          </Text>
          <View style={styles.iconContainer}>
            <ThanksIcon width={150} height={150} />
          </View>
          <Text style={[styles.infoText, { color: textColor }]}>
            {t("thanksMessage")}
          </Text>
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={handleDismiss}
            text={t("okay")}
          />
        </>
      )}
      {step === SettingsStep.BlockConfirm && (
        <>
          <View style={styles.headerContainer}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setStep(SettingsStep.Main)}
              style={styles.backButton}
            >
              <BackIcon color={textColor} width={20} height={20} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginRight: 65 }}>
              <Text style={[styles.headerText, { color: textColor }]}>
                {t("blockUser")}
              </Text>
            </View>
          </View>

          <Text style={[styles.infoText, { color: textColor }]}>
            {t("blockUserConfirmation")}
          </Text>

          <View style={styles.blockButtonsContainer}>
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: inputBackground, borderColor, borderWidth: 1 }]}
              onPress={() => setStep(SettingsStep.Main)}
              activeOpacity={0.8}
            >
              <Text style={[styles.cancelButtonText, { color: textColor }]}>
                {t("cancel")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.blockButton, blockMutation.isPending && styles.blockButtonDisabled]}
              onPress={executeBlock}
              activeOpacity={0.8}
              disabled={blockMutation.isPending}
            >
              {blockMutation.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.blockButtonText}>
                  {t("block")}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </BottomSheetView>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row"
  },
  backButton: {
    width: 70,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    paddingLeft: 10,
  },
  headerText: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: "sen-bold",
    fontSize: 20,
    marginHorizontal: 24,
    marginBottom: 10,
  },
  buttonContainer: {
    marginHorizontal: 24,
    height: 48,
    borderRadius: 10,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 20,
  },
  iconContainer: {
    alignSelf: "center",
  },
  infoText: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: "sen-regular",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
  },
  settingsContainer: {
    marginBottom: 20,
  },
  commentText: {
    fontFamily: "sen-regular",
    fontSize: 14,
  },
  commentor: {
    marginLeft: 6,
    fontFamily: "sen-bold",
    fontSize: 14,
  },
  blockButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 24,
    marginTop: 20,
    marginBottom: 20,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButtonText: {
    fontFamily: "sen-bold",
    fontSize: 16,
  },
  blockButton: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E74C4C",
    opacity: 0.8
  },
  blockButtonDisabled: {
    opacity: 0.5,
  },
  blockButtonText: {
    fontFamily: "sen-bold",
    fontSize: 16,
    color: "#FFFFFF",
  },
});

export default SettingsContent;
