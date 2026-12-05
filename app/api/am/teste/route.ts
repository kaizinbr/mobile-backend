/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import axios from "axios";
import { cookies } from "next/headers";
import { getToken } from "@/lib/am/get-token";

export interface URLMeta {
    storefront: string;
    urlType: string;
    id: string;
}

export async function getSongMeta(
    urlMeta: URLMeta,
    token: string,
): Promise<any | null> {
    // Replace 'any' with a proper type definition for the song response
    const url = `https://amp-api.music.apple.com/v1/catalog/${urlMeta.storefront}/${urlMeta.urlType}/${urlMeta.id}`;

    const queryParams = new URLSearchParams({
        include: "albums,explicit",
        extend: "extendedAssetUrls",
        l: "",
    });

    const response = await fetch(`${url}?${queryParams.toString()}`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            Origin: "https://music.apple.com",
        },
    });

    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const songResponse = await response.json();

    // Assuming the response has a 'data' array of songs
    for (const song of songResponse.data) {
        if (song.id === urlMeta.id) {
            return song;
        }
    }

    return null; // No matching song found
}

export async function GET(
    request: Request,
) {
    const cookieStore = await cookies();
    const hasCookie = cookieStore.has("spotify_token");
    // let token = hasCookie
    //     ? cookieStore.get("spotify_token")!.value
    //     : await getAccessToken();

    const token = await getToken();
    console.log("Token:", token);

    return NextResponse.json({ message: "Token fetched successfully", token });
    // try {
    //     const response = await axios.get(
    //         `https://api.spotify.com/v1/artists/${id}`,
    //         {
    //             headers: {
    //                 Authorization: `Bearer ${token}`,
    //             },
    //         },
    //     );

    //     console.log(response.data);

    //     if (response.data.status === 429) {
    //         // Lógica para lidar com o erro 429 (Too Many Requests)
    //         console.error("Too many requests, retrying after 2 seconds...");
    //         await new Promise((resolve) => setTimeout(resolve, 2000));
    //         token = await getAccessToken(); // Atualiza o token
    //         return GET(request, { params });
    //     }

    //     const infos = await getArtistLastfmInfo(response.data.name);

    //     return NextResponse.json({ ...response.data, ...infos });
    // } catch (error) {
    //     console.error("Erro ao buscar álbum do Spotify:", error);
    //     return NextResponse.json(
    //         { error: "Erro ao buscar álbum do Spotify" },
    //         { status: 500 },
    //     );
    // }
}
