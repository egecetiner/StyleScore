import React, { Dispatch, FC, SetStateAction } from "react";
import {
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
  Result = "result",
  PollSettings = "poll-settings",
  ProfileSettings = "profile-settings",
  GoProfile = "go-profile",
  BlockedUsers = "blocked-users",
}

export enum BottomSheetSettingsType {
  Comment = "comment",
  Poll = "poll",
  Profile = "profile",
  Chat = "chat",
  Message = "message",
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
  commentsAllowed: boolean;
  goProfileAllowed: boolean;
  pollType: PollType;
  medias: MediaItemType[];
  id: number | string;
  createdAt: string;
  comments: CommentItem[];
  commentCount: number;
  creatorId?: number | string;
  votedChoice?: any;
  hasVoted?: boolean;
  creator?: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

export interface CommentItem {
  id: number | string;
  likeCount: number;
  commentorId: string;
  commentorUsername: string;
  commentorName?: string;
  commentorAvatar?: any; // ImageSourcePropType
  commentorGender: string;
  comment: string;
  isLiked?: boolean;
}

export interface MediaItemType {
  id?: string; // Unique media ID from backend for video player control
  uri: string;
  type: "image" | "video";
  order?: number; // Database order - represents the true position in the original (unshuffled) media list
  userId?: string | number
  hasLeft?: boolean; // Indicates if contestant has left the competition
  isWaiting?: boolean; // Indicates if the slot is waiting for a participant
  goProfileAllowed?: boolean; // For competition: participant's profile visibility setting
  thumbnailUrl?: string; // Video thumbnail URL
}

// Poll Types
export type Poll = BestPiecePoll | RateItPoll | CompetitionPoll | HotOrNotPoll;

export interface BestPiecePoll extends PollBase {
  title: string;
  pollType: PollType.BestPiece;
  votes: {
    // Each choice represents votes for that media index
    // Same structure as HotOrNot (hot/not -> choice0/choice1/...)
    choice0: Record<string, number>;  // Votes for first media
    choice1: Record<string, number>;  // Votes for second media
    choice2: Record<string, number>;  // Votes for third media (optional)
    choice3: Record<string, number>;  // Votes for fourth media (optional)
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
  votes: {
    // Each choice (media) tracks total accumulated points per gender
    // Points: 1st=10, 2nd=6, 3rd=3, 4th=0 (summed across all voters)
    choice0: { all: number; men: number; women: number; nonbinary: number; others: number };
    choice1: { all: number; men: number; women: number; nonbinary: number; others: number };
    choice2: { all: number; men: number; women: number; nonbinary: number; others: number };
    choice3: { all: number; men: number; women: number; nonbinary: number; others: number };
    count: number;  // Total number of votes
    countByGender?: { all: number; men: number; women: number; nonbinary: number; others: number };  // Vote count per gender
  };
}

export interface HotOrNotPoll extends PollBase {
  title: string;
  pollType: PollType.HotOrNot;
  votes: {
    hot: Record<string, number>;
    not: Record<string, number>;
  };
}

// Component Props
export type MediaContainerProps = {
  medias: MediaItemType[];
  selectedStars?: number;
  overlayAnimatedStyle?: ViewStyle;
  setSelectedStars?: Dispatch<SetStateAction<number>>;
  isVoted?: boolean;
  selectMedia?: (selectedMedia: MediaItemType) => void;
  orderIndex?: number;
  rateMedias?: any[];
  pollId?: string | number; // For video registry matching
};

export interface MediaItemProps {
  isStop?: boolean;
  media: MediaItemType;
  overlayStyle?: any;
  selectedStars?: number;
  currentIndex?: number;
  itemIndex?: number;
  size?: number;
  width?: number;
  height?: number;
}

export interface VideoItemProps extends Omit<MediaItemProps, "media"> {
  uri: string;
  thumbnailUrl?: string;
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
  votedChoice?: any;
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
  openPollSettings?: () => void;
  rank?: number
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
  handleVote?: (index?: number) => void;
  style?: StyleProp<ViewStyle>;
  text: string;
  index: number;
  votedChoice?: any
}

export interface FavCompetitionProps {
  item: CompetitionPoll;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
}

export interface BestPieceProps {
  item: BestPiecePoll;
  isVoteRequired?: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
  colors?: any
  isHomeFeed?: boolean
  isOtherProfile?: boolean
}

export interface HotOrNotProps {
  item: HotOrNotPoll;
  isVoteRequired?: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[];
  colors?: any
  isHomeFeed?: boolean
  isOtherProfile?: boolean
}

export interface CompetitionProps {
  item: CompetitionPoll;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
  isVoteRequired?: boolean
  colors?: any
  isHomeFeed?: boolean
  isOtherProfile?: boolean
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
  rateMedias: any[];
  removeMedia?: (selectedMedia: MediaItemType) => void;
  orderIndex?: number;
  setOrderIndex?: Dispatch<SetStateAction<number>>;
  isVoteRequired?: boolean;
  votedChoice?: any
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
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[]
}

export interface RateItProps {
  item: RateItPoll;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[];
  isVoteRequired?: boolean;
  rank?: number
  colors?: any
  isHomeFeed?: boolean
  isOtherProfile?: boolean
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
  onPressButton: (newFilters: any) => void;
}
export interface PollItemProps {
  item: any;
  visibleItemIds?: (string | number)[];
  isVoteRequired?: boolean;
  openBottomSheet: (pollItem: Poll, bottomSheetType: BottomSheetType, isVoted: boolean) => void
  resultGender: Genders[];
  rank?: number;
  isTabActive?: boolean;
  colors?: any
  isHomeFeed?: boolean;
  isOtherProfile?: boolean;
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
  scrollY: Animated.Value;
  clampedScrollY: Animated.AnimatedDiffClamp<number>;
}

// Profile Types
export type FollowUser = {
  id: number;
  username: string;
  name: string;
  gender: string;
  isFollowing?: boolean;
  bio: string
};

export type FollowUserItemProps = {
  user: FollowUser;
  showFollowButton?: boolean;
  buttonLabel?: string;
  following?: boolean
};

export type ProfileHeaderProps = {
  title: string;
  icon?: any;
  onPressIcon?: () => void;
  onPressBack?: () => void;
  secondaryIcon?: any;
  onPressSecondaryIcon?: () => void;
};

export interface ProfileActionButtonProps {
  label: string;
  backgroundColor: string;
  onPress?: () => void;
  flex?: boolean;
  containerStyle?: any;
  disabled?: boolean;
  icon?: React.ReactNode;
}

// Badge Types
export type BadgeCategory = 'Stylist' | 'Champion' | 'Style';
export type BadgeTimeframe = 'Daily' | 'Weekly' | 'Monthly';
export type BadgeRank = 1 | 2 | 3;

export type Badge = {
  id: number | string;
  category: BadgeCategory;
  timeframe: BadgeTimeframe;
  rank: BadgeRank;
  date: string;
};