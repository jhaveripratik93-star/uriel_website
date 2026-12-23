"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

// Shared by the owner dashboard tabs: calls the admin API and tracks saving state and messages.
export function useAdminApi() {
  const router = useRouter();
  const [msg, setMsg] = useState({ error: "", ok: "" });
  const [busy, setBusy] = useState(false);

  async function call(url, options) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      router.refresh(); // session ended: the page falls back to the login form
      throw new Error("Your session has ended. Please sign in again.");
    }
    if (!res.ok) throw new Error(data.error || "Request failed.");
    return data;
  }

  /** Runs an async action, shows a success or error message, refreshes server data. Returns true on success. */
  async function run(fn, okText = "") {
    setBusy(true);
    setMsg({ error: "", ok: "" });
    try {
      await fn();
      setMsg({ error: "", ok: okText });
      router.refresh();
      return true;
    } catch (e) {
      setMsg({ error: e.message || "Something went wrong.", ok: "" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { call, run, msg, busy, setMsg };
}

export function Notice({ msg }) {
  if (msg.error) return <p role="alert" className="mt-4 text-sm text-red-700">{msg.error}</p>;
  if (msg.ok) return <p role="status" className="mt-4 text-sm text-forest-700">{msg.ok}</p>;
  return null;
}
