import type { MessageKey } from "~/i18n";

/** Episode topics, for the filters on /episodes (Sprint 4). */
export const TOPICS = ["business", "tech", "education", "growth", "faith", "arts"] as const;
export type Topic = (typeof TOPICS)[number];

export const TOPIC_LABEL: Record<Topic, MessageKey> = {
  business: "topic.business",
  tech: "topic.tech",
  education: "topic.education",
  growth: "topic.growth",
  faith: "topic.faith",
  arts: "topic.arts",
};

/** English names for the team area. */
export const TOPIC_NAME: Record<Topic, string> = {
  business: "Business",
  tech: "Tech",
  education: "Education",
  growth: "Personal growth",
  faith: "Faith and life",
  arts: "Arts and music",
};

export const isTopic = (v: string): v is Topic => (TOPICS as readonly string[]).includes(v);
