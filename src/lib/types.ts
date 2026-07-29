import type { ChatMode, MeetingPurpose, TasteOpenness } from "./constants";

export type Profile = {
  id: string;
  nickname: string | null;
  birthdate: string | null;
  avatar_url: string | null;
  region: string | null;
  taste_opennesses: TasteOpenness[];
  chat_modes: ChatMode[];
  meeting_purposes: MeetingPurpose[];
  onboarding_completed: boolean;
  created_at: string;
};

export type TasteTag = {
  id: string;
  label: string;
  category: string;
  is_preset: boolean;
};

export type ProfileTag = {
  profile_id: string;
  tag_id: string;
};

export type Conversation = {
  id: string;
  type: "dm" | "group";
  purpose: MeetingPurpose | null;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type MatchRow = {
  id: string;
  user_a: string;
  user_b: string;
  conversation_id: string | null;
  created_at: string;
};

export type GroupQueueRow = {
  id: string;
  profile_id: string;
  purpose: MeetingPurpose;
  region: string | null;
  taste_openness: TasteOpenness;
  status: "waiting" | "matched" | "cancelled";
  created_at: string;
};

export type GroupProposal = {
  id: string;
  status: "pending" | "formed" | "cancelled";
  purpose: MeetingPurpose;
  conversation_id: string | null;
  created_at: string;
};

export type GroupProposalMember = {
  proposal_id: string;
  profile_id: string;
  status: "pending" | "accepted" | "declined";
};

export type RecommendCard = {
  profile: Profile;
  tags: TasteTag[];
  commonTags: TasteTag[];
  score: number;
  compatPercent: number;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
      };
    };
  };
};
