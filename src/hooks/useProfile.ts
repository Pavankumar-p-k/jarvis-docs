import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PUBLIC_PROFILE_COLUMNS } from "@/lib/profile-columns";
import type { SocialProfile } from "@/shared/types";

export function useProfile(userId: string | null) {
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: err } = await supabase
      .from("profiles")
      .select(PUBLIC_PROFILE_COLUMNS)
      .eq("id", userId)
      .single();
    if (err) {
      setError(err.message);
    } else {
      setProfile(data as unknown as SocialProfile);
      setError(null);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { profile, loading, error, reload: load };
}

export function useProfileByUsername(username: string | null) {
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!username) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: err } = await supabase
      .from("profiles")
      .select(PUBLIC_PROFILE_COLUMNS)
      .eq("username", username)
      .single();
    if (err) {
      setError(err.message);
    } else {
      setProfile(data as unknown as SocialProfile);
      setError(null);
    }
    setLoading(false);
  }, [username]);

  useEffect(() => {
    void load();
  }, [load]);

  return { profile, loading, error, reload: load };
}

export function useFollow(targetProfileId: string | null | undefined) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function check() {
      if (!targetProfileId) return;
      const { data } = await supabase.rpc("is_following", {
        target_profile_id: targetProfileId,
      });
      if (mounted) setIsFollowing(Boolean(data));
    }
    void check();
    return () => {
      mounted = false;
    };
  }, [targetProfileId]);

  const toggle = useCallback(async () => {
    if (!targetProfileId || isToggling) return;
    setIsToggling(true);
    setError(null);
    const next = !isFollowing;
    setIsFollowing(next);

    const { error: rpcError } = await supabase.rpc(
      next ? "follow_user" : "unfollow_user",
      { target_profile_id: targetProfileId }
    );

    if (rpcError) {
      setIsFollowing(!next);
      setError(rpcError.message);
    }
    setIsToggling(false);
  }, [targetProfileId, isFollowing, isToggling]);

  return { isFollowing, isToggling, error, toggle };
}

export function useFollowCounts(profileId: string | null | undefined) {
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);

  const load = useCallback(async () => {
    if (!profileId) return;
    const [followersRes, followingRes] = await Promise.all([
      supabase
        .from("follows")
        .select("id", { count: "exact", head: true })
        .eq("following_id", profileId),
      supabase
        .from("follows")
        .select("id", { count: "exact", head: true })
        .eq("follower_id", profileId),
    ]);
    setFollowers(followersRes.count ?? 0);
    setFollowing(followingRes.count ?? 0);
  }, [profileId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { followers, following, reload: load };
}
