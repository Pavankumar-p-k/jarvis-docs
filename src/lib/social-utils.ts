import type { FeedbackStatus, PostType, ProjectStatus } from "@/lib/types";

export function timeAgo(value: string): string {
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);

  if (seconds < 60) {
    return "just now";
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days}d ago`;
  }

  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export const POST_TYPE_LABELS: Record<PostType, string> = {
  normal: "Post",
  project: "Project",
  achievement: "Achievement",
  course_completion: "Course Completed",
  learning_update: "Learning Update",
  project_update: "Project Update",
};

export const POST_TYPE_BADGES: Record<PostType, string> = {
  normal: "pill-neutral",
  project: "pill-accent",
  achievement: "pill-success",
  course_completion: "pill-success",
  learning_update: "pill-neutral",
  project_update: "pill-accent",
};

export const PROJECT_STATUS_BADGES: Record<ProjectStatus, string> = {
  idea: "pill-neutral",
  planning: "pill-neutral",
  building: "pill-accent",
  testing: "pill-accent",
  shipped: "pill-success",
  completed: "pill-success",
  maintaining: "pill-neutral",
  archived: "pill-neutral",
};

/** Lifecycle display order (Phase A). `completed` is the legacy alias of shipped. */
export const PROJECT_LIFECYCLE: ProjectStatus[] = [
  "idea",
  "planning",
  "building",
  "testing",
  "shipped",
  "maintaining",
  "archived",
];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  idea: "Idea",
  planning: "Planning",
  building: "Building",
  testing: "Testing",
  shipped: "Shipped",
  completed: "Completed",
  maintaining: "Maintaining",
  archived: "Archived",
};

export const PROJECT_CATEGORIES = ["AI", "Web", "Mobile", "IoT", "Research", "Other"];

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  fixed: "Fixed",
  closed: "Closed",
};

export const FEEDBACK_TYPE_LABELS: Record<string, string> = {
  bug: "Bug",
  suggestion: "Suggestion",
  question: "Question",
  improvement: "Improvement",
};

/** Quick-pick tags offered when the caption composer sees a `#`. */
export const POST_TAG_SUGGESTIONS = [
  "certificate",
  "achievement",
  "project",
  "hackathon",
  "internship",
  "opensource",
  "learning",
  "buildinpublic",
  "ai",
  "webdev",
  "mobile",
  "design",
  "python",
  "javascript",
  "data",
  "college",
];

/**
 * Pull unique, lowercased hashtags out of a caption. Accepts letters, digits
 * and underscores, ignores a lone `#`, and caps the result at 8 (the schema
 * limit) while preserving first-seen order.
 */
export function extractHashtags(text: string, limit = 8): string[] {
  const found = text.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of found) {
    const tag = raw.slice(1).toLowerCase();
    if (!tag || seen.has(tag)) {
      continue;
    }
    seen.add(tag);
    tags.push(tag);
    if (tags.length >= limit) {
      break;
    }
  }
  return tags;
}

/** Pull `@username` mentions out of a caption (lowercased, unique, ordered). */
export function extractMentions(text: string): string[] {
  const found = text.match(/@([A-Za-z0-9_.]{2,30})/g) ?? [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const raw of found) {
    const name = raw.slice(1).toLowerCase();
    if (!name || seen.has(name)) {
      continue;
    }
    seen.add(name);
    names.push(name);
  }
  return names;
}

