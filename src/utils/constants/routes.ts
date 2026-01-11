export const hookPathnames = {
  welcome: "/welcome",
  signup: "/signup",
  login: "/login",
  resetPassword: "/resetPassword",
  lastStep: "/lastStep",
  chat: "/chat",
  messages: "/messages",
  createPoll: "/createPoll",
  addContent: "/addContent",
  preview: "/preview",
  home: "/home",
  favorites: "/favorites",
  profile: "/profile",
  settings: "/settings",
  votedPolls: "/votedPolls",
};

export const routerPathnames = {
  welcome: "/(auth)/welcome",
  signup: "/(auth)/signup",
  login: "/(auth)/login",
  resetPassword: "/(auth)/resetPassword",
  lastStep: "/(auth)/lastStep",
  chat: "/(chats)/chat",
  messages: "/(chats)/messages",
  createPoll: "/(tabs)/(createPoll)/createPoll",
  addContent: "/(tabs)/(createPoll)/addContent",
  preview: "/(tabs)/(createPoll)/preview",
  home: "/(tabs)/(home)/home",
  favorites: "/(tabs)/(favorites)/favorites",
  profile: "/(tabs)/(profile)/profile",
  settings: "/(tabs)/(profile)/settings",
  votedPolls: "/(tabs)/(profile)/votedPolls",
  singlePoll: "/(tabs)/(profile)/singlePoll",
  bestStyles: "/(tabs)/(favorites)/bestStyles",
  champs: "/(tabs)/(favorites)/champs",
  stylists: "/(tabs)/(favorites)/stylists"
} as const;

export type RouterPathname =
  (typeof routerPathnames)[keyof typeof routerPathnames];
