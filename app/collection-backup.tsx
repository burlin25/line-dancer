"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { createBackup, parseBackup, MAX_BACKUP_BYTES, type Collection } from "@/lib/collection-backup";
import { dances } from "@/lib/dances";

export function CollectionBackup({ collection, ready, onRestore }: {
  collection: Collection; ready: boolean; onRestore: (collection: Collection) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<Collection | null>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function report(text: string, failed = false) { setMessage(text); setError(failed); }
  function download() {
    try {
      const url = URL.createObjectURL(new Blob([createBackup(collection)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url; link.download = `line-dancer-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      report("Backup download started. Keep the file somewhere safe to restore on another browser or device.");
    } catch { report("Couldn’t download the backup. Your collection has not changed. Please try again.", true); }
  }
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = ""; // Allow retrying the same file, including after cancel.
    if (!file) return;
    setReading(true); setPending(null); report("");
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("This file is too large. Choose a Line Dancer backup smaller than 1 MB.");
      const next = parseBackup(await file.text(), dances.map(dance => dance.id));
      setPending(next); dialog.current?.showModal();
    } catch (reason) { report(reason instanceof Error ? reason.message : "Couldn’t read this backup. Your collection has not changed.", true); }
    finally { setReading(false); }
  }
  function cancel() { dialog.current?.close(); setPending(null); report("Restore canceled. Your collection has not changed."); }
  function restore() {
    if (!pending) return;
    try {
      onRestore(pending);
      dialog.current?.close(); setPending(null);
      report("Backup restored. Your dances, statuses, ratings, and notes are saved on this device.");
    } catch { dialog.current?.close(); setPending(null); report("Couldn’t save the backup on this device. Your current collection has not changed. Check browser storage and try again.", true); }
  }
  return <section className="backup-controls" aria-label="Collection backup">
    <div className="backup-buttons">
      <button className="secondary-button" disabled={!ready || reading} onClick={download}><Download size={17}/>Download backup</button>
      <button className="secondary-button" disabled={!ready || reading} onClick={() => input.current?.click()}><Upload size={17}/>{reading ? "Reading backup…" : "Restore backup"}</button>
    </div>
    <p className="backup-help">Move your saved dances to another browser or keep a spare copy.</p>
    {message && <p className={`backup-message ${error ? "backup-error" : ""}`} role={error ? "alert" : "status"}>{message}</p>}
    <input ref={input} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label="Choose collection backup" onChange={choose}/>
    <dialog ref={dialog} className="request-dialog backup-dialog" aria-labelledby="restore-title" aria-describedby="restore-description" onCancel={event => { event.preventDefault(); cancel(); }}>
      <h2 id="restore-title">Replace your collection?</h2>
      <p id="restore-description">This backup contains <strong>{Object.keys(pending || {}).length} saved dances</strong>. Restoring will replace all {Object.keys(collection).length} dances currently saved here, including statuses, difficulty ratings, and notes. This cannot be undone unless you have a backup.</p>
      {pending && Object.keys(pending).length === 0 && <p>This is an empty backup. Restoring it will clear your saved collection.</p>}
      <div className="backup-dialog-actions"><button className="secondary-button" autoFocus onClick={cancel}>Cancel</button><button className="primary-button" onClick={restore}>Replace collection</button></div>
    </dialog>
  </section>;
}
