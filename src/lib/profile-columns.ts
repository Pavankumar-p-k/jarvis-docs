/**
 * Columns the mobile app may read from `profiles`.
 *
 * `select("*")` no longer works: the database deliberately withholds `email`,
 * `portfolio_html` and `portfolio_storage_path`, and `*` expands to every
 * column, so the whole statement is denied ("permission denied for table
 * profiles"). Column-level grants require explicit column lists.
 *
 * This is every public profile column except the three withheld ones, so
 * behaviour is unchanged. Nothing in the mobile app reads the withheld columns
 * (its `user.email` comes from the Supabase auth session, not this table).
 *
 * Keep in sync with the web app's equivalent lists if the profiles schema gains
 * or loses a public column.
 */
export const PUBLIC_PROFILE_COLUMNS = [
  "id",
  "username",
  "full_name",
  "avatar_url",
  "bio",
  "role",
  "branch",
  "year",
  "college",
  "skills",
  "tools_used",
  "interests",
  "currently_building",
  "looking_for",
  "link_github",
  "link_leetcode",
  "link_kaggle",
  "link_hackerrank",
  "link_linkedin",
  "link_instagram",
  "link_portfolio",
  "link_youtube",
  "link_x",
  "link_other",
  "show_links",
  "message_privacy",
  "portfolio_enabled",
  "portfolio_type",
  "portfolio_external_url",
  "portfolio_updated_at",
  "created_at",
  "updated_at",
].join(", ");
