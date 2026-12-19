import { NextResponse } from "next/server";
import { customAlphabet } from "nanoid";
import axios from "axios";
import { cookies } from "next/headers";
import { Vibrant } from "node-vibrant/node";
import { getPalette, getPaletteSync } from "colorthief";
import { getAccessToken } from "@/app/api/artists/[id]/infos/route";
import { selectAlbumColor, selectBackgroundColor } from "@/lib/workWithColors";

export async function GET(request: Request) {
    const cookieStore = await cookies();
    const hasCookie = cookieStore.has("spotify_token");
    const token = hasCookie
        ? cookieStore.get("spotify_token")!.value
        : await getAccessToken();

    const playlistRaw = await axios.get(
        `https://api.spotify.com/v1/playlists/2O9pEkFOR1qDlCRxZYless`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    // console.log("Playlist raw data:", playlistRaw.data);

    const response = await Promise.all(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        playlistRaw.data.tracks.items.map(async (item: any) => {
            try {
                const url = item.track.album.images[0].url;
                const imageResponse = await fetch(url);

                if (!imageResponse.ok) {
                    throw new Error(
                        `Falha ao baixar a imagem: ${imageResponse.status}`,
                    );
                }

                const imageBuffer = Buffer.from(
                    await imageResponse.arrayBuffer(),
                );
                const palette = await getPalette(imageBuffer, { quality: 10 });
                const bestColors = selectBackgroundColor(palette!);

                // console.log("Extracted colors for album:", item.track.album.name, bestColors);

                return {
                    title: item.track.album.name,
                    artist: item.track.album.artists[0].name,
                    src: item.track.album.images[0]?.url,
                    color: bestColors.background,
                    textColor:
                        bestColors.textColor === "#FFFFFF"
                            ? "#ffffff"
                            : "#000000",
                    album_id: item.track.album.id,
                };
            } catch (error) {
                console.error("Error extracting colors:", error);
                return {
                    title: item.track.album.name,
                    artist: item.track.album.artists[0].name,
                    src:
                        item.track.album.images[1]?.url ||
                        item.track.album.images[0]?.url,
                    darkVibrant: "#1B3955",
                    lightVibrant: "#A8B8C4",
                    textColor: "text-white",
                    album_id: item.track.album.id,
                };
            }
        }),
    );

    // console.log("Response with color extraction promises:", response);

    return NextResponse.json(response);
}
