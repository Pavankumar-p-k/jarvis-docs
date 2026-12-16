export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ToolStatus = "draft" | "pending" | "published" | "rejected";
export type SubmissionStatus = "pending" | "approved" | "rejected";
export type FreeType = "free_forever" | "freemium" | "trial" | "open_source" | "student_plan";

// ============================================================
// Social community unions
// ============================================================

export type PostType =
  | "normal"
  | "project"
  | "achievement"
  | "course_completion"
  | "learning_update"
  | "project_update";

export type ProjectStatus =
  | "idea"
  | "planning"
  | "building"
  | "testing"
  | "shipped"
  | "completed"
  | "maintaining"
  | "archived";
export type ProjectReviewStatus = "draft" | "pending" | "approved" | "rejected";
export type FeedbackType = "bug" | "suggestion" | "question" | "improvement";
export type FeedbackStatus = "open" | "in_progress" | "fixed" | "closed";
export type ConversationType = "direct" | "group" | "project";
export type NotificationType =
  | "follow"
  | "like"
  | "comment"
  | "feedback"
  | "feedback_status"
  | "message"
  | "group_invite";

/** Providers supported by the Techy connected-account section. */
export type ConnectedProvider = "github" | "leetcode" | "kaggle" | "hackerrank" | "linkedin";

/**
 * "linked" = user pasted a profile URL (display only).
 * "connected" = user authorized ShowAt (synced data may appear).
 */
export type ConnectedAccountStatus = "linked" | "connected";

/** Cached GitHub contributor (public API data, refreshed ≤ every 12h). */
export interface RepoContributor {
  login: string;
  avatar_url: string | null;
  contributions: number;
  profile_url: string;
}

