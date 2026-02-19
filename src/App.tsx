import { useState } from "react";
import useSWR from "swr";
import useSWRMutation from "swr/mutation";
import { SWRConfig } from "swr";
import { SWRDevTools, swrDevToolsMiddleware } from "swr-devtools-community";
import "./App.css";

type Post = { id: number; userId: number; title: string; body: string };
type User = { id: number; name: string; username: string; email: string };

const fetcher = async <T,>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
};

// 1. Simple list fetch
function PostList() {
  const { data: posts, error, isLoading } = useSWR<Post[]>(
    "https://jsonplaceholder.typicode.com/posts?_limit=8",
    fetcher,
  );

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Posts</h2>
        <span className="badge">useSWR</span>
      </div>
      <p className="card-desc">Fetches and caches a list of posts automatically.</p>
      <div className="card-body">
        {error ? (
          <p className="error-text">Failed to load posts.</p>
        ) : (
          <ul className="post-list">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <li key={i}>
                    <span className="skeleton-line" style={{ width: `${50 + (i % 3) * 20}%` }} />
                  </li>
                ))
              : posts?.map((post) => (
                  <li key={post.id}>
                    <span className="post-id">#{post.id}</span>
                    {post.title.substring(0, 42)}…
                  </li>
                ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// 2. Dynamic key — SWR refetches & caches per key
function PostDetails() {
  const [postId, setPostId] = useState(1);
  const { data: post, error, isLoading } = useSWR<Post>(
    `https://jsonplaceholder.typicode.com/posts/${postId}`,
    fetcher,
    { keepPreviousData: true },
  );

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Post Detail</h2>
        <span className="badge">Dynamic Key</span>
      </div>
      <p className="card-desc">
        Key changes on navigation — SWR refetches and caches per key.
        Previous data stays visible while the next loads.
      </p>
      <div className="nav-row">
        <button onClick={() => setPostId((p) => p - 1)} disabled={postId <= 1}>
          ← Prev
        </button>
        <span className="nav-pill">Post #{postId}</span>
        <button onClick={() => setPostId((p) => p + 1)} disabled={postId >= 100}>
          Next →
        </button>
      </div>
      <div className="card-body">
        {error ? (
          <p className="error-text">Failed to load post.</p>
        ) : (
          <>
            {/* pre is always in the DOM — visibility toggled to prevent layout shift */}
            <pre
              className="json-view"
              style={{ visibility: isLoading ? "hidden" : "visible" }}
            >
              {JSON.stringify(post, null, 2)}
            </pre>
            {isLoading && <span className="loading-hint">Loading…</span>}
          </>
        )}
      </div>
    </div>
  );
}

// 3. Dependent queries — posts only fetch after user loads
function UserPosts() {
  const [userId, setUserId] = useState(1);

  const { data: user, isLoading: userLoading } = useSWR<User>(
    `https://jsonplaceholder.typicode.com/users/${userId}`,
    fetcher,
    { keepPreviousData: true },
  );

  const { data: posts, isLoading: postsLoading } = useSWR<Post[]>(
    user ? `https://jsonplaceholder.typicode.com/posts?userId=${user.id}&_limit=4` : null,
    fetcher,
    { keepPreviousData: true },
  );

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">User + Posts</h2>
        <span className="badge">Dependent</span>
      </div>
      <p className="card-desc">
        Posts fetch only after the user resolves — null key suspends the second request.
      </p>
      <div className="nav-row">
        <button onClick={() => setUserId((p) => p - 1)} disabled={userId <= 1}>
          ← Prev
        </button>
        <span className="nav-pill">User #{userId}</span>
        <button onClick={() => setUserId((p) => p + 1)} disabled={userId >= 10}>
          Next →
        </button>
      </div>
      <div className="card-body">
        <div className="user-label">
          {userLoading ? <span className="skeleton-word" /> : <strong>{user?.name}</strong>}
        </div>
        <ul className="post-list">
          {postsLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <li key={i}>
                  <span
                    className="skeleton-line"
                    style={{ width: `${55 + (i % 2) * 25}%` }}
                  />
                </li>
              ))
            : posts?.map((p) => (
                <li key={p.id}>
                  <span className="post-id">#{p.id}</span>
                  {p.title.substring(0, 38)}…
                </li>
              ))}
        </ul>
      </div>
    </div>
  );
}

// 4. On-demand mutation with useSWRMutation
function MutationExample() {
  const [title, setTitle] = useState("My new post");

  const { trigger, isMutating, data, reset } = useSWRMutation(
    "https://jsonplaceholder.typicode.com/posts",
    async (url, { arg }: { arg: string }) => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify({ title: arg, body: "Demo body content.", userId: 1 }),
      });
      if (!res.ok) throw new Error("Failed to create post");
      return res.json() as Promise<Post>;
    },
  );

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Create Post</h2>
        <span className="badge">useSWRMutation</span>
      </div>
      <p className="card-desc">
        Triggers a POST request on demand. Mutation state (isMutating, data, error)
        is tracked separately from the cache.
      </p>
      <div className="card-body">
        <div className="input-row">
          <input
            className="text-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Post title"
          />
          <button
            onClick={() => trigger(title)}
            disabled={isMutating || !title.trim()}
          >
            {isMutating ? "Posting…" : "Create"}
          </button>
        </div>
        {data && (
          <div className="result-box">
            <div className="result-header">
              <span>Created</span>
              <button className="clear-btn" onClick={reset}>×</button>
            </div>
            <div><strong>ID:</strong> {data.id}</div>
            <div><strong>Title:</strong> {data.title}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function App() {
  return (
    <SWRConfig value={{ use: [swrDevToolsMiddleware] }}>
      <div className="app">
        <div className="app-header">
          <h1>SWR DevTools Demo</h1>
          <p>Open the panel below to inspect cache, queries, and mutations in real time.</p>
        </div>
        <div className="grid">
          <PostList />
          <PostDetails />
          <MutationExample />
          <UserPosts />
        </div>
        <SWRDevTools />
      </div>
    </SWRConfig>
  );
}

export default App;
