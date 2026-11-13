import { getDb } from "@/db";
import { songRequests } from "@/db/schema";

function clean(value: unknown) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function normalize(value: string) {
  return value.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase()
    .replace(/['’]/g, "").replace(/[^\p{Letter}\p{Number}]+/gu, " ").trim();
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Submit requests from Line Dancer." }, { status: 403 });
  }

  let data: { song?: unknown; artist?: unknown } | null;
  try {
    const body = await request.text();
    if (body.length > 1500) return Response.json({ error: "Request is too long." }, { status: 413 });
    data = JSON.parse(body);
  } catch {
    return Response.json({ error: "Enter a song and artist." }, { status: 400 });
  }

  const song = clean(data?.song);
  const artist = clean(data?.artist);
  if (!normalize(song) || !normalize(artist) || song.length > 120 || artist.length > 120) {
    return Response.json({ error: "Enter a song and artist, up to 120 characters each." }, { status: 400 });
  }

  try {
    const rows = await getDb().insert(songRequests).values({
      song,
      artist,
      requestKey: JSON.stringify([normalize(song), normalize(artist)]),
      submittedAt: new Date().toISOString(),
    }).onConflictDoNothing().returning({ id: songRequests.id });

    return Response.json({ duplicate: rows.length === 0 }, { status: rows.length ? 201 : 200 });
  } catch (error) {
    console.error("Song request insert failed", error);
    return Response.json({ error: "Couldn’t save your request. Please try again." }, { status: 503 });
  }
}
