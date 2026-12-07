"use client";

import { useState, type FormEvent } from "react";
import { useCRM } from "./crm";
import { Icon } from "./ui";

const demoEmail = "maya@northlightsolar.co";
const demoPassword = "clivo-demo";

export function DemoSession() {
  const { data, setSignedIn, toast, appearance } = useCRM();
  const [mode, setMode] = useState<"in" | "forgot" | "sent">("in");
  const [email, setEmail] = useState(demoEmail),
    [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false),
    [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({ email: "", password: "" }),
    [busy, setBusy] = useState(false);
  function changeMode(mode: "in" | "forgot" | "sent") {
    setErrors({ email: "", password: "" });
    setMode(mode);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const invalid = { email: "", password: "" };
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      invalid.email = email.trim()
        ? "That doesn’t look like an email address."
        : "Enter your email address.";
    if (mode === "in" && !password) invalid.password = "Enter your password.";
    if (invalid.email || invalid.password) {
      setErrors(invalid);
      return;
    }
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, appearance.motion === "calm" ? 0 : 650));
    setBusy(false);
    if (mode === "forgot") {
      changeMode("sent");
      return;
    }
    if (email.trim().toLowerCase() !== demoEmail)
      invalid.email = "No Clivo account uses this email.";
    else if (password !== demoPassword)
      invalid.password = "Wrong password. Check caps lock, or reset it below.";
    if (invalid.email || invalid.password) {
      setErrors(invalid);
      return;
    }
    setPassword("");
    setSignedIn(true, remember);
    toast("Welcome back, " + data.profile.name.split(" ")[0]);
  }
  const reset = mode === "forgot";
  return (
    <main className="demo-session" id="main">
      <form
        className="session-card card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-heading"
        noValidate
        onSubmit={submit}
      >
        <div className="brand">
          <span className="mark">
            <Icon name="logo" />
          </span>
          <b>clivo</b>
        </div>
        <h1 id="session-heading">
          {mode === "sent" ? "Check your inbox" : reset ? "Reset your password" : "Welcome back"}
        </h1>
        <p className="muted">
          {mode === "sent" ? (
            <>
              If <b>{email}</b> has a Clivo account, a reset link is on its way.
            </>
          ) : reset ? (
            "We’ll email a link that works for 30 minutes."
          ) : (
            "Sign in to Clivo to see your clients, deals and day."
          )}
        </p>
        {mode === "sent" ? (
          <button type="button" className="btn btn--primary" onClick={() => changeMode("in")}>
            Back to sign in
          </button>
        ) : (
          <>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                autoComplete="off"
                value={email}
                aria-invalid={!!errors.email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && (
                <small className="bad" role="alert">
                  {errors.email}
                </small>
              )}
            </label>
            {!reset && (
              <>
                <label className="field">
                  <span>Password</span>
                  <span className="password-wrap">
                    <input
                      type={visible ? "text" : "password"}
                      autoComplete="off"
                      value={password}
                      aria-invalid={!!errors.password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={visible ? "Hide password" : "Show password"}
                      aria-pressed={visible}
                      onClick={() => setVisible(!visible)}
                    >
                      <Icon name={visible ? "eyeOff" : "eye"} size={17} />
                    </button>
                  </span>
                  {errors.password && (
                    <small className="bad" role="alert">
                      {errors.password}
                    </small>
                  )}
                </label>
                <div className="session-options">
                  <label>
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />{" "}
                    Remember me
                  </label>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => changeMode("forgot")}
                  >
                    Forgot password?
                  </button>
                </div>
              </>
            )}
            <button className="btn btn--primary btn--lg" disabled={busy} aria-busy={busy}>
              {busy ? (reset ? "Sending…" : "Signing in…") : reset ? "Send reset link" : "Sign in"}
            </button>
            {reset ? (
              <button type="button" className="btn" onClick={() => changeMode("in")}>
                <Icon name="back" size={16} />
                Back to sign in
              </button>
            ) : (
              <small className="muted">
                Demo: <b>{demoEmail}</b> · password <b>{demoPassword}</b>
              </small>
            )}
          </>
        )}
        <small className="muted">Thursday, December 3</small>
      </form>
    </main>
  );
}
