"use client";

import { CollectionBackup } from "./collection-backup";
import { STORAGE_KEY, statuses, persistRestoredCollection, type Collection, type Progress, type Status } from "@/lib/collection-backup";
import { SongRequest } from "./song-request";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bookmark, Check, ChevronDown, Compass, ExternalLink, FileText, Footprints, Heart, Music2, Play, Printer, Search, Star, X } from "lucide-react";
import { dances, type Dance } from "@/lib/dances";

const PAGE_SIZE = 24;

function searchText(value: string) {
  return value.normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const ratingLabels = ["Easy breezy", "Getting comfortable", "A little tricky", "A good challenge", "Lots of practice"];

function Boot({ className = "" }: { className?: string }) {
  return <svg className={className} width="34" height="38" viewBox="0 0 40 44" fill="none" aria-hidden="true"><path d="M12 4h17l-2 24 8 4c4 2 4 7-1 7H9c-4 0-5-3-4-6l5-12L12 4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path d="m15 11 5 4 5-4M9 32h10m-9 7v2h8v-2m9 0h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>;
}

export default function Home() {
  const [page, setPage] = useState<"discover" | "collection">("discover");
  const [collection, setCollection] = useState<Collection>({});
  const [ready, setReady] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("All levels");
  const [statusFilter, setStatusFilter] = useState("All dances");
  const [sort, setSort] = useState("Name A–Z");
  const [selected, setSelected] = useState<Dance | null>(null);
  const [toast, setToast] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [glossary, setGlossary] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const clean: Collection = {};
          for (const dance of dances) {
            const p = parsed[dance.id];
            if (p && statuses.includes(p.status)) clean[dance.id] = { status: p.status, rating: Number.isInteger(p.rating) && p.rating >= 1 && p.rating <= 5 ? p.rating : undefined, notes: typeof p.notes === "string" ? p.notes.slice(0, 2000) : "" };
          }
          setCollection(clean);
        }
      }
    } catch { setStorageError(true); }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(collection)); } catch { setStorageError(true); } } }, [collection, ready]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(""), 3200); return () => clearTimeout(timer); }, [toast]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [page, query, level, statusFilter, sort]);

  function navigate(next: "discover" | "collection") { setPage(next); setQuery(""); setLevel("All levels"); setStatusFilter("All dances"); window.scrollTo({top: 0, behavior: "smooth"}); }
  function update(id: string, patch: Partial<Progress>) { setCollection(prev => ({ ...prev, [id]: { ...(prev[id] || { status: "Want to learn" as Status }), ...patch } })); }
  function toggleSave(dance: Dance) {
    if (collection[dance.id]) { setCollection(prev => { const next = { ...prev }; delete next[dance.id]; return next; }); setToast(`${dance.name} removed from My dances`); }
    else { update(dance.id, { status: "Want to learn" }); setToast(`${dance.name} added to My dances`); }
  }

  const searchTerms = searchText(query).split(" ").filter(Boolean);
  let filtered = dances.filter(dance => {
    if (page === "collection" && !collection[dance.id]) return false;
    if (level !== "All levels" && dance.level !== level) return false;
    if (page === "collection" && statusFilter !== "All dances" &&
      collection[dance.id]?.status !== statusFilter) return false;

    const searchable = searchText([
      dance.name, dance.artist, dance.song, dance.choreographer, ...dance.tags,
    ].join(" "));
    return searchTerms.every(term => searchable.includes(term));
  });
  if (sort === "Recently added") filtered = [...filtered].reverse();
  if (sort === "Name A–Z") filtered = [...filtered].sort((a,b) => a.name.localeCompare(b.name));
  if (sort === "Easiest first") filtered = [...filtered].sort((a,b) => ["Beginner","Improver","Intermediate"].indexOf(a.level) - ["Beginner","Improver","Intermediate"].indexOf(b.level));
  const savedCount = Object.keys(collection).length;
  const knownCount = Object.values(collection).filter(p => p.status === "I know it").length;

  return <div className="app-shell">
    <header className="app-header"><div className="header-inner">
      <a href="#" className="brand" onClick={e => { e.preventDefault(); navigate("discover"); }} aria-label="Line Dancer home"><span className="brand-icon"><Boot/></span><span>Line Dancer</span></a>
      <nav className="desktop-nav" aria-label="Main navigation"><button className={page === "discover" ? "active" : ""} onClick={() => navigate("discover")}><Compass size={18}/>Discover</button><button className={page === "collection" ? "active" : ""} onClick={() => navigate("collection")}><Bookmark size={18}/>My dances{savedCount > 0 && <span className="nav-count">{savedCount}</span>}</button></nav>
    </div></header>

    <main className="main-content">
      <div className="library-heading"><div><p className="eyebrow">YOUR POCKET DANCE LIBRARY</p><h1>{page === "discover" ? "Find your next dance." : "Your dances, in one place."}</h1><p>{page === "discover" ? "Find a song. Learn the steps. Make it yours." : "Pick up where you left off, or revisit one you know."}</p></div>{page === "discover" && <SongRequest />}</div>
      <div className="library-summary" aria-label="Your dance library"><span><strong>{dances.length}</strong> dances to explore</span><span><strong>{knownCount}</strong> you know</span><span><strong>{savedCount - knownCount}</strong> to practice</span></div>
      {page === "collection" && <CollectionBackup collection={collection} ready={ready} onRestore={next => { persistRestoredCollection(localStorage, next); setCollection(next); setStorageError(false); setQuery(""); setLevel("All levels"); setStatusFilter("All dances"); }}/>}
      <section className="dance-section">
        <div className="section-heading"><h2>{page === "discover" ? "Discover" : "My dances"}</h2><label className="sort-control"><span className="sr-only">Sort dances</span><select value={sort} onChange={e => setSort(e.target.value)}><option>Name A–Z</option><option>Recently added</option><option>Easiest first</option></select><ChevronDown size={14}/></label></div>
        <div className="filter-bar"><label className="search-field"><Search size={19}/><input placeholder="Search dances, songs, artists…" aria-label="Search dances, songs, artists" value={query} onChange={e=>setQuery(e.target.value)}/>{query && <button aria-label="Clear search" onClick={()=>setQuery("")}><X size={16}/></button>}</label><div className="level-filters" aria-label="Filter by difficulty">{["All levels","Beginner","Improver","Intermediate"].map(l=><button aria-pressed={level===l} key={l} className={level===l?"selected":""} onClick={()=>setLevel(l)}>{l}</button>)}</div></div>
        {page === "collection" && savedCount > 0 && <div className="status-filters">{["All dances",...statuses].map(s=><button className={statusFilter===s?"selected":""} key={s} onClick={()=>setStatusFilter(s)}>{s}<span>{s==="All dances"?savedCount:Object.values(collection).filter(p=>p.status===s).length}</span></button>)}</div>}
        <div className="results-heading"><span>{filtered.length} {filtered.length === 1 ? "dance" : "dances"}</span><span>Tutorials & printable steps</span></div>
        {filtered.length > 0 ? <div className="dance-grid">{filtered.slice(0, visibleCount).map((dance, index) => {
          const letter = /^[a-z]/i.test(dance.name) ? dance.name[0].toUpperCase() : "#";
          const previous = filtered[index - 1];
          const previousLetter = previous && (/^[a-z]/i.test(previous.name) ? previous.name[0].toUpperCase() : "#");
          return <div className="library-entry" key={dance.id}>{sort === "Name A–Z" && letter !== previousLetter && <h3 className="letter-heading">{letter}</h3>}<DanceCard dance={dance} progress={collection[dance.id]} onOpen={()=>setSelected(dance)} onSave={()=>toggleSave(dance)} onToggleKnown={() => update(dance.id, { status: collection[dance.id]?.status === "I know it" ? "Want to learn" : "I know it" })}/></div>;
        })}</div> : <div className="empty-state"><span className="empty-icon">{savedCount===0 && page==="collection" ? <Boot/> : <Search size={30}/>}</span><h3>{savedCount===0 && page==="collection" ? "No saved dances yet" : "No matches"}</h3><p>{savedCount===0 && page==="collection" ? "Tap the bookmark on a dance to save it here." : "Try a different search or level."}</p><button className="primary-button" onClick={()=>{if(savedCount===0&&page==="collection") navigate("discover");else{setQuery("");setLevel("All levels");setStatusFilter("All dances");}}}>{savedCount===0&&page==="collection"?"Discover dances":"Clear filters"}<ArrowRight size={16}/></button></div>}
        {filtered.length > 0 && (
          <div className="catalog-pagination">
            <p role="status">Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} {filtered.length === 1 ? "dance" : "dances"}</p>
            {visibleCount < filtered.length && (
              <button className="secondary-button" onClick={() => setVisibleCount(count => count + PAGE_SIZE)}>
                Show more dances
              </button>
            )}
          </div>
        )}
      </section>
      <section className="tip-banner">
        <div><h3>Step glossary</h3><p>Look up terms like grapevine and sailor step.</p></div>
        <button onClick={() => setGlossary(true)}>Open glossary<ArrowRight size={17}/></button>
      </section>
      <footer><span className="footer-brand"><Boot/>Line Dancer</span><span>{page==="collection" ? (storageError ? "Device storage unavailable. Changes last this session." : "Your dances are saved on this device.") : "Choreography & lessons belong to their creators."}</span></footer>
    </main>
    <nav className="mobile-nav" aria-label="Mobile navigation"><button className={page==="discover"?"active":""} onClick={()=>navigate("discover")}><Compass size={22}/><span>Discover</span></button><button className={page==="collection"?"active":""} onClick={()=>navigate("collection")}><span className="mobile-bookmark"><Bookmark size={22}/>{savedCount>0&&<i>{savedCount}</i>}</span><span>My dances</span></button></nav>
    {selected && <DanceDetail dance={selected} progress={collection[selected.id]} onClose={()=>setSelected(null)} onUpdate={patch=>update(selected.id,patch)} onSave={()=>toggleSave(selected)}/>}
    {glossary && <Glossary onClose={()=>setGlossary(false)}/>}
    {toast && <div className="toast" role="status"><Check size={17}/>{toast}</div>}
  </div>;
}

