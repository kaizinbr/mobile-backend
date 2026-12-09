import { NextResponse, NextRequest } from "next/server";
import axios from "axios";
import { cookies } from "next/headers";
import { getAccessToken } from "@/app/api/artists/[id]/infos/route";

export async function getAlbumLastfmInfo(
    artistName: string,
    albumName: string,
) {
    try {
        const lastfmResponse = await axios.get(
            `https://ws.audioscrobbler.com/2.0/?method=album.getinfo&artist=${artistName}&album=${albumName}&api_key=${process.env.LASTFM_API_KEY}&lang=pt&format=json`,
        );
        return {
            lastfmData: lastfmResponse.data.album || null,
        };
    } catch (error) {
        console.error("Error fetching Last.fm info:", error);
        return null;
    }
}

export async function getAMData(
    isrc: string,
    artistName: string,
    albumName: string,
) {
    console.log(
        "Fetching AM data for artist:",
        artistName,
        "and album:",
        albumName,
    );

    if (isrc) {
        try {
            const amResponse = await axios.get(
                `https://am-data.vercel.app/albums/details?album=${isrc}`,
            );
            return amResponse.data || null ;
        } catch (error) {
            console.error("Error fetching AM data:", error);
            return null;
        }
    }

    try {
        const amResponse = await axios.get(
            `https://am-data.vercel.app/search/albums?query=${encodeURIComponent(albumName + " " + artistName)}`,
        );

        return amResponse.data.albums[0] || null;
    } catch (error) {
        console.error("Error fetching AM data:", error);
        return null;
    }
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    const id = (await params).id; // 'a', 'b', or 'c'
    console.log(id);

    const { searchParams } = new URL(request.url);
    let isrc = searchParams.get("isrc");
    let albumName = searchParams.get("albumName");
    let artistName = searchParams.get("artistName");

    const cookieStore = await cookies();
    const hasCookie = cookieStore.has("spotify_token");
    let token = hasCookie
        ? cookieStore.get("spotify_token")!.value
        : await getAccessToken();

    try {
        if (!albumName || !artistName) {
            const response = await axios.get(
                `https://api.spotify.com/v1/albums/${id}?market=BR`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            );

            isrc = response.data.external_ids?.isrc || "";
            albumName = response.data.name;
            artistName = response.data.artists[0].name;

            if (response.data.status === 429) {
                console.error("Too many requests, retrying after 2 seconds...");
                await new Promise((resolve) => setTimeout(resolve, 2000));
                token = await getAccessToken(); // Atualiza o token
                return GET(request, { params });
            }
        }

        const am = await getAMData(
            isrc || "",
            artistName || "",
            albumName || "",
        );

        return NextResponse.json(am);
    } catch (error) {
        console.error("Erro ao buscar álbum do Spotify:", error);
        return NextResponse.json(
            { error: "Erro ao buscar álbum do Spotify" },
            { status: 500 },
        );
    }
}
