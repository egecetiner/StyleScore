import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
  Image,
  Keyboard,
  Animated,
} from "react-native";
import { BottomSheetSettingsType, CommentItem, Poll } from "@/utils/types";
import { useCallback, useEffect, useRef, useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import GenericButton from "../../GenericButton";
import { useTranslation } from "react-i18next";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { AntDesign, Entypo } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import SettingsContent from "./SettingsContent";
import { formatRank } from "@/utils/scripts/basicScripts";
import { router } from "expo-router";
import { routerPathnames } from "@/utils/constants/routes";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React from "react";

import { usePollComments, useCreateComment, transformCommentResponse, useDeleteComment, useToggleCommentLike, queryKeys } from "@/api/queries";
import { ActivityIndicator, FlatList } from "react-native";
import { useAuthContext } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useQueryClient } from "@tanstack/react-query";

import BlankProfile from "@/assets/images/blank-profile.webp";

/** Flicker-free avatar: shows blank-profile immediately, real photo fades in smoothly once loaded */
const Avatar = React.memo(({ uri, size = 32 }: { uri?: string | null; size?: number }) => {
  const [failed, setFailed] = React.useState(false);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const borderRadius = size / 2;

  // Convert existing DiceBear SVG URLs to PNG for React Native compatibility
  const resolvedUri = React.useMemo(() => {
    if (!uri) return null;
    if (uri.includes('dicebear.com') && uri.includes('/svg')) {
      return uri.replace('/svg', '/png');
    }
    return uri;
  }, [uri]);

  const showImage = !!resolvedUri && !failed;

  const handleLoad = React.useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // Reset animation when URI changes
  React.useEffect(() => {
    fadeAnim.setValue(0);
    setFailed(false);
  }, [uri]);

  return (
    <View style={{ width: size, height: size, borderRadius, overflow: "hidden" }}>
      {/* Blank profile always rendered underneath as placeholder */}
      <Image
        source={BlankProfile}
        style={{ width: size, height: size, borderRadius, position: "absolute" }}
      />
      {/* Real photo overlays on top with smooth fade-in */}
      {showImage && (
        <Animated.Image
          source={{ uri: resolvedUri! }}
          style={{ width: size, height: size, borderRadius, opacity: fadeAnim, position: "absolute" }}
          onLoad={handleLoad}
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
});

const CommentContent = ({
  bottomSheetPollItem,
  handleDismiss,
  isVoted,
}: {
  bottomSheetPollItem: Poll | undefined;
  handleDismiss: any;
  isVoted: boolean;
}) => {
  const { t } = useTranslation();
  const [comment, setComment] = useState<string>("");
  const [commentSettings, setCommentSettings] = useState<CommentItem | undefined>(undefined);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const textColor = useThemeColor("text");
  const inputBackground = useThemeColor("bottomSheetInputBackground");
  const borderColor = useThemeColor("borderColor");
  const buttonBackground = useThemeColor("buttonInsideInput");
  const starSelected = useThemeColor("starSelected");
  const lightText = useThemeColor("buttonDisabledText");
  const bottomSheetBackground = useThemeColor("bottomSheetBackground");
  const commentRef = useRef<BottomSheetModal>(null);
  const listRef = useRef<any>(null);
  const insets = useSafeAreaInsets();
  const { userData } = useAuthContext();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  // Fetch comments
  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = usePollComments(bottomSheetPollItem?.id?.toString());

  // Flatten comments from pages
  const comments = data?.pages.flatMap(page => page.data.map(transformCommentResponse)) || [];

  // Prefetch avatar images so they appear instantly from cache
  useEffect(() => {
    if (!comments.length) return;
    const urls = comments
      .map(c => c.commentorAvatar?.uri)
      .filter((u): u is string => !!u);
    // Also prefetch current user's avatar
    if (userData?.avatarUrl) urls.push(userData.avatarUrl);
    // Deduplicate
    const unique = [...new Set(urls)];
    unique.forEach(url => Image.prefetch(url).catch(() => { }));
  }, [data]); // re-run when new pages load

  // Create comment mutation
  const createCommentMutation = useCreateComment(bottomSheetPollItem?.id?.toString() || "");

  const handleSendComment = async () => {
    if (!comment.trim() || !bottomSheetPollItem?.id) return;

    const commentText = comment.trim();

    // First: clear input and dismiss keyboard BEFORE mutation
    // This allows bottom sheet to resize before content changes
    setComment("");
    Keyboard.dismiss();

    try {
      if (Platform.OS === "ios") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      await createCommentMutation.mutateAsync(commentText);

      // Scroll to top to show the new comment
      setTimeout(() => {
        listRef.current?.scrollToOffset({ offset: 0 });
      }, 200);

    } catch (error: any) {
      console.error("Failed to post comment:", error);
      const errorMessage = error?.message || '';
      // Check if poll not found or user is blocked (poll creator blocked current user)
      if (errorMessage.includes('Poll not found') || errorMessage.includes('not found') || errorMessage.includes('blocked')) {
        showToast(t('noPollsFound'), { variant: 'error' });
        // Remove poll from all caches without refetching
        const pollId = bottomSheetPollItem?.id?.toString();
        if (pollId) {
          const removePollFromCache = (oldData: any) => {
            if (!oldData?.pages) return oldData;
            return {
              ...oldData,
              pages: oldData.pages.map((page: any) => ({
                ...page,
                data: page.data.filter((poll: any) => poll.id?.toString() !== pollId),
              })),
            };
          };
          // Remove from feed
          queryClient.setQueriesData({ queryKey: queryKeys.polls.feed() }, removePollFromCache);
          // Remove from user polls
          queryClient.setQueriesData({ queryKey: ['polls', 'user'] }, removePollFromCache);
          // Remove from voted polls
          queryClient.setQueriesData({ queryKey: ['polls', 'voted'] }, removePollFromCache);
        }
        handleDismiss();
      } else {
        showToast(t('failedToPostComment'));
      }
    }
  };


  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setIsKeyboardVisible(true)
    );
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setIsKeyboardVisible(false)
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);
  // Like comment mutation
  const toggleLikeMutation = useToggleCommentLike(bottomSheetPollItem?.id?.toString() || "");

  const toggleComment = async (id: number | string, isLiked: boolean) => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    try {
      await toggleLikeMutation.mutateAsync({ commentId: id.toString(), isLiked });
    } catch (error) {
      console.error("Failed to toggle like:", error);
    }
  };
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

  const handleDismissReport = () => {
    setCommentSettings(undefined);
    commentRef.current?.dismiss();
  };

  const commentsRenderItem = ({ item }: { item: CommentItem }) => {

    const goToProfile = async () => {
      // Prevent navigation if clicking on own profile
      if (item.commentorId === userData?.id) return;

      router.navigate({
        pathname: routerPathnames.otherProfile,
        params: { id: item.commentorId },
      });
      handleDismiss()
    };

    return (
      <TouchableOpacity
        activeOpacity={1}
        onLongPress={() => {
          if (Platform.OS === "ios") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          setCommentSettings(item);
          commentRef.current?.present();
        }}
        style={[styles.commentItem, { backgroundColor: inputBackground }]}
      >
        {/* Profile Photo */}
        <TouchableOpacity onPress={goToProfile}>
          <View style={[styles.avatarContainer, { borderColor }]}>
            <Avatar
              uri={item.commentorAvatar?.uri}
              size={32}
            />
          </View>
        </TouchableOpacity>

        {/* Comment Content */}
        <View style={styles.commentContent}>
          <View style={styles.commentHeader}>
            <TouchableOpacity onPress={goToProfile}>
              <Text style={[styles.commentor, { color: textColor }]}>
                {item.commentorUsername}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.commentText, { color: textColor }]}>
            {item.comment}
          </Text>
        </View>

        {/* Like Button */}
        {/* Like Button */}
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => toggleComment(item.id, !!item.isLiked)}
          style={styles.likeButton}
        >
          {item.isLiked ? (
            <Entypo name="star" size={16} color={starSelected} />
          ) : (
            <Entypo name="star-outlined" size={16} color={textColor} />
          )}
          {item.likeCount > 0 && (
            <Text style={[styles.lightText, { color: lightText }]}>
              {formatRank(item.likeCount)}
            </Text>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  // Delete comment mutation
  const deleteCommentMutation = useDeleteComment(bottomSheetPollItem?.id?.toString() || "");

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteCommentMutation.mutateAsync(commentId);
      handleDismissReport(); // Close the settings sheet
      // Toast or feedback could go here
    } catch (error) {
      console.error("Failed to delete comment:", error);
    }
  };

  return (
    <BottomSheetView>
      <View style={[styles.headerContainer, { borderColor }]}>
        <Text style={[styles.headerText, { color: textColor }]}>{t("comments")}</Text>
      </View>
      {isVoted ? (
        <View>
          {isLoading && comments.length === 0 ? (
            <View style={{ height: 300, justifyContent: "center", alignItems: "center" }}>
              <ActivityIndicator size="small" color={textColor} />
            </View>
          ) : (
            <View style={{ height: 300 }}>
              <FlatList
                ref={listRef}
                data={comments}
                renderItem={commentsRenderItem}
                keyExtractor={(item: CommentItem) => item.id.toString()}
                onEndReached={() => {
                  if (hasNextPage) fetchNextPage();
                }}
                onEndReachedThreshold={0.5}
                ListFooterComponent={
                  isFetchingNextPage ? (
                    <View style={{ padding: 10 }}>
                      <ActivityIndicator size="small" color={textColor} />
                    </View>
                  ) : null
                }
                ListEmptyComponent={
                  <View style={{ height: 300, justifyContent: "center" }}>
                    <Text
                      style={{
                        textAlign: "center",
                        fontFamily: "sen-bold",
                        fontSize: 20,
                        color: textColor,
                      }}
                    >
                      {t("noCommentsYet")}
                    </Text>
                    <Text
                      style={{
                        textAlign: "center",
                        fontFamily: "sen-regular",
                        fontSize: 14,
                        color: textColor,
                        marginTop: 10,
                      }}
                    >
                      {t("startConversation")}
                    </Text>
                  </View>
                }
              />
            </View>
          )}

          <View
            style={[
              styles.textInputContainer,
              {
                backgroundColor: inputBackground,
                borderColor: borderColor,
                marginBottom: isKeyboardVisible ? 10 : Platform.OS === 'android' && insets.bottom >= 30 ? 10 : 30,
                alignItems: "center",
              },
            ]}
          >
            {/* User Avatar */}
            <View style={styles.inputAvatar}>
              <Avatar
                uri={userData?.avatarUrl}
                size={32}
              />
            </View>
            <BottomSheetTextInput
              multiline
              placeholder={t("addComment")}
              onChangeText={setComment}
              value={comment}
              style={[
                styles.textInput,
                {
                  color: textColor,
                  backgroundColor: inputBackground,
                  borderColor: borderColor,
                },
              ]}
            />

            {comment.trim() !== "" && (
              <TouchableOpacity
                onPress={handleSendComment}
                disabled={createCommentMutation.isPending}
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  borderRadius: 10,
                  backgroundColor: buttonBackground,
                  paddingLeft: 8,
                  paddingRight: 8,
                  height: 30,
                  opacity: createCommentMutation.isPending ? 0.7 : 1
                }}
              >
                {createCommentMutation.isPending ? (
                  <ActivityIndicator size="small" color={textColor} />
                ) : (
                  <AntDesign name="arrow-up" size={18} color={textColor} />
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      ) : (
        <View style={{ display: "flex", justifyContent: "center" }}>
          <Text style={[styles.infoText, { color: textColor }]}>
            To see the comments, please cast your vote.
          </Text>
          <GenericButton
            containerStyle={styles.buttonContainer}
            handlePress={handleDismiss}
            text={t("okay")}
          />
        </View>
      )}

      <BottomSheetModal
        ref={commentRef}
        backdropComponent={renderBackdrop}
        index={0}
        enableDynamicSizing={true}
        backgroundStyle={{ backgroundColor: bottomSheetBackground }}
        enableContentPanningGesture={false}
        enablePanDownToClose={true}
        enableOverDrag={true} // Üst üste açılmayı sağlar
        stackBehavior="push"
      >
        <BottomSheetView style={{ flex: 1 }}>
          {
            <SettingsContent
              handleDismiss={handleDismissReport}
              commentItem={commentSettings}
              type={BottomSheetSettingsType.Comment}
              onDelete={handleDeleteComment}
            />
          }
        </BottomSheetView>
      </BottomSheetModal>
    </BottomSheetView>
  );
};

const styles = StyleSheet.create({
  headerText: {
    textAlign: "center",
    fontFamily: "sen-bold",
    fontSize: 20,
  },
  headerContainer: {
    marginTop: 10,
    paddingHorizontal: 24,
    paddingBottom: 15,
    borderBottomWidth: 1,
  },
  infoText: {
    marginTop: 30,
    textAlign: "center",
    fontFamily: "sen-regular",
    fontSize: 16,
    marginHorizontal: 24,
    marginBottom: 10,
    lineHeight: 25,
  },
  commentItem: {
    marginHorizontal: 12,
    marginVertical: 6,
    paddingLeft: 12,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#4A90E2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1.5,
  },
  avatarText: {
    fontFamily: "sen-bold",
    fontSize: 14,
    color: "#FFFFFF",
  },
  commentContent: {
    flex: 1,
    marginTop: 2,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  commentText: {
    fontFamily: "sen-regular",
    fontSize: 14,
    lineHeight: 20,
  },
  commentor: {
    fontFamily: "sen-bold",
    fontSize: 14,
  },
  likeButton: {
    width: 40,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 4
  },
  textInput: {
    paddingRight: 16,
    fontSize: 14,
    fontFamily: "sen-regular",
    flex: 1,
    alignSelf: "center",
    paddingVertical: "auto",
  },
  textInputContainer: {
    flexDirection: "row",
    marginTop: 10,
    marginHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    display: "flex",
    alignItems: "flex-end",
    paddingRight: 8,
    paddingLeft: 16,
    paddingBottom: 8,
    paddingTop: 8,
    maxHeight: 100,
    minHeight: 48,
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
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  lightText: {
    fontFamily: "ibmplexsans-bold",
    fontSize: 12,
    textAlign: "center",
    marginTop: 2,
  },
});

export default CommentContent;
