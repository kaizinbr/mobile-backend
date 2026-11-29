import type { NextRequest } from "next/server";
import { getArtistCover, getSpotifyArtistPicture, getTrackCover } from "@/lib/lastfm/client";
import {
    handleLastfmError,
    lastfmError,
    lastfmJson,
} from "@/lib/lastfm/route-helpers";

export async function GET(request: NextRequest) {
    const search = request.nextUrl.searchParams;
    const type = search.get("type");
    const artist = (search.get("artist") ?? "").trim();
    const track = (search.get("track") ?? "").trim();

    const invalid = (value: string) =>
        value.length > 200 || /[\u0000-\u001f\u007f]/.test(value);
    if (artist === "" || invalid(artist) || invalid(track))
        return lastfmError("BAD_REQUEST");
    if (type !== "artist" && !(type === "track" && track !== ""))
        return lastfmError("BAD_REQUEST");

    try {
        if (type === "track") {
            const imageUrl = await getTrackCover(artist, track);
            return lastfmJson({ imageUrl }, imageUrl ? 2_592_000 : 86_400);
        }

        // Foto do artista no Spotify; sem ela, a capa do álbum mais popular do artista no Last.fm.
        const spotify = await getSpotifyArtistPicture(artist);
        const imageUrl = spotify ?? (await getArtistCover(artist));
        // Spotify fora do ar ou no limite de pedidos: 1 minuto (não vale guardar o que pode ser só um erro).
        // Senão: achou, 30 dias; não achou, 1 dia.
        return lastfmJson({ imageUrl }, spotify === undefined ? 60 : imageUrl ? 2_592_000 : 86_400);
    } catch (err) {
        return handleLastfmError(err);
    }
}
