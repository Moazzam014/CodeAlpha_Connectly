import { useState } from "react";
import {
  MessagesSquare,
  Heart,
  Send,
  AtSign,
  ArrowRight,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  UserRound,
} from "lucide-react";
import { api } from "./api";
export function Brand() {
  return (
    <div className="brand">
      <i>
        <MessagesSquare size={23} />
      </i>
      Connectly
    </div>
  );
}
export default function Auth({ refresh }) {
  const [register, toggle] = useState(false),
    [visible, show] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(
        register ? "/register" : "/login",
        "POST",
        Object.fromEntries(new FormData(e.target)),
      );
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <section className="intro">
        <Brand />
        <div className="art" aria-hidden="true">
          <div className="orbit">
            <span>
              <MessagesSquare size={70} />
            </span>
            <i>
              <Heart fill="currentColor" />
            </i>
            <i>
              <Send />
            </i>
            <i>
              <AtSign />
            </i>
          </div>
        </div>
        <div>
          <h2>Stay in the loop.</h2>
          <p>
            Share an update, follow people you know and discover conversations
            that matter to you.
          </p>
        </div>
      </section>
      <section className="entry">
        <Brand />
        <form key={register} onSubmit={submit}>
          <h1>{register ? "Create your account" : "Welcome back"}</h1>
          <p>
            {register
              ? "Join the Connectly community."
              : "Sign in to your Connectly account."}
          </p>
          {[
            ["name", "Display name", UserRound],
            ["username", "Username", AtSign],
            ["email", "Email address", Mail],
            ["password", "Password", LockKeyhole],
            ["confirmation", "Confirm password", LockKeyhole],
          ]
            .filter(([key]) => register || ["email", "password"].includes(key))
            .map(([key, label, Icon]) => {
              const secret = ["password", "confirmation"].includes(key);
              return (
                <label key={key}>
                  {label}
                  <div className="field">
                    <Icon size={18} />
                    <input
                      name={key}
                      aria-label={label}
                      placeholder={
                        secret
                          ? "At least 8 characters"
                          : key === "email"
                            ? "you@example.com"
                            : label
                      }
                      required
                      minLength={secret ? 8 : 1}
                      autoComplete={
                        secret
                          ? register
                            ? "new-password"
                            : "current-password"
                          : key
                      }
                      type={
                        secret && !visible
                          ? "password"
                          : key === "email"
                            ? "email"
                            : "text"
                      }
                    />
                    {key === "password" && (
                      <button
                        type="button"
                        className="plain"
                        aria-label={visible ? "Hide password" : "Show password"}
                        onClick={() => show(!visible)}
                      >
                        {visible ? <EyeOff /> : <Eye />}
                      </button>
                    )}
                  </div>
                </label>
              );
            })}
          {error && <p role="alert">{error}</p>}
          <button className="wide" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}{" "}
            <ArrowRight />
          </button>
          <div className="switch">
            {register ? "Already have an account?" : "New to Connectly?"}{" "}
            <button
              className="link"
              type="button"
              onClick={() => {
                toggle(!register);
                setError("");
                show(false);
              }}
            >
              {register ? "Sign in" : "Create account"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
