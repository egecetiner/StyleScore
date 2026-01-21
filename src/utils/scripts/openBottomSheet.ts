import { BottomSheetType, Genders, Poll } from "../types";
import { PostHog } from "posthog-react-native";

export const openPollSettings = (
  posthog: PostHog | undefined,
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void,
  item: Poll,
  isVoted: boolean,
) => {
  posthog?.capture("bottom_sheet_opened", { sheet_type: "poll_settings", poll_id: item.id });
  openBottomSheet(item, BottomSheetType.PollSettings, isVoted);
};

export const openGoProfile = (
  posthog: PostHog | undefined,
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void,
  item: Poll,
  isVoted: boolean
) => {
  posthog?.capture("bottom_sheet_opened", { sheet_type: "go_profile", poll_id: item.id });
  openBottomSheet(item, BottomSheetType.GoProfile, isVoted);
};

export const openResults = (
  posthog: PostHog | undefined,
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean, calculateVotes?: (gender: Genders[]) => void) => void,
  item: Poll,
  isVoted: boolean,
) => {
  posthog?.capture("bottom_sheet_opened", { sheet_type: "results", poll_id: item.id });
  openBottomSheet(item, BottomSheetType.Result, isVoted);
};

export const openComment = (
  posthog: PostHog | undefined,
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void,
  item: Poll,
  isVoted: boolean
) => {
  posthog?.capture("bottom_sheet_opened", { sheet_type: "comments", poll_id: item.id, comment_count: item.comments?.length ?? 0 });
  openBottomSheet(item, BottomSheetType.Comment, isVoted);
};
