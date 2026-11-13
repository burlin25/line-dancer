"use client";

import { useRef, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";

export function SongRequest() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/song-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ song: fields.get("song"), artist: fields.get("artist") }),
      });
      const result = await response.json() as { error?: string; duplicate?: boolean };
      if (!response.ok) throw new Error(result.error || "Couldn’t save your request.");
      setSaved(true);
      setMessage(result.duplicate ? "That song has already been requested." : "Request saved for review.");
      form.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Couldn’t save your request.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button className="secondary-button request-trigger" aria-label="Request a song" title="Request a song"
        onClick={() => { setSaved(false); setMessage(""); dialog.current?.showModal(); }}>
        <Plus size={20} />
      </button>
      <dialog ref={dialog} className="request-dialog" aria-labelledby="request-title"
        onCancel={event => { if (pending) event.preventDefault(); }}>
        <div className="request-heading">
          <h2 id="request-title">Request a song</h2>
          <button className="icon-button" type="button" aria-label="Close request form" disabled={pending}
            onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <p>Requests are reviewed in the morning, up to five per day.</p>
        <form onSubmit={submit}>
          {!saved && <>
            <label>Song title<input name="song" required maxLength={120} /></label>
            <label>Artist<input name="artist" required maxLength={120} /></label>
          </>}
          <p role="status">{message}</p>
          {saved
            ? <button type="button" className="primary-button" onClick={() => dialog.current?.close()}>Done</button>
            : <button className="primary-button" disabled={pending}>{pending ? "Sending…" : "Send request"}</button>}
        </form>
      </dialog>
    </>
  );
}
