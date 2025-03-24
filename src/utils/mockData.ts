import RandomGirl from "@/assets/images/randomGirl.png";
import Person1 from "@/assets/images/person1.webp";
import Person2 from "@/assets/images/person2.webp";
import Person3 from "@/assets/images/person3.webp";
import Person4 from "@/assets/images/person4.webp";

import { PollType } from "./types";

export const userData = {
  gender: "men",
  polls: ["poll1", "poll2", "poll3"],
  id: "asd",
  createdAt: "2024-12-28T12:00:00Z",
  progress: 6,
  blockedUsers: ["userId1", "userId2"],
  username: "egectnr", // optional
  name: "Ege Çetiner", // optional
  password: "123123123",
  banCount: 0,
  votedPollIds: ["poll1", "poll2"],
  filters: [],
};

export const pollData = [
  {
    pollType: PollType.HotOrNot,
    title:
      "Is it good party outfit? bir iki üç dört tamam daha da anlatamam belki durup dururken niye böyle oldu",
    medias: [
      {
        type: "video",
        uri: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
      },
      {
        type: "image",
        uri: "https://oyster.ignimgs.com/mediawiki/apis.ign.com/the-legend-of-zelda-breath-of-the-wild-2/3/38/Link2.png",
      },
      {
        type: "image",
        uri: "https://preview.redd.it/i-might-get-criticized-for…o=webp&s=e76ad0d290d6c1309f2cadd5349e17766d110e7e",
      },
      { type: "image", uri: Person3 },
    ],
    votes: {
      all: 125,
      hot: {
        all: 77,
        men: 47,
        women: 22,
        others: 18,
      },
      not: {
        all: 28,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 10,
      },
    },
    id: 1,
    createdAt: "2024-12-28T12:00:00Z",
    creatorId: "asd",
    creatorGender: "men",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.HotOrNot,
    title: "Is it good party outfit?",
    medias: [
      { type: "image", uri: Person2 },
      { type: "image", uri: Person1 },
      { type: "image", uri: Person3 },
    ],
    votes: {
      all: 125,
      hot: {
        all: 87,
        men: 47,
        women: 22,
        others: 18,
        nonbinary: 5,
      },
      not: {
        all: 28,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 5,
      },
    },
    id: 347273,
    createdAt: "2024-12-28T12:00:00Z",
    creatorId: "asd",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.BestPiece,
    title: "Which one is the best party outfit?",
    medias: [
      {
        type: "video",
        uri: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
      },
      { type: "image", uri: Person1 },
      { type: "image", uri: Person4 },
      { type: "image", uri: Person4 },
    ],
    votes: {
      all: 183,
      first: {
        all: 109,
        men: 47,
        women: 22,
        others: 18,
        nonbinary: 12,
      },
      second: {
        all: 28,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 0,
      },
      third: {
        all: 28,
        men: 12,
        others: 11,
        nonbinary: 5,
      },
      fourth: {
        all: 28,
        men: 12,
        others: 11,
        nonbinary: 5,
      },
    },
    id: 2,
    createdAt: "2024-12-28T12:00:00Z",
    creatorId: "asd",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.BestPiece,
    title: "Which one is the best party outfit?",
    medias: [
      { type: "image", uri: Person2 },
      { type: "image", uri: Person1 },
      { type: "image", uri: Person4 },
    ],
    votes: {
      all: 191,
      first: {
        all: 92,
        men: 47,
        women: 22,
        others: 18,
        nonbinary: 5,
      },
      second: {
        all: 33,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 5,
      },
      third: {
        all: 33,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 5,
      },
      fourth: {
        all: 33,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 5,
      },
    },
    id: 12312,
    createdAt: "2024-12-28T12:00:00Z",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.RateIt,
    title: "Rate It!",
    medias: [
      {
        type: "video",
        uri: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      },
      { type: "image", uri: RandomGirl },
      { type: "image", uri: Person1 },
    ],
    votes: {
      all: {
        totalVotes: 92,
        totalScore: 620,
      },
      men: {
        totalVotes: 33,
        totalScore: 254,
      },
      women: {
        totalVotes: 54,
        totalScore: 326,
      },
      nonbinary: {
        totalVotes: 2,
        totalScore: 20,
      },
      others: {
        totalVotes: 3,
        totalScore: 20,
      },
    },
    id: 3,
    createdAt: "2024-12-28T12:00:00Z",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.RateIt,
    title: "Rate It!",
    medias: [
      {
        type: "video",
        uri: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      },
      { type: "image", uri: RandomGirl },
      { type: "image", uri: Person1 },
    ],
    votes: {
      all: {
        totalVotes: 87,
        totalScore: 600,
      },
      men: {
        totalVotes: 33,
        totalScore: 254,
      },
      women: {
        totalVotes: 54,
        totalScore: 326,
      },
      nonbinary: {
        totalVotes: 2,
        totalScore: 20,
      },
      others: {
        totalVotes: 3,
        totalScore: 20,
      },
    },
    id: 12311232,
    createdAt: "2024-12-28T12:00:00Z",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.Competition,
    isReady: true,
    participants: ["user1", "user2", "user3", "user4"],
    medias: [
      {
        type: "image",
        uri: "https://www.bellaajans.com/wp-content/uploads/2021/09/WhatsApp-Image-2022-03-08-at-11.13.32.jpeg",
      },
      {
        type: "image",
        uri: "https://d.antalyasonhaber.com/other/2018/04/05/guzel-manken-genc-kadroda.jpg",
      },
      {
        type: "video",
        uri: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      },
      {
        type: "image",
        uri: "https://oyster.ignimgs.com/mediawiki/apis.ign.com/the-legend-of-zelda-breath-of-the-wild-2/3/38/Link2.png",
      },
    ],
    votes: {
      all: {
        first: 370,
        second: 40000,
        third: 125,
        fourth: 185,
        count: 220,
      },
      men: {
        first: 210,
        second: 70,
        third: 70,
        fourth: 70,
        count: 70,
      },
      women: {
        first: 140,
        second: 210,
        third: 35,
        fourth: 35,
        count: 70,
      },
      nonbinary: {
        first: 20,
        second: 120,
        third: 20,
        fourth: 80,
        count: 40,
      },
      others: {
        first: 20,
        second: 120,
        third: 20,
        fourth: 80,
        count: 40,
      },
    },
    id: 4,
    createdAt: "2024-12-28T12:00:00Z",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.Competition,
    isReady: true,
    participants: ["user1", "user2", "user3", "user4"],
    medias: [
      {
        type: "image",
        uri: "https://www.bellaajans.com/wp-content/uploads/2021/09/WhatsApp-Image-2022-03-08-at-11.13.32.jpeg",
      },
      {
        type: "image",
        uri: "https://d.antalyasonhaber.com/other/2018/04/05/guzel-manken-genc-kadroda.jpg",
      },
      {
        type: "image",
        uri: "https://www.bellaajans.com/wp-content/uploads/2021/09/WhatsApp-Image-2022-03-08-at-11.13.32.jpeg",
      },
      {
        type: "image",
        uri: "https://oyster.ignimgs.com/mediawiki/apis.ign.com/the-legend-of-zelda-breath-of-the-wild-2/3/38/Link2.png",
      },
    ],
    votes: {
      all: {
        first: 370,
        second: 400,
        third: 125,
        fourth: 185,
        total: 1080,
        count: 180,
      },
      men: {
        first: 210,
        second: 70,
        third: 70,
        fourth: 70,
        count: 70,
      },
      women: {
        first: 140,
        second: 210,
        third: 35,
        fourth: 35,
        count: 70,
      },
      trans: {
        first: 20,
        second: 120,
        third: 20,
        fourth: 80,
        count: 40,
      },
    },
    id: 12312312333441,
    createdAt: "2024-12-28T12:00:00Z",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.HotOrNot,
    title:
      "Is it good party outfit? bir iki üç dört tamam daha da anlatamam belki durup dururken niye böyle oldu",
    medias: [
      {
        type: "video",
        uri: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
      },
      {
        type: "image",
        uri: "https://oyster.ignimgs.com/mediawiki/apis.ign.com/the-legend-of-zelda-breath-of-the-wild-2/3/38/Link2.png",
      },
      {
        type: "image",
        uri: "https://preview.redd.it/i-might-get-criticized-for…o=webp&s=e76ad0d290d6c1309f2cadd5349e17766d110e7e",
      },
      { type: "image", uri: Person3 },
    ],
    votes: {
      all: 125,
      hot: {
        all: 77,
        men: 47,
        women: 22,
        others: 18,
      },
      not: {
        all: 28,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 10,
      },
    },
    id: 884,
    createdAt: "2024-12-28T12:00:00Z",
    creatorId: "asd",
    creatorGender: "men",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
  {
    pollType: PollType.BestPiece,
    title: "Which one is the best party outfit?",
    medias: [
      {
        type: "video",
        uri: "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
      },
      { type: "image", uri: Person1 },
      { type: "image", uri: Person4 },
      { type: "image", uri: Person4 },
    ],
    votes: {
      all: 183,
      first: {
        all: 109,
        men: 47,
        women: 22,
        others: 18,
        nonbinary: 12,
      },
      second: {
        all: 28,
        men: 12,
        women: 11,
        others: 5,
        nonbinary: 0,
      },
      third: {
        all: 28,
        men: 12,
        others: 11,
        nonbinary: 5,
      },
      fourth: {
        all: 28,
        men: 12,
        others: 11,
        nonbinary: 5,
      },
    },
    id: 23,
    createdAt: "2024-12-28T12:00:00Z",
    creatorId: "asd",
    comments: [
      {
        id: 9,
        likeCount: 12,
        commentorId: "user1",
        comment:
          "bu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasdbu uzun bir yorum olsun aasdasdasd",
      },
      {
        id: 8,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 7,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 6,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 5,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 4,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 3,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 2,
        likeCount: 12,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
      {
        id: 1,
        likeCount: 12123,
        commentorId: "user2",
        comment: "bu da kısa yorum",
      },
    ],
  },
];
