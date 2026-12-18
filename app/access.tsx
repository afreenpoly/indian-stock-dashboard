"use client";

import Link from "next/link";
import { useState } from "react";
export async function send(path: string, data: unknown) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw Error();
  return r.json();
}
export function Access({
  ready,
  google,
  settings,
}: {
  ready: boolean;
  google: boolean;
  settings: boolean;
}) {
  const [message, set] = useState("");
  return (
    <section>
      <h2>{settings ? "Sign in or recover access" : "Start your portfolio"}</h2>
      <p>
        Track shares, savings and deposits together. Sign in to save your own
        entries.
      </p>
      {settings ? (
        ready ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await send("auth/sign-in/magic-link", {
                  email: new FormData(e.currentTarget).get("email"),
                  callbackURL: "/portfolio",
                });
                set(
                  "Check your inbox for a single-use link valid for five minutes.",
                );
              } catch {
                set("Could not send link. Please retry.");
              }
            }}
          >
            <label>
              Email
              <input type="email" name="email" required />
            </label>
            <div className="row">
              <button className="primary">Email sign-in link</button>
              {google && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      location.assign(
                        (
                          await send("auth/sign-in/social", {
                            provider: "google",
                            callbackURL: "/portfolio",
                          })
                        ).url,
                      );
                    } catch {
                      set("Could not sign in.");
                    }
                  }}
                >
                  Continue with Google
                </button>
              )}
            </div>
          </form>
        ) : (
          <p role="status">
            Private tracking is offline until database and email are configured.
          </p>
        )
      ) : (
        <div className="row">
          <Link className="primary" href="/settings">
            Add my first investment
          </Link>
          <Link href="/settings">Import CSV</Link>
        </div>
      )}
      <p aria-live="polite">{message}</p>
      <Link href="/demo">Explore a sample</Link>
      <Privacy />
    </section>
  );
}
function Privacy() {
  return (
    <details>
      <summary>Privacy and retention</summary>We store your email, sessions,
      entries and notes for private tracking until deletion. Email delivery uses
      our SMTP provider. Never enter bank logins, PAN or Aadhaar. Deletion
      removes active records and revokes sessions. Backup copies expire under
      the database retention policy.
    </details>
  );
}
export function Settings({ email, name }: { email: string; name: string }) {
  const [msg, set] = useState("");
  async function save(data: unknown) {
    try {
      await send("private", data);
      location.reload();
    } catch {
      set(
        "Could not save. For deletion, sign in again within ten minutes and enter DELETE.",
      );
    }
  }
  return (
    <section>
      <h2>{email}</h2>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          save({
            action: "settings",
            name: new FormData(e.currentTarget).get("name"),
          });
        }}
      >
        <label>
          Display name
          <input name="name" defaultValue={name} required />
        </label>
        <button>Save</button>
      </form>
      <div className="row">
        <Link href="/api/private">Download my data</Link>
        <button
          onClick={async () => {
            await send("auth/sign-out", {});
            location.reload();
          }}
        >
          Sign out
        </button>
        <button
          onClick={async () => {
            await send("auth/revoke-sessions", {});
            location.reload();
          }}
        >
          Revoke sessions
        </button>
      </div>
      <Privacy />
      <details>
        <summary>Delete my account</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save({
              action: "erase",
              confirm: new FormData(e.currentTarget).get("confirm"),
            });
          }}
        >
          <label>
            All entries will be erased. Type DELETE
            <input name="confirm" required pattern="DELETE" />
          </label>
          <button>Delete permanently</button>
        </form>
      </details>
      <p role="status">{msg}</p>
    </section>
  );
}