function LessonArtwork({ dance }: { dance: Dance }) {
  const [failed, setFailed] = useState(false);
  const source = dance.image === "/images/dance-hall.png"
    ? `https://i.ytimg.com/vi/${dance.videoId}/hqdefault.jpg`
    : dance.image;

  return failed ? null : <img src={source} alt="" loading="lazy" onError={() => setFailed(true)} />;
}

function DanceCard({ dance, progress, onOpen, onSave, onToggleKnown }: {
  dance: Dance;
  progress?: Progress;
  onOpen: () => void;
  onSave: () => void;
  onToggleKnown: () => void;
}) {
  const known = progress?.status === "I know it";
  return <article className={`dance-row ${known ? "dance-row-known" : ""}`}>
    <button className="row-main" onClick={onOpen} aria-label={`Open ${dance.name}`}>
      <span className="row-art" style={{backgroundColor:dance.color}}><LessonArtwork dance={dance}/><Play size={16}/></span>
      <span className="row-copy"><strong>{dance.name}</strong><span className="row-song">{dance.song} · {dance.artist}</span><span className="row-meta"><span className={`row-level level-${dance.level.toLowerCase()}`}>{dance.level}</span><span>{dance.counts} counts · {dance.walls} walls</span>{progress && <span className="row-status">{progress.status}</span>}</span></span>
    </button>
    <div className="row-actions"><button type="button" className="row-known" aria-pressed={known} aria-label={`I know it: ${dance.name}`} title="I know it" onClick={onToggleKnown}><Check size={19}/><span>Know it</span></button><button className={`row-save ${progress ? "saved" : ""}`} onClick={onSave} aria-label={`${progress ? "Remove" : "Save"} ${dance.name}`} aria-pressed={!!progress}><Bookmark size={18} fill={progress ? "currentColor" : "none"}/></button></div>
  </article>;
}

