import { BottomSheetType, Genders, Poll } from "../types";

export const openPollSettings = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void,
  item: Poll,
  isVoted: boolean,
) => {
  openBottomSheet(item, BottomSheetType.PollSettings, isVoted);
};
export const openGoProfile = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void,
  item: Poll,
  isVoted: boolean
) => {
  openBottomSheet(item, BottomSheetType.GoProfile, isVoted);
};
export const openResults = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean,   calculateVotes?:(gender: Genders[]) => void) => void,
  item: Poll,
  isVoted: boolean,
) => {
  openBottomSheet(item, BottomSheetType.Result, isVoted);
};
export const openComment = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void,
  item: Poll,
  isVoted: boolean
) => {
  openBottomSheet(item, BottomSheetType.Comment, isVoted);
};
