"use client";
import { useState, type ReactNode } from "react";
import { defaultAppearance, paletteChoices, useDarkMode, type Appearance } from "../appearance";
import { surfaceColors } from "../colors";
import { useCRM } from "../crm";
import { Avatar, CardHeading, Dialog, Icon, Switch } from "../ui";
import { DealTile } from "../sales/parts";

function Profile() {
  const { data, update, toast } = useCRM();
  const fields = [
    ["name", "Full name", "text"],
    ["title", "Job title", "text"],
    ["email", "Email", "email"],
    ["phone", "Phone", "tel"],
    ["city", "City", "text"],
  ] as const;
  return (
    <section className="card settings-card">
      <div className="profile-line">
        <Avatar
          name={data.profile.name}
          src={data.team.find((t) => t.id === data.me)?.photo}
          size={72}
        />
        <span>
          <b>{data.profile.name}</b>
          <small>{data.profile.title} · Northlight Solar Co. · on Clivo since March 2024</small>
        </span>
      </div>
      <form
        className="formstack"
        onSubmit={(e) => {
          e.preventDefault();
          const v = new FormData(e.currentTarget);
          update((d) => {
            for (const [key] of fields) d.profile[key] = String(v.get(key) ?? "").trim();
            const member = d.team.find((t) => t.id === d.me);
            if (member) {
              member.name = d.profile.name;
              member.role = d.profile.title;
            }
          });
          toast("Profile saved");
        }}
      >
        <div className="settings-fields">
          {fields.map(([key, label, type]) => (
            <label className="field" key={key}>
              <span>{label}</span>
              <input
                name={key}
                type={type}
                defaultValue={data.profile[key]}
                required={key === "name" || key === "email"}
              />
            </label>
          ))}
        </div>
        <div className="form-foot">
          <button className="btn btn--primary">Save profile</button>
        </div>
      </form>
    </section>
  );
}
function Security() {
  const { data, update, toast } = useCRM();
  const [error, setError] = useState("");
  const switches = [
    ["twoFactor", "Two-step sign-in", "A code by text whenever you sign in on a new device."],
    ["biometric", "Face or fingerprint", "Approve exports and deletes with your phone."],
    ["loginAlerts", "Sign-in alerts", "An email when someone signs in to your account."],
  ] as const;
  return (
    <div className="admin-two security-settings">
      <section className="card">
        <CardHeading title="Sign-in protection" />
        {switches.map(([key, label, desc]) => (
          <div className="admin-row" key={key}>
            <span className="admin-row-text">
              <b>{label}</b>
              <small>{desc}</small>
            </span>
            <Switch
              label={label}
              checked={data.security[key]}
              onChange={() =>
                update((d) => {
                  d.security[key] = !d.security[key];
                })
              }
            />
          </div>
        ))}
        <div className="mini-label">Signed-in devices</div>
        {data.devices.map((d) => (
          <div className="admin-row" key={d.id}>
            <i className="admin-circle">
              <Icon name={d.icon} />
            </i>
            <span className="admin-row-text">
              <b>{d.name}</b>
              <small>
                {d.where} · {d.current ? "this device" : d.id === "v2" ? "2 h ago" : "5 days ago"}
              </small>
            </span>
            {!d.current && (
              <button
                className="btn btn--sm"
                onClick={() => {
                  update((state) => {
                    state.devices = state.devices.filter((v) => v.id !== d.id);
                  });
                  toast(d.name + " signed out");
                }}
              >
                Sign out
              </button>
            )}
          </div>
        ))}
      </section>
      <section className="card">
        <CardHeading title="Change password" />
        <form
          className="formstack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              values = new FormData(form),
              next = String(values.get("next"));
            if (next === values.get("current")) {
              setError("Pick a password you haven’t used here.");
              return;
            }
            if (next !== values.get("again")) {
              setError("The two passwords don’t match.");
              return;
            }
            setError("");
            form.reset();
            toast("Password changed. Other devices are signed out.");
          }}
        >
          {[
            ["current", "Current password"],
            ["next", "New password"],
            ["again", "New password again"],
          ].map(([key, label]) => (
            <label key={key} className="field">
              <span>{label}</span>
              <input
                type="password"
                name={key}
                required
                minLength={key === "current" ? 1 : 8}
                autoComplete="off"
              />
            </label>
          ))}
          {error && (
            <small role="alert" className="bad">
              {error}
            </small>
          )}
          <div>
            <button className="btn btn--primary">Change password</button>
          </div>
        </form>
      </section>
    </div>
  );
}
function Rules() {
  const { data, update, toast } = useCRM();
  return (
    <section className="card settings-card">
      <CardHeading title="Tell me when" note="By push and email" />
      {data.rules.map((r) => (
        <div className="settings-rule" key={r.id}>
          <span className="admin-row-text">
            <b>{r.label}</b>
            <small>{r.desc}</small>
          </span>
          {r.value !== undefined && (
            <label className="threshold">
              {r.unit === "$" && <i>$</i>}
              <input
                className="input"
                inputMode="numeric"
                disabled={!r.on}
                aria-label={r.label + " threshold"}
                defaultValue={r.value}
                onBlur={(e) => {
                  const value = Number(e.currentTarget.value.replace(/,/g, ""));
                  if (Number.isFinite(value))
                    update((d) => {
                      const item = d.rules.find((i) => i.id === r.id);
                      if (item)
                        item.value = Math.max(0, r.unit === "%" ? Math.min(100, value) : value);
                    });
                }}
              />
              {r.unit === "%" && <i>%</i>}
            </label>
          )}
          <Switch
            label={r.label}
            checked={r.on}
            onChange={() => {
              update((d) => {
                const item = d.rules.find((i) => i.id === r.id);
                if (item) item.on = !item.on;
              });
              toast(r.label + (r.on ? " off" : " on"));
            }}
          />
        </div>
      ))}
    </section>
  );
}
function DataSettings() {
  const { data, appearance, resetData, toast } = useCRM();
  const [confirm, setConfirm] = useState(false);
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ ...data, appearance }, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "clivo-data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Data downloaded");
  }
  return (
    <section className="card settings-card data-settings">
      <div className="admin-row">
        <i className="admin-circle">
          <Icon name="download" size={16} />
        </i>
        <span className="admin-row-text">
          <b>Download your data</b>
          <small>Every contact, company, deal, task, message and setting as JSON.</small>
        </span>
        <button className="btn" onClick={download}>
          Download
        </button>
      </div>
      <div className="admin-row">
        <i className="admin-circle">
          <Icon name="refresh" size={16} />
        </i>
        <span className="admin-row-text">
          <b>Reset demo data</b>
          <small>Put back the original contacts, deals and tasks. Your appearance stays.</small>
        </span>
        <button className="btn btn--danger" onClick={() => setConfirm(true)}>
          Reset
        </button>
      </div>
      {confirm && (
        <Dialog
          title="Reset demo data?"
          onClose={() => setConfirm(false)}
          footer={
            <>
              <button className="btn" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  resetData();
                  setConfirm(false);
                  toast("Demo data reset");
                }}
              >
                Reset data
              </button>
            </>
          }
        >
          Every deal, contact, task and message you added or changed goes back to the start.
        </Dialog>
      )}
    </section>
  );
}
function PrefRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="pref-row">
      <span className="admin-row-text">
        <b>{label}</b>
        {description && <small>{description}</small>}
      </span>
      <div>{children}</div>
    </div>
  );
}
function Choice({
  label,
  items,
  value,
  select,
  icons,
}: {
  label: string;
  items: string[];
  value: string;
  select: (v: string) => void;
  icons?: string[];
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {items.map((option, i) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={option.toLowerCase() === value.toLowerCase()}
          onClick={() => select(option)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              const index = (i + (e.key === "ArrowLeft" ? -1 : 1) + items.length) % items.length;
              select(items[index]);
              (e.currentTarget.parentElement?.children[index] as HTMLElement)?.focus();
            }
          }}
        >
          {icons && <Icon name={icons[i]} size={14} />}
          {option}
        </button>
      ))}
    </div>
  );
}
function ColorControl({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="color-controls">
      <input
        className="input"
        aria-label={label + " hex"}
        value={draft ?? value}
        onChange={(e) => {
          const v = e.target.value;
          setDraft(v);
          if (/^#[\da-f]{6}$/i.test(v)) change(v.toLowerCase());
        }}
        onBlur={() => setDraft(null)}
      />
      <label style={{ background: value }}>
        <span className="sr-only">Pick the {label.toLowerCase()} colour</span>
        <input type="color" value={value} onChange={(e) => change(e.target.value)} />
      </label>
    </div>
  );
}
const backgrounds = [
  ["Mist blue", "#dfe5ec", ""],
  ["Stone", "#e8e6e2", "#b9b2a6"],
  ["Sand", "#ece7de", "#d8b98a"],
  ["Sage", "#e1ebdf", "#9fbf9a"],
  ["Shore", "#deebec", "#8fc3c9"],
  ["Blush", "#ece1de", "#d8a69a"],
];
function AppearancePanel() {
  const { appearance: p, setAppearance: change, data, open, toast } = useCRM(),
    palette = paletteChoices[p.preset] ?? paletteChoices.signal;
  const range = (
    key: "radius" | "glow" | "ring",
    label: string,
    min: number,
    max: number,
    step: number,
    unit: string,
  ) => (
    <div className="pref-range">
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={p[key]}
        onChange={(e) => change({ [key]: e.target.valueAsNumber })}
      />
      <output>
        {p[key]}
        {unit}
      </output>
    </div>
  );
  const basic = (key: keyof Appearance, label: string, items: string[], icons?: string[]) => (
    <Choice
      label={label}
      items={items}
      icons={icons}
      value={String(p[key])}
      select={(v) => change({ [key]: key === "text" ? v : v.toLowerCase() })}
    />
  );
  const mode = useDarkMode(p.theme) ? "d" : "l";
  const ground = p.tint
      ? surfaceColors(p.tint, false)["--ground"]
      : mode === "l"
        ? backgrounds[0][1]
        : "#0e1114",
    primary = p.primary || palette["--accent-" + mode],
    secondary = p.secondary || palette["--accent2-" + mode];
  return (
    <div className="appearance-grid">
      <section className="card pref-card">
        <PrefRow label="Theme" description="System follows your device.">
          {basic("theme", "Theme", ["Light", "Dark", "System"], ["sun", "moon", "monitor"])}
        </PrefRow>
        <PrefRow label="Palette" description="Primary and secondary together.">
          <div className="swatches">
            {["Signal", "Harbour", "Ember", "Grove", "Graphite"].map((label) => {
              const id = label.toLowerCase(),
                v = paletteChoices[id];
              return (
                <button
                  className="preset"
                  key={id}
                  aria-pressed={id === p.preset}
                  onClick={() => change({ preset: id, primary: "", secondary: "" })}
                >
                  <span>
                    <i style={{ background: v["--accent-l"] }} />
                    <i style={{ background: v["--accent2-l"] }} />
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </PrefRow>
        <PrefRow
          label="Primary"
          description="The first deal tile, today, the rail’s current page, switches and series 1."
        >
          <ColorControl label="Primary" value={primary} change={(v) => change({ primary: v })} />
        </PrefRow>
        <PrefRow
          label="Secondary & rail"
          description="Highlights, the week badge, series 2, the profile column and the rail’s hue."
        >
          <ColorControl
            label="Secondary & rail"
            value={secondary}
            change={(v) => change({ secondary: v })}
          />
        </PrefRow>
        <PrefRow label="Background" description="The page ground; cards follow it.">
          <div className="swatches" role="radiogroup" aria-label="Background">
            {backgrounds.map(([label, chip, tint]) => (
              <button
                className="bg-chip"
                role="radio"
                aria-checked={p.tint === tint}
                key={label}
                onClick={() => change({ tint })}
              >
                <i style={{ background: chip }} />
                {label}
              </button>
            ))}
          </div>
        </PrefRow>
        <PrefRow label="Own background" description="Any hue; kept soft so text stays readable.">
          <ColorControl label="Own background" value={ground} change={(v) => change({ tint: v })} />
        </PrefRow>
        <PrefRow label="Text size">{basic("text", "Text size", ["S", "M", "L", "XL"])}</PrefRow>
        <PrefRow label="Glow" description="A soft halo on the main button and the active page.">
          {range("glow", "Glow", 0, 30, 5, "%")}
        </PrefRow>
        <PrefRow label="Heading font" description="Titles and big figures only.">
          {basic("head", "Heading font", ["Urbanist", "Oswald"])}
        </PrefRow>
        <PrefRow label="Style">{basic("surface", "Style", ["Solid", "Glass"])}</PrefRow>
        <PrefRow label="Roundness">{range("radius", "Roundness", 0, 24, 2, "px")}</PrefRow>
        <PrefRow label="Density">{basic("density", "Density", ["Comfortable", "Compact"])}</PrefRow>
        <PrefRow label="Focus ring" description="For keyboard users.">
          {range("ring", "Focus ring", 2, 4, 1, "px")}
        </PrefRow>
        <PrefRow label="Motion" description="Calm turns every animation off.">
          {basic("motion", "Motion", ["Full", "Calm"])}
        </PrefRow>
        <div className="appearance-hint">
          <Icon name="info" size={17} />
          Change a setting and the whole app follows.
        </div>
        <button
          className="btn"
          onClick={() => {
            change(defaultAppearance);
            toast("Appearance reset");
          }}
        >
          <Icon name="undo" size={14} />
          Reset to defaults
        </button>
      </section>
      <aside className="card appearance-preview" aria-label="Preview">
        <CardHeading title="Preview" />
        <div className="preview-tiles">
          {["d1", "d2", "d3", "d4"].map((id) => {
            const deal = data.deals.find((d) => d.id === id);
            return deal && <DealTile key={id} deal={deal} />;
          })}
        </div>
        <div className="admin-actions">
          <button className="btn btn--primary" onClick={() => open("new-deal")}>
            New deal
          </button>
          <button className="btn btn--accent" onClick={() => open("new-task")}>
            Schedule
          </button>
          <span className="preview-week">+11% week</span>
        </div>
        <input className="input" placeholder="Search contacts…" aria-label="Preview input" />
        <svg
          viewBox="0 0 360 64"
          preserveAspectRatio="none"
          className="preview-spark"
          aria-label="Preview trend"
        >
          <path
            d="M0 55Q27 40 51 53T101 45T145 40T192 32T237 27T282 18T321 16T360 4V64H0Z"
            fill="var(--accent-soft)"
          />
          <path
            d="M0 55Q27 40 51 53T101 45T145 40T192 32T237 27T282 18T321 16T360 4"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
          />
        </svg>
        <small>
          The tiles, today and the rail use the primary; highlights and the profile column the
          secondary.
        </small>
      </aside>
    </div>
  );
}
export function Settings({ section }: { section: string }) {
  switch (section) {
    case "security":
      return <Security />;
    case "notifications":
      return <Rules />;
    case "appearance":
      return <AppearancePanel />;
    case "data":
      return <DataSettings />;
    default:
      return <Profile />;
  }
}
