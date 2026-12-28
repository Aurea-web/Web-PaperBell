import type { RoomOverview, Wish } from "../nye";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      rooms: {
        Row: {
          id: string;
          slug: string;
          title: string;
          scene: string;
          timezone: string;
          unlock_at: string;
          is_open: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          scene?: string;
          timezone?: string;
          unlock_at: string;
          is_open?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          scene?: string;
          timezone?: string;
          unlock_at?: string;
          is_open?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      room_credentials: {
        Row: {
          room_id: string;
          admin_token_hash: string;
          created_at: string;
        };
        Insert: {
          room_id: string;
          admin_token_hash: string;
          created_at?: string;
        };
        Update: {
          room_id?: string;
          admin_token_hash?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      wishes: {
        Row: {
          id: string;
          room_id: string;
          kind: string;
          content: string;
          author_name: string | null;
          is_hidden: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          kind: string;
          content: string;
          author_name?: string | null;
          is_hidden?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          kind?: string;
          content?: string;
          author_name?: string | null;
          is_hidden?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      wish_reports: {
        Row: {
          id: string;
          wish_id: string;
          reason: string | null;
          reporter_hash: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          wish_id: string;
          reason?: string | null;
          reporter_hash: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          wish_id?: string;
          reason?: string | null;
          reporter_hash?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      wish_rate_events: {
        Row: {
          id: string;
          action: string;
          subject_hash: string;
          room_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          action: string;
          subject_hash: string;
          room_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          action?: string;
          subject_hash?: string;
          room_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      get_room_overview: {
        Args: { p_slug: string };
        Returns: RoomOverview[];
      };
      get_unlocked_wishes: {
        Args: {
          p_slug: string;
          p_limit?: number;
          p_before_created_at?: string | null;
          p_before_id?: string | null;
        };
        Returns: Wish[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
