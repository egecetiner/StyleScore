import React, { Dispatch, FC, SetStateAction } from "react";
import {
  AnimatableNumericValue,
  Animated,
  ImageSourcePropType,
  StyleProp,
  TextStyle,
  ViewStyle,
} from "react-native";
import { SvgProps } from "react-native-svg";

export enum PollType {
  HotOrNot = "hot-or-not",
  BestPiece = "best-piece",
  RateIt = "rate-it",
  Competition = "competition",
}

export enum BottomSheetType {
  Comment = "comment",
  Filter = "filter",
  Message = "message",
  Result = "result",
  PollSettings = "poll-settings",
}

export interface CustomBottomSheetProps {
  children: React.ReactNode;
  onDismiss?: () => void;
  scrollable?: boolean;
  backgroundColor?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export enum Genders {
  Men = "men",
  Women = "women",
  Nonbinary = "nonbinary",
  Others = "others",
}

export enum ExistingGenders {
  Men = "men",
  Women = "women",
  Nonbinary = "nonbinary",
  Others = "others",
}

export enum HotOrNotEnums {
  HOT = "Hot",
  NOT = "Not",
}

// Base Interfaces
export interface PollBase {
  commentsAllowed: false,
  messagesAllowed: false,
  messageCount: number,
  pollType: PollType;
  medias: MediaItemType[];
  id: number;
  createdAt: string;
  comments: CommentItem[];
  creatorId?: number
}

export interface CommentItem {
  comment: string;
  id: number;
  likeCount: number;
  commentorId: number;
  commentorUsername: string;
  commentorGender: Genders
}

export interface MediaItemType {
  uri: string;
  type: "image" | "video";
}

// Poll Types
export type Poll = BestPiecePoll | RateItPoll | CompetitionPoll | HotOrNotPoll;

export interface BestPiecePoll extends PollBase {
  title: string;
  pollType: PollType.BestPiece;
  votes: {
    all: number
    first: Record<string, number>;
    second: Record<string, number>;
    third: Record<string, number>;
    fourth: Record<string, number>;
  };
}

export interface RateItPoll extends PollBase {
  title: string;
  pollType: PollType.RateIt;
  votes: {
    all: {
      totalVotes: number;
      totalScore: number;
    };
    [key: string]: {
      totalVotes: number;
      totalScore: number;
    };
  };
}

export interface CompetitionPoll extends PollBase {
  pollType: PollType.Competition;
  isReady: boolean;
  participants: string[];
  votes: {
    all: {
      first: number;
      second: number;
      third: number;
      fourth: number;
      total: number;
      count: number;
    };
    [gender: string]: {
      first: number;
      second: number;
      third: number;
      fourth: number;
      count: number;
    };
  };
}

export interface HotOrNotPoll extends PollBase {
  title: string;
  pollType: PollType.HotOrNot;
  votes: {
    all: number;
    hot: Record<string, number>;
    not: Record<string, number>;
  };
}

// Component Props
export type MediaContainerProps = {
  medias: MediaItemType[];
  selectedStars?: number;
  overlayOpacity?: Animated.Value;
  setSelectedStars?: Dispatch<SetStateAction<number>>;
  isVoted?: boolean;
  isVisible: boolean;
  selectMedia?: (selectedMedia: MediaItemType) => void;
  orderIndex?: number;
  rateMedias?: any[]
};

export interface MediaItemProps {
  isStop?: boolean;
  media: MediaItemType;
  overlayStyle?: any;
  selectedStars?: number;
  currentIndex?: number;
  itemIndex?: number;
  isVisible: boolean;
  size?: number;
}

export interface VideoItemProps extends Omit<MediaItemProps, "media"> {
  uri: string;
  isSmall?: boolean;
  smallStyle?: StyleProp<ViewStyle>
}

export type HotOrNotPollChoiceTypes = {
  type: HotOrNotEnums.HOT | HotOrNotEnums.NOT;
  icon: React.FC<SvgProps>;
  positionAnim: Animated.Value;
  percentage: string;
  isVoted: boolean;
  handleVote?: () => void;
};

export type GenericButtonTypes = {
  disabled?: boolean;
  isVoted?: boolean;
  handlePress: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  hasArrow?: boolean;
  text: string;
};

export type TitleContainerProps = {
  title: string;
  pollType: PollType;
  openPollSettings?: ()=>void
};

export type GenderSelectionProps = {
  selectedGender: string[];
  setSelectedGender: (gender: string[]) => void;
  isVoted: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export interface BestPiecePollChoiceProps {
  positionAnim: Animated.Value;
  percentage: string;
  isVoted: boolean;
  handleVote?: () => void;
  style?: StyleProp<ViewStyle>;
  text: string;
  index: number;
}

export interface FavCompetitionProps {
  item: CompetitionPoll;
  isVisible: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
}

export interface BestPieceProps {
  item: BestPiecePoll;
  isVisible: boolean;
  isVoteRequired?: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
}

export interface HotOrNotProps {
  item: HotOrNotPoll;
  isVisible: boolean;
  isVoteRequired?: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
}

export interface CompetitionProps {
  item: CompetitionPoll;
  isVisible: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
  isVoteRequired?: boolean
}

export type StarsTypes = {
  isVoted: boolean;
  handlePress: (index: number) => void;
  selectedStars: number;
};

export interface CompetitionPollChoiceProps {
  index: number;
  isVoted: boolean;
  percentage: number;
  isVisible: boolean;
  rateMedias: any[];
  removeMedia?: (selectedMedia: MediaItemType) => void;
  orderIndex?: number;
  setOrderIndex?: Dispatch<SetStateAction<number>>;
  isVoteRequired?: boolean
}

export type MediaTypes = {
  image: ImageSourcePropType;
  style: StyleProp<ViewStyle>;
};

export type FavBoxTypes = {
  type: PollType;
};

export interface OpenProgressBarContentProps {
  progress: number;
  targetProgress: number;
  progressPercentage: number;
  toggleProgressBar: () => void;
}

export interface CloseProgressBarProps {
  progressPercentage: number;
  toggleProgressBar: () => void;
}

export interface FavRateItProps {
  item: RateItPoll;
  isVisible: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
}

export interface RateItProps {
  item: RateItPoll;
  isVisible: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[];
  isVoteRequired?: boolean
}

export type TabIconTypes = {
  color: string;
  isDarkMode: boolean;
  ActiveIcon: FC<SvgProps>;
  InactiveIcon: FC<SvgProps>;
  DarkIcon?: FC<SvgProps>;
  textColor: string;
};
export interface FilterSectionProps {
  label: string;
  isOpen: boolean;
  toggle: () => void;
  items: any[];
  selectedItems: any[];
  toggleSelection: (item: PollType & Genders) => void;
  labels: any;
  hasPollIcons?: boolean;
  hasGenderIcons?: boolean
}
export interface FilterContentProps {
  filters: {
    pollTypes: string[];
    pollGender: string[];
    resultGender: string[];
  };
  hasPollbyGenderFilter: boolean;
  toggleSelection: (
    key: "resultGender" | "pollGender" | "pollTypes",
    value: PollType & Genders
  ) => void;
  toggleState: (key: "pollType" | "pollGender" | "resultGender") => void;
  openStates: {
    pollType: boolean;
    resultGender: boolean;
    pollGender: boolean;
  };
  onPressButton: () => void;
}
export interface PollItemProps {
  item: Poll;
  visibleItemIds: number[];
  isVoteRequired?: boolean;
  pathname: string
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
}
export interface SelectableListProps<T> {
  items: any[];
  selectedItems?: any[];
  toggleSelection?: (item: T) => void;
  label?: any;
  hasPollIcons?: boolean;
  hasGenderIcons?: boolean
  containerStyle?: ViewStyle
}

export interface CreateBoxProps {
    pollType: PollType;
    title: string;
    containerStyle: any;
    titleStyle: any;
    backgroundColor: string;
    textColor: string;
}

export interface AnimatedHeaderTypes {
    setOpenFilters: () => void;
    translateY: AnimatableNumericValue | `${number}%`;
    contentOpacity: Animated.AnimatedInterpolation<any>;
}