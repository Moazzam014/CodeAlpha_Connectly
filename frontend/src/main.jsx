import { useState, useEffect, useContext, createContext } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useParams,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import {
  House,
  Users,
  Bell,
  UserRound,
  Settings,
  LogOut,
  Search,
  Compass,
  Heart,
  MessageCircle,
  Pencil,
  Trash2,
  Send,
  Sparkles,
  ArrowRight,
  Inbox,
} from "lucide-react";
import Auth, { Brand } from "./Auth";
import { api } from "./api";
import "./style.css";
const Context = createContext(null);
const date = (value) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
function useData(path) {
  const { version } = useContext(Context);
  const [state, set] = useState({});
  useEffect(() => {
    let active = true;
    if (path)
      api(path)
        .then((data) => {
          if (active) set({ path, data });
        })
        .catch((e) => {
          if (active) set({ path, error: e.message });
        });
    return () => {
      active = false;
    };
  }, [path, version]);
  return state.path === path ? state : {};
}
function Empty({ children }) {
  return (
    <div className="card empty">
      <Inbox />
      {children}
    </div>
  );
}
function Pending({ state }) {
  return <p role="status">{state.error || "Loading…"}</p>;
}
function Person({ user }) {
  return (
    <Link className="person" to={"/users/" + user.id}>
      <b className="avatar">
        {user.name
          .split(/\s+/)
          .slice(0, 2)
          .map((s) => s[0])
          .join("")
          .toUpperCase()}
      </b>
      <span>
        {user.name}
        <small>@{user.username}</small>
      </span>
    </Link>
  );
}
function Editor({ path, initial = "", close, comment = false }) {
  const { act } = useContext(Context);
  const [text, set] = useState(initial),
    [saving, save] = useState(false);
  return (
    <form
      className="editor"
      onSubmit={async (e) => {
        e.preventDefault();
        save(true);
        if (await act(path, initial ? "PATCH" : "POST", { text })) {
          set("");
          close?.();
        }
        save(false);
      }}
    >
      <textarea
        aria-label={comment ? "Comment" : "Post text"}
        maxLength={comment ? 500 : 1500}
        value={text}
        onChange={(e) => set(e.target.value)}
        placeholder={comment ? "Add a comment…" : "What’s on your mind?"}
        required
      />
      <div className="row">
        <small>
          {text.length} / {comment ? 500 : 1500}
        </small>
        {close && (
          <button type="button" className="plain" onClick={close}>
            Cancel
          </button>
        )}
        <button disabled={!text.trim() || saving}>
          <Send />
          {initial ? "Save" : comment ? "Comment" : "Post"}
        </button>
      </div>
    </form>
  );
}
function Post({ p, detail = false }) {
  const { me, act } = useContext(Context);
  const [edit, set] = useState(false);
  const path = "/posts/" + p.id,
    liked = p.likes.length > 0;
  const navigate = useNavigate();
  function remove(url, label) {
    return (
      <button
        className="plain"
        aria-label={"Delete " + label}
        onClick={async () => {
          if (
            confirm("Delete this " + label + "?") &&
            (await act(url, "DELETE")) &&
            detail &&
            label === "post"
          )
            navigate("/");
        }}
      >
        <Trash2 />
      </button>
    );
  }
  return (
    <article className="card">
      <div className="row">
        <Person user={p.user} />
        {me.id === p.userId && (
          <>
            <button
              aria-label="Edit post"
              className="plain"
              onClick={() => set(!edit)}
            >
              <Pencil />
            </button>
            {remove(path, "post")}
          </>
        )}
      </div>
      <Link className="time" to={path}>
        {date(p.createdAt)} {p.updatedAt !== p.createdAt && "· Edited"}
      </Link>
      {edit ? (
        <Editor initial={p.text} path={path} close={() => set(false)} />
      ) : (
        <p className="copy">{p.text}</p>
      )}
      <div className="actions">
        <button
          aria-pressed={liked}
          className="plain"
          onClick={() => act(path + "/like", liked ? "DELETE" : "PUT")}
        >
          <Heart fill={liked ? "currentColor" : "none"} />
          {p._count.likes} {liked ? "Unlike" : "Like"}
        </button>
        <Link to={path}>
          <MessageCircle />
          {p._count.comments} Comments
        </Link>
      </div>
      {detail && (
        <section>
          <Editor path={path + "/comments"} comment />
          {!p.comments.length && <p>No comments yet.</p>}
          {p.comments.map((c) => (
            <div key={c.id} className="comment">
              <div className="row">
                <Person user={c.user} />
                {me.id === c.userId && remove("/comments/" + c.id, "comment")}
              </div>
              <small>{date(c.createdAt)}</small>
              <p className="copy">{c.text}</p>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
function Detail() {
  const state = useData("/posts/" + useParams().id);
  return state.data ? (
    <Post detail p={state.data} />
  ) : (
    <Pending state={state} />
  );
}
function Feed({
  filter = "",
  before,
  empty = "No posts yet. Share the first update.",
}) {
  const state = useData(
    "/posts?" + filter + (before ? "&before=" + before : ""),
  );
  const [more, set] = useState(false);
  if (!state.data) return <Pending state={state} />;
  const posts = state.data;
  return (
    <>
      {posts.map((p) => (
        <Post key={p.id} p={p} />
      ))}
      {posts.length === 15 &&
        (more ? (
          <Feed filter={filter} before={posts.at(-1).id} />
        ) : (
          <button onClick={() => set(true)}>Load more</button>
        ))}
      {!before && !posts.length && <Empty>{empty}</Empty>}
    </>
  );
}
function People({ path }) {
  const state = useData(path);
  return state.data ? (
    <section className="card people">
      {state.data.length
        ? state.data.map((u) => <Person key={u.id} user={u} />)
        : "No people found."}
    </section>
  ) : (
    <Pending state={state} />
  );
}
function Profile() {
  const path = "/users/" + useParams().id;
  const state = useData(path);
  const { me, act } = useContext(Context);
  const [list, set] = useState("");
  if (!state.data) return <Pending state={state} />;
  const u = state.data,
    following = u.followers.length > 0;
  return (
    <>
      <section className="card profile">
        <div className="row">
          <Person user={u} />
          {me.id === u.id ? (
            <Link className="link" to="/settings">
              Edit profile
            </Link>
          ) : (
            <button
              onClick={() =>
                act(path + "/follow", following ? "DELETE" : "PUT")
              }
            >
              {following ? "Unfollow" : "Follow"}
            </button>
          )}
        </div>
        <p className="copy">{u.bio || "No bio yet."}</p>
        <small>Joined {new Date(u.createdAt).toLocaleDateString()}</small>
        <div className="actions">
          {Object.entries(u._count).map(([key, count]) => (
            <button
              key={key}
              className="plain"
              aria-pressed={key === (list || "posts")}
              onClick={() => set(key === "posts" ? "" : key)}
            >
              {count} {key}
            </button>
          ))}
        </div>
      </section>
      {list ? (
        <People path={path + "/" + list} />
      ) : (
        <Feed filter={"author=" + u.id} empty="No published posts yet." />
      )}
    </>
  );
}
function Preferences() {
  const { me, act } = useContext(Context),
    navigate = useNavigate();
  return (
    <form
      className="card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await act("/me", "PATCH", Object.fromEntries(new FormData(e.target)))
        )
          navigate("/users/" + me.id);
      }}
    >
      <h3>Edit profile</h3>
      <label>
        Display name
        <input required name="name" maxLength={50} defaultValue={me.name} />
      </label>
      <label>
        Biography
        <textarea name="bio" maxLength={240} defaultValue={me.bio} />
      </label>
      <button>Save changes</button>
    </form>
  );
}
function Alerts() {
  const { alerts, act } = useContext(Context);
  const read = (id) => act("/notifications/" + id, "PATCH");
  if (!alerts.length) return <Empty>No notifications yet.</Empty>;
  return (
    <section className="card">
      <button className="link" onClick={() => read("all")}>
        Mark all as read
      </button>
      {alerts.map((n) => (
        <div key={n.id} className="notice">
          <Link
            onClick={() => read(n.id)}
            to={n.postId ? "/posts/" + n.postId : "/users/" + n.actorId}
          >
            <strong>{n.actor.name}</strong>{" "}
            {
              {
                like: "liked your post",
                comment: "commented on your post",
                follow: "followed you",
              }[n.kind]
            }
            <small>{date(n.createdAt)}</small>
          </Link>
          {!n.read && (
            <button className="link" onClick={() => read(n.id)}>
              Mark read
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
function Discover() {
  const [ai, choose] = useState(false),
    [q, set] = useState(""),
    [term, search] = useState(""),
    [result, display] = useState(),
    [loading, wait] = useState(false);
  const info = useData("/ai").data;
  const { version } = useContext(Context);
  useEffect(() => display(null), [version]);
  async function submit(e) {
    e.preventDefault();
    search(q.trim());
    display(null);
    if (ai) {
      wait(true);
      try {
        display(await api("/discover", "POST", { q }));
      } catch (e) {
        display({ error: e.message });
      } finally {
        wait(false);
      }
    }
  }
  return (
    <>
      <form className="card" onSubmit={submit}>
        <div className="tabs">
          {["Keyword search", "AI Discover"].map((label, i) => (
            <button
              key={label}
              type="button"
              disabled={loading}
              className={ai === !!i ? "" : "plain"}
              onClick={() => {
                choose(!!i);
                search("");
                display(null);
              }}
            >
              {i ? <Sparkles /> : <Search />}
              {label}
            </button>
          ))}
        </div>
        {ai && (
          <p>
            {!info
              ? "Checking models…"
              : info.model && info.chat
                ? "Local AI available"
                : info.model
                  ? "Semantic search only"
                  : "AI unavailable · keyword fallback"}
          </p>
        )}
        <div className="row">
          <input
            type="search"
            aria-label="Search"
            required
            maxLength={ai ? 300 : 100}
            placeholder={
              ai ? "Ask about community posts" : "Search people and posts"
            }
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <button disabled={loading || !q.trim()} aria-label="Submit search">
            <Search />
          </button>
        </div>
        {ai && (
          <div className="suggest">
            {[
              "Python basics",
              "Interview preparation",
              "Database performance",
            ].map((s) => (
              <button
                key={s}
                type="button"
                className="link"
                onClick={() => set(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </form>
      {loading && <p role="status">Searching posts and checking sources…</p>}
      {!ai && term && (
        <div key={term}>
          <h3>People</h3>
          <People path={"/users?q=" + encodeURIComponent(term)} />
          <h3>Posts</h3>
          <Feed
            filter={"q=" + encodeURIComponent(term)}
            empty="No matching posts."
          />
        </div>
      )}
      {result &&
        (result.error ? (
          <p role="alert">{result.error}</p>
        ) : (
          <>
            <small>{result.mode}</small>
            {result.summary ? (
              <section className="card summary">
                <h3>AI-generated summary · extract</h3>
                <p>{result.summary.summary}</p>
                <Link className="link" to={"/posts/" + result.summary.sourceId}>
                  Source #{result.summary.sourceId}
                </Link>
              </section>
            ) : (
              <p>No verified AI summary available.</p>
            )}
            {result.posts.length ? (
              result.posts.map((p) => <Post key={p.id} p={p} />)
            ) : (
              <Empty>No relevant posts found.</Empty>
            )}
          </>
        ))}
    </>
  );
}
function App() {
  const [me, set] = useState(),
    [version, bump] = useState(0),
    [error, warn] = useState(""),
    [alerts, update] = useState([]);
  const location = useLocation(),
    navigate = useNavigate();
  async function refresh() {
    try {
      set(await api("/session"));
    } catch (e) {
      set(null);
      if (e.message !== "Please sign in") warn(e.message);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!me) return;
    let active = true;
    const load = () =>
      api("/notifications")
        .then((data) => {
          if (active) update(data);
        })
        .catch((e) => {
          if (active) warn(e.message);
        });
    load();
    const timer = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [me, version, location.key]);
  async function act(path, method, data) {
    try {
      warn("");
      await api(path, method, data);
      if (path === "/logout") {
        update([]);
        set(null);
        navigate("/");
      } else if (!(
        method === "DELETE" &&
        location.pathname === path &&
        path.startsWith("/posts/")
      )) {
        if (path === "/me") await refresh();
        bump((v) => v + 1);
      }
      return true;
    } catch (e) {
      warn(e.message);
      if (e.message === "Please sign in") set(null);
      return false;
    }
  }
  if (me === undefined) return <p>Loading Connectly…</p>;
  if (!me)
    return (
      <>
        {error && <p role="alert">{error}</p>}
        <Auth
          refresh={() => {
            warn("");
            return refresh();
          }}
        />
      </>
    );
  const unread = alerts.filter((n) => !n.read).length;
  const links = [
    ["/", House, "Home"],
    ["/following", Users, "Following"],
    ["/discover", Compass, "Discover"],
    ["/notifications", Bell, "Notifications"],
    ["/users/" + me.id, UserRound, "Profile"],
    ["/settings", Settings, "Settings"],
  ];
  return (
    <Context.Provider value={{ me, version, act, alerts }}>
      <div className="layout">
        <header>
          <Brand />
          <nav>
            {links.map(([path, Icon, label]) => (
              <NavLink key={path} to={path} aria-label={label}>
                <Icon />
                <span>{label}</span>
                {label === "Notifications" && unread > 0 && <b>{unread}</b>}
              </NavLink>
            ))}
          </nav>
          <button
            className="plain"
            aria-label="Logout"
            onClick={() => act("/logout", "POST")}
          >
            <LogOut />
            <span>Logout</span>
          </button>
        </header>
        <main key={location.pathname}>
          <h2>
            {links.find((l) => l[0] === location.pathname)?.[2] ||
              (location.pathname.startsWith("/users") ? "Profile" : "Post")}
          </h2>
          {error && <p role="alert">{error}</p>}
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <section className="card">
                    <Person user={me} />
                    <Editor path="/posts" />
                  </section>
                  <h3>Community feed</h3>
                  <Feed />
                </>
              }
            />
            <Route
              path="/following"
              element={
                <Feed
                  filter="following=1"
                  empty="Follow people in Discover to see their posts here."
                />
              }
            />
            <Route path="/posts/:id" element={<Detail />} />
            <Route path="/users/:id" element={<Profile />} />
            <Route path="/settings" element={<Preferences />} />
            <Route path="/notifications" element={<Alerts />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
        <aside>
          <section className="card">
            <Sparkles />
            <h3>Connectly Discover</h3>
            <p>
              Find people by name or search community posts by meaning with
              local AI.
            </p>
            <Link className="link" to="/discover">
              Explore posts <ArrowRight />
            </Link>
          </section>
          <small>Posts are visible to all signed-in members.</small>
        </aside>
      </div>
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
