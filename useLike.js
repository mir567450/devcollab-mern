import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

/**
 * Like / unlike a post with an optimistic update.
 * `post` needs { id, likeCount, likedByMe } (as returned by the posts API).
 */
export default function useLike(post) {
  const [state, setState] = useState({ liked: !!post.likedByMe, count: post.likeCount ?? 0 });
  const [busy, setBusy] = useState(false);

  // Keep in sync if the parent hands us fresh data (e.g. after a refresh)
  useEffect(() => {
    setState({ liked: !!post.likedByMe, count: post.likeCount ?? 0 });
  }, [post.id, post.likedByMe, post.likeCount]);

  const toggle = useCallback(async () => {
    if (busy) return;
    const previous = state;
    setBusy(true);
    setState({ liked: !previous.liked, count: Math.max(0, previous.count + (previous.liked ? -1 : 1)) });

    try {
      const url = `/api/posts/${post.id}/like`;
      const result = previous.liked ? await api.del(url) : await api.put(url);
      setState({ liked: result.liked, count: result.likeCount }); // trust the server's count
    } catch (error) {
      setState(previous); // roll back
      alert(error.message || 'Unable to update your like.');
    } finally {
      setBusy(false);
    }
  }, [busy, state, post.id]);

  return { liked: state.liked, count: state.count, busy, toggle };
}