/** Cached GitHub commit (public API data, refreshed ≤ every 12h). */
export interface RepoCommit {
  sha: string;
  message: string;
  author: string | null;
  date: string | null;
  url: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          bio: string | null;
          role: "user" | "admin";
          username: string | null;
          branch: string | null;
          year: string | null;
          college: string | null;
          skills: string[];
          tools_used: string[];
          interests: string[];
          currently_building: string | null;
          looking_for: string | null;
          link_github: string | null;
          link_leetcode: string | null;
          link_kaggle: string | null;
          link_hackerrank: string | null;
          link_linkedin: string | null;
          link_instagram: string | null;
          link_portfolio: string | null;
          link_youtube: string | null;
          link_x: string | null;
          link_other: string | null;
          show_links: boolean;
          message_privacy: "everyone" | "followers";
          portfolio_enabled: boolean;
          portfolio_type: "html" | "zip" | "external" | null;
          portfolio_html: string | null;
          portfolio_storage_path: string | null;
          portfolio_external_url: string | null;
          portfolio_updated_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          role?: "user" | "admin";
          username?: string | null;
          branch?: string | null;
          year?: string | null;
          college?: string | null;
          skills?: string[];
          tools_used?: string[];
          interests?: string[];
          currently_building?: string | null;
          looking_for?: string | null;
          link_github?: string | null;
          link_leetcode?: string | null;
          link_kaggle?: string | null;
          link_hackerrank?: string | null;
          link_linkedin?: string | null;
          link_instagram?: string | null;
          link_portfolio?: string | null;
          link_youtube?: string | null;
          link_x?: string | null;
          link_other?: string | null;
          show_links?: boolean;
          message_privacy?: "everyone" | "followers";
          portfolio_enabled?: boolean;
          portfolio_type?: "html" | "zip" | "external" | null;
          portfolio_html?: string | null;
          portfolio_storage_path?: string | null;
          portfolio_external_url?: string | null;
          portfolio_updated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          role?: "user" | "admin";
          username?: string | null;
          branch?: string | null;
          year?: string | null;
          college?: string | null;
          skills?: string[];
          tools_used?: string[];
          interests?: string[];
          currently_building?: string | null;
          looking_for?: string | null;
          link_github?: string | null;
          link_leetcode?: string | null;
          link_kaggle?: string | null;
          link_hackerrank?: string | null;
          link_linkedin?: string | null;
          link_instagram?: string | null;
          link_portfolio?: string | null;
          link_youtube?: string | null;
          link_x?: string | null;
          link_other?: string | null;
          show_links?: boolean;
          message_privacy?: "everyone" | "followers";
          portfolio_enabled?: boolean;
          portfolio_type?: "html" | "zip" | "external" | null;
          portfolio_html?: string | null;
          portfolio_storage_path?: string | null;
          portfolio_external_url?: string | null;
          portfolio_updated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      connected_accounts: {
        Row: {
          id: string;
          user_id: string;
          provider: ConnectedProvider;
          provider_user_id: string | null;
          profile_url: string | null;
          status: ConnectedAccountStatus;
          connected_at: string;
          last_synced_at: string | null;
          stats: Json;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: ConnectedProvider;
          provider_user_id?: string | null;
          profile_url?: string | null;
          status?: ConnectedAccountStatus;
          connected_at?: string;
          last_synced_at?: string | null;
          stats?: Json;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: ConnectedProvider;
          provider_user_id?: string | null;
          profile_url?: string | null;
          status?: ConnectedAccountStatus;
          connected_at?: string;
          last_synced_at?: string | null;
          stats?: Json;
        };
        Relationships: [];
      };
      project_repo_snapshots: {
        Row: {
          project_id: string;
          repo_full_name: string;
          stars: number;
          forks: number;
          open_issues: number;
          language: string | null;
          default_branch: string | null;
          repo_created_at: string | null;
          repo_updated_at: string | null;
          pushed_at: string | null;
          contributors: RepoContributor[];
          recent_commits: RepoCommit[];
          fetched_at: string;
        };
        Insert: {
          project_id: string;
          repo_full_name: string;
          stars?: number;
          forks?: number;
          open_issues?: number;
          language?: string | null;
          default_branch?: string | null;
          repo_created_at?: string | null;
          repo_updated_at?: string | null;
          pushed_at?: string | null;
          contributors?: RepoContributor[];
          recent_commits?: RepoCommit[];
          fetched_at?: string;
        };
        Update: {
          project_id?: string;
          repo_full_name?: string;
          stars?: number;
          forks?: number;
          open_issues?: number;
          language?: string | null;
          default_branch?: string | null;
          repo_created_at?: string | null;
          repo_updated_at?: string | null;
          pushed_at?: string | null;
          contributors?: RepoContributor[];
          recent_commits?: RepoCommit[];
          fetched_at?: string;
        };
        Relationships: [];
      };
      tools: {
        Row: {
          id: string;
          slug: string;
          name: string;
          url: string;
          logo_url: string | null;
          category: string;
          short_description: string;
          how_it_works: string;
          free_type: FreeType;
          free_details: string;
          pricing_notes: string | null;
          tags: string[];
          created_by: string | null;
          status: ToolStatus;
          moderation_notes: string | null;
          is_verified: boolean;
          avg_rating: number;
          review_count: number;
          click_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          url: string;
          logo_url?: string | null;
          category: string;
          short_description: string;
          how_it_works: string;
          free_type: FreeType;
          free_details: string;
          pricing_notes?: string | null;
          tags?: string[];
          created_by?: string | null;
          status?: ToolStatus;
          moderation_notes?: string | null;
          is_verified?: boolean;
          avg_rating?: number;
          review_count?: number;
          click_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          url?: string;
          logo_url?: string | null;
          category?: string;
          short_description?: string;
          how_it_works?: string;
          free_type?: FreeType;
          free_details?: string;
          pricing_notes?: string | null;
          tags?: string[];
          created_by?: string | null;
          status?: ToolStatus;
          moderation_notes?: string | null;
          is_verified?: boolean;
          avg_rating?: number;
          review_count?: number;
          click_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tool_reviews: {
        Row: {
          id: string;
          tool_id: string;
          user_id: string;
          rating: number;
          review_text: string | null;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tool_id: string;
          user_id: string;
          rating: number;
          review_text?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tool_id?: string;
          user_id?: string;
          rating?: number;
          review_text?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tool_bookmarks: {
        Row: {
          id: string;
          tool_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tool_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tool_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      tool_submissions: {
        Row: {
          id: string;
          submitted_by: string;
          name: string;
          url: string;
          category: string;
          short_description: string;
          how_it_works: string;
          free_type: FreeType;
          free_details: string;
          tags: string[];
          status: SubmissionStatus;
          moderation_notes: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          resource_type: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          submitted_by: string;
          name: string;
          url: string;
          category: string;
          short_description: string;
          how_it_works: string;
          free_type: FreeType;
          free_details: string;
          tags?: string[];
          status?: SubmissionStatus;
          moderation_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          resource_type?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          submitted_by?: string;
          name?: string;
          url?: string;
          category?: string;
          short_description?: string;
          how_it_works?: string;
          free_type?: FreeType;
          free_details?: string;
          tags?: string[];
          status?: SubmissionStatus;
          moderation_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          resource_type?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      platform_resources: {
        Row: {
          id: string;
          name: string;
          url: string;
          category: string;
          short_description: string;
          free_details: string;
          status: string;
          rejection_reason: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          url: string;
          category: string;
          short_description: string;
          free_details: string;
          status?: string;
          rejection_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          url?: string;
          category?: string;
          short_description?: string;
          free_details?: string;
          status?: string;
          rejection_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      tool_guides: {
        Row: {
          id: string;
          tool_id: string;
          summary: string;
          free_access_notes: string | null;
          requires_login: boolean;
          requires_api_key: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tool_id: string;
          summary: string;
          free_access_notes?: string | null;
          requires_login?: boolean;
          requires_api_key?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tool_id?: string;
          summary?: string;
          free_access_notes?: string | null;
          requires_login?: boolean;
          requires_api_key?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tool_guide_steps: {
        Row: {
          id: string;
          guide_id: string;
          step_order: number;
          title: string;
          description: string;
          image_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          guide_id: string;
          step_order: number;
          title: string;
          description: string;
          image_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          guide_id?: string;
          step_order?: number;
          title?: string;
          description?: string;
          image_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      tool_updates: {
        Row: {
          id: string;
          tool_id: string;
          changed_by: string | null;
          field_name: string;
          old_value: string | null;
          new_value: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tool_id: string;
          changed_by?: string | null;
          field_name: string;
          old_value?: string | null;
          new_value?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tool_id?: string;
          changed_by?: string | null;
          field_name?: string;
          old_value?: string | null;
          new_value?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      follows: {
        Row: {
          id: string;
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          follower_id: string;
          following_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          follower_id?: string;
          following_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      posts: {
        Row: {
          id: string;
          author_id: string;
          post_type: PostType;
          title: string | null;
          content: string;
          image_url: string | null;
          video_url: string | null;
          tags: string[];
          project_id: string | null;
          visibility: "public" | "followers";
          is_pinned: boolean;
          like_count: number;
          comment_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          post_type?: PostType;
          title?: string | null;
          content: string;
          image_url?: string | null;
          video_url?: string | null;
          tags?: string[];
          project_id?: string | null;
          visibility?: "public" | "followers";
          is_pinned?: boolean;
          like_count?: number;
          comment_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          post_type?: PostType;
          title?: string | null;
          content?: string;
          image_url?: string | null;
          video_url?: string | null;
          tags?: string[];
          project_id?: string | null;
          visibility?: "public" | "followers";
          is_pinned?: boolean;
          like_count?: number;
          comment_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      post_likes: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      post_comments: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      post_saves: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      resource_saves: {
        Row: {
          id: string;
          resource_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          resource_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          resource_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      feed_events: {
        Row: {
          id: string;
          user_id: string;
          post_id: string;
          event_type: "impression" | "open";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          post_id: string;
          event_type: "impression" | "open";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          post_id?: string;
          event_type?: "impression" | "open";
          created_at?: string;
        };
        Relationships: [];
      };
      post_collaborators: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      project_milestones: {
        Row: {
          id: string;
          project_id: string;
          title: string;
          description: string | null;
          occurred_on: string;
          version: string | null;
          link: string | null;
          image_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          title: string;
          description?: string | null;
          occurred_on?: string;
          version?: string | null;
          link?: string | null;
          image_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          title?: string;
          description?: string | null;
          occurred_on?: string;
          version?: string | null;
          link?: string | null;
          image_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string | null;
          category: string | null;
          status: ProjectStatus;
          review_status: ProjectReviewStatus;
          cover_url: string | null;
          video_url: string | null;
          screenshots: string[];
          demo_url: string | null;
          github_url: string | null;
          other_url: string | null;
          technologies: string[];
          tools_used: string[];
          problem: string | null;
          audience: string | null;
          architecture: string | null;
          learned: string | null;
          failures: string | null;
          remaining: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description?: string | null;
          category?: string | null;
          status?: ProjectStatus;
          review_status?: ProjectReviewStatus;
          cover_url?: string | null;
          video_url?: string | null;
          screenshots?: string[];
          demo_url?: string | null;
          github_url?: string | null;
          other_url?: string | null;
          technologies?: string[];
          tools_used?: string[];
          problem?: string | null;
          audience?: string | null;
          architecture?: string | null;
          learned?: string | null;
          failures?: string | null;
          remaining?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          description?: string | null;
          category?: string | null;
          status?: ProjectStatus;
          review_status?: ProjectReviewStatus;
          cover_url?: string | null;
          video_url?: string | null;
          screenshots?: string[];
          demo_url?: string | null;
          github_url?: string | null;
          other_url?: string | null;
          technologies?: string[];
          tools_used?: string[];
          problem?: string | null;
          audience?: string | null;
          architecture?: string | null;
          learned?: string | null;
          failures?: string | null;
          remaining?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_members: {
        Row: {
          id: string;
          project_id: string;
          user_id: string;
          role: "owner" | "contributor";
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          user_id: string;
          role?: "owner" | "contributor";
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          user_id?: string;
          role?: "owner" | "contributor";
          created_at?: string;
        };
        Relationships: [];
      };
      project_feedback: {
        Row: {
          id: string;
          project_id: string;
          user_id: string;
          feedback_type: FeedbackType;
          content: string;
          status: FeedbackStatus;
          owner_response: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          user_id: string;
          feedback_type?: FeedbackType;
          content: string;
          status?: FeedbackStatus;
          owner_response?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          user_id?: string;
          feedback_type?: FeedbackType;
          content?: string;
          status?: FeedbackStatus;
          owner_response?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          type: ConversationType;
          title: string | null;
          created_by: string | null;
          project_id: string | null;
          theme_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          type?: ConversationType;
          title?: string | null;
          created_by?: string | null;
          project_id?: string | null;
          theme_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          type?: ConversationType;
          title?: string | null;
          created_by?: string | null;
          project_id?: string | null;
          theme_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      conversation_members: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          role: "owner" | "member";
          joined_at: string;
          last_read_at: string | null;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          role?: "owner" | "member";
          joined_at?: string;
          last_read_at?: string | null;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          user_id?: string;
          role?: "owner" | "member";
          joined_at?: string;
          last_read_at?: string | null;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          actor_id: string | null;
          type: NotificationType;
          entity_id: string | null;
          body: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          actor_id?: string | null;
          type: NotificationType;
          entity_id?: string | null;
          body?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          actor_id?: string | null;
          type?: NotificationType;
          entity_id?: string | null;
          body?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      push_device_tokens: {
        Row: {
          id: string;
          user_id: string;
          token: string;
          platform: string;
          app_version: string | null;
          is_active: boolean;
          last_seen_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          token: string;
          platform?: string;
          app_version?: string | null;
          is_active?: boolean;
          last_seen_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          token?: string;
          platform?: string;
          app_version?: string | null;
          is_active?: boolean;
          last_seen_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      approve_submission: {
        Args: { submission_id: string; moderation_comment?: string };
        Returns: string;
      };
      reject_submission: {
        Args: { submission_id: string; moderation_comment?: string };
        Returns: void;
      };
      increment_tool_click: {
        Args: { target_tool_id: string };
        Returns: void;
      };
      set_admin_by_email: {
        Args: { target_email: string };
        Returns: void;
      };
      follow_user: {
        Args: { target_profile_id: string };
        Returns: void;
      };
      unfollow_user: {
        Args: { target_profile_id: string };
        Returns: void;
      };
      is_following: {
        Args: { target_profile_id: string };
        Returns: boolean;
      };
      get_or_create_direct_conversation: {
        Args: { other_user: string };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type ToolWithStats = Database["public"]["Tables"]["tools"]["Row"];

export type ReviewWithProfile = Database["public"]["Tables"]["tool_reviews"]["Row"] & {
  profiles: Pick<Database["public"]["Tables"]["profiles"]["Row"], "full_name" | "avatar_url"> | null;
};

export type SocialProfile = Database["public"]["Tables"]["profiles"]["Row"];
export type Post = Database["public"]["Tables"]["posts"]["Row"];
export type PostLike = Database["public"]["Tables"]["post_likes"]["Row"];
export type PostComment = Database["public"]["Tables"]["post_comments"]["Row"];
export type PostSave = Database["public"]["Tables"]["post_saves"]["Row"];
export type ResourceSave = Database["public"]["Tables"]["resource_saves"]["Row"];
export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type ProjectMember = Database["public"]["Tables"]["project_members"]["Row"];
export type ProjectMilestone = Database["public"]["Tables"]["project_milestones"]["Row"];
export type ProjectFeedback = Database["public"]["Tables"]["project_feedback"]["Row"];
export type Conversation = Database["public"]["Tables"]["conversations"]["Row"];
export type ConversationMember = Database["public"]["Tables"]["conversation_members"]["Row"];
export type Message = Database["public"]["Tables"]["messages"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];
export type Follow = Database["public"]["Tables"]["follows"]["Row"];
export type ConnectedAccount = Database["public"]["Tables"]["connected_accounts"]["Row"];
export type ProjectRepoSnapshot = Database["public"]["Tables"]["project_repo_snapshots"]["Row"];

// Joined shapes
export type PostCollaborator = {
  profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
};

export type PostWithAuthor = Post & {
  profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
  projects: Pick<Project, "id" | "title"> | null;
  /** Present when the query joins post_collaborators (feed, profile, detail). */
  post_collaborators?: PostCollaborator[] | null;
};

export type CommentWithAuthor = PostComment & {
  profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
};

export type ProjectWithOwner = Project & {
  profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
};

export type FeedbackWithAuthor = ProjectFeedback & {
  profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
};

export type MessageWithSender = Message & {
  profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
};

export type NotificationWithActor = Notification & {
  profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
};

export type ConversationListItem = Conversation & {
  conversation_members: {
    user_id: string;
    profiles: Pick<SocialProfile, "id" | "username" | "full_name" | "avatar_url"> | null;
  }[];
  messages: { content: string; created_at: string; sender_id: string } | null;
};
