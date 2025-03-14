import { BottomSheetType, Poll } from "../types";

export const openPollSettings = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType) => void,
  item: Poll
) => {
  openBottomSheet(item, BottomSheetType.PollSettings);
};
export const openMessage = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType) => void,
  item: Poll
) => {
  openBottomSheet(item, BottomSheetType.Message);
};
export const openResults = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType) => void,
  item: Poll
) => {
  openBottomSheet(item, BottomSheetType.Results);
};
export const openComment = (
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType) => void,
  item: Poll
) => {
  openBottomSheet(item, BottomSheetType.Comment);
};