function useDialog(onClose:()=>void) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement; const overflow=document.body.style.overflow; document.body.style.overflow="hidden";
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    function keydown(e:KeyboardEvent){ if(e.key==="Escape")onClose(); if(e.key==="Tab") { const nodes=ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, textarea, [tabindex="0"]'); if(!nodes?.length)return; const first=nodes[0],last=nodes[nodes.length-1]; if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}} }
    document.addEventListener("keydown",keydown);return()=>{document.body.style.overflow=overflow;document.removeEventListener("keydown",keydown);previous?.focus();};
  },[]);return ref;
}
function DanceDetail({dance,progress,onClose,onUpdate,onSave}:{dance:Dance;progress?:Progress;onClose:()=>void;onUpdate:(p:Partial<Progress>)=>void;onSave:()=>void}) {
  const [tab,setTab]=useState("Tutorial");const [playing,setPlaying]=useState(false);const ref=useDialog(onClose);
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="dance-dialog" role="dialog" aria-modal="true" aria-labelledby="dance-title" ref={ref}>
    <div className="dialog-top"><span><Boot/>DANCE DETAILS</span><button onClick={onClose} aria-label="Close dance details" className="icon-button"><X size={22}/></button></div>
    <div className="detail-heading"><span className={`level-badge level-${dance.level.toLowerCase()}`}><i/>{dance.level}</span><h2 id="dance-title">{dance.name}</h2><p>Choreographed by {dance.choreographer}</p><div className="detail-meta"><span><Music2 size={15}/>{dance.song} · {dance.artist}</span><span>{dance.counts} counts</span><span>{dance.walls} walls</span></div></div>
    <div className="detail-tabs" role="tablist" aria-label="Dance details">{["Tutorial","Steps & sheets","My progress"].map(t=><button key={t} role="tab" aria-selected={tab===t} id={`tab-${t}`} aria-controls="detail-panel" onClick={()=>setTab(t)} className={tab===t?"selected":""}>{t==="Tutorial"?<Play size={16}/>:t==="Steps & sheets"?<FileText size={16}/>:<Footprints size={16}/>}<span>{t}</span></button>)}</div>
    <div className="detail-panel" id="detail-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
      {tab==="Tutorial"&&<><div className="video-container">{playing?<iframe src={`https://www.youtube-nocookie.com/embed/${dance.videoId}?autoplay=1`} title={`${dance.name} lesson`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>:<button className="video-cover" onClick={()=>setPlaying(true)}><LessonArtwork dance={dance} /><span className="video-overlay"/><span className="play-circle"><Play size={27} fill="currentColor"/></span><span>Play tutorial<small>Play the {dance.name} lesson</small></span></button>}</div><div className="lesson-caption"><div><strong>{dance.videoLabel}</strong><p>Follow along at your own pace. Rewind whenever you need.</p></div><a href={`https://www.youtube.com/watch?v=${dance.videoId}`} target="_blank" rel="noopener noreferrer" aria-label="Open lesson on YouTube"><ExternalLink size={18}/></a></div><div className="mini-tip"><Footprints size={20}/><p><strong>Practice tip</strong>Try the steps without music first. Add the song when your feet feel ready.</p></div><a className="text-link" href={`https://www.youtube.com/watch?v=${dance.videoId}`} target="_blank" rel="noopener noreferrer">Watch on YouTube<ExternalLink size={14}/></a></>}
      {tab==="Steps & sheets"&&<><div className="sheet-intro"><span className="sheet-icon"><FileText size={29}/></span><div><h3>Step sheet</h3><p>Keep the choreographer’s full directions handy for your next practice.</p></div></div><div className="sheet-card"><div><p className="eyebrow">OFFICIAL CHOREOGRAPHY REFERENCE</p><h3>{dance.name}</h3><p>{dance.choreographer} · {dance.counts} counts · {dance.walls} walls</p></div><FileText size={35} strokeWidth={1.2}/></div><div className="sheet-actions"><a className="primary-button" href={dance.pdfUrl} target="_blank" rel="noopener noreferrer"><FileText size={17}/>View PDF<ExternalLink size={14}/></a><a className="secondary-button" href={`${dance.pdfUrl}#toolbar=1`} target="_blank" rel="noopener noreferrer"><Printer size={17}/>Print directions</a></div><p className="sheet-help">The PDF opens in a new tab. Use its print button, or choose Print in your browser to print or save a copy.</p><div className="dance-reminder"><h3>A quick practice reminder</h3><div className="step-tags">{dance.tags.map(tag=><span key={tag}>{tag}</span>)}</div><p>{dance.notes}</p></div><a className="source-link" href={dance.sheetUrl} target="_blank" rel="noopener noreferrer">View the full step sheet on CopperKnob<ExternalLink size={14}/></a><div className="mini-tip"><Heart size={20}/><p><strong>A little credit goes a long way.</strong>Step sheets and lessons are shared by their original creators. Choreography versions can differ—these links match {dance.choreographer}’s dance.</p></div></>}
      {tab==="My progress"&&<><div className="progress-section"><h3>Learning status</h3><div className="progress-options">{statuses.map((s,i)=><button key={s} aria-pressed={progress?.status===s} className={progress?.status===s?"selected":""} onClick={()=>onUpdate({status:s})}>{i===0?<Bookmark size={18}/>:i===1?<Footprints size={18}/>:<Check size={18}/>}<span>{s}</span>{progress?.status===s&&<Check className="status-check" size={15}/>}</button>)}</div></div><div className="rating-section"><h3>Personal difficulty</h3><p>Your own difficulty rating. One is easy, five is a challenge.</p><div className="rating-buttons">{[1,2,3,4,5].map(n=><button key={n} className={(progress?.rating||0)>=n?"filled":""} aria-label={`Rate difficulty ${n} out of 5: ${ratingLabels[n-1]}`} aria-pressed={progress?.rating===n} onClick={()=>onUpdate({rating:n})}><Star size={25} fill={(progress?.rating||0)>=n?"currentColor":"none"}/><span>{n}</span></button>)}</div><span className="rating-label">{progress?.rating?ratingLabels[progress.rating-1]:"Give it a go, then rate it."}</span></div><label className="notes-field"><strong>Practice notes</strong><span></span><textarea maxLength={2000} placeholder="e.g. Remember the restart after the second wall…" value={progress?.notes||""} onChange={e=>onUpdate({notes:e.target.value})}/></label><p className="autosave-note"><Check size={13}/>Your progress saves automatically on this device.</p></>}
    </div>
    <div className="dialog-bottom"><span>{progress?<><Check size={16}/>In your collection</>:""}</span><button className={progress?"secondary-button":"primary-button"} onClick={onSave}><Bookmark size={17} fill={progress?"currentColor":"none"}/>{progress?"Remove from my dances":"Add to my dances"}</button></div>
  </div></div>;
}

function Glossary({onClose}:{onClose:()=>void}){const ref=useDialog(onClose);return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="glossary-dialog" role="dialog" aria-modal="true" aria-labelledby="glossary-title" ref={ref}><div className="dialog-top"><span><Footprints size={19}/>THE BASICS</span><button className="icon-button" onClick={onClose} aria-label="Close step glossary"><X size={22}/></button></div><div className="glossary-body"><h2 id="glossary-title">Step glossary</h2><p>A few words you’ll hear in a lesson.</p>{[["Wall","The direction you face when the dance pattern starts again. A four-wall dance eventually faces all four sides of the room."],["Grapevine","Step to the side, cross the other foot behind, step to the side again, then finish as the dance directs."],["Sailor step","A three-step move: cross one foot behind the other, step the other foot to the side, then step the first foot slightly out."],["Kick ball change","Kick one foot forward, place the ball of that foot down, then shift weight to the other foot."],["Restart","Begin the dance again before finishing the full pattern, at the point indicated by the choreographer."],["Tag","An extra little sequence added at a specific point in the song. Check the step sheet for when and how."]].map(([term,definition])=><div className="glossary-entry" key={term}><h3>{term}</h3><p>{definition}</p></div>)}</div><div className="dialog-bottom"><span></span><button className="primary-button" onClick={onClose}>Got it<Check size={16}/></button></div></div></div>}
