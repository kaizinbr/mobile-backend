import { NextResponse } from "next/server";
import axios from "axios";
import { cookies } from "next/headers";

import { getArtistLastfmInfo } from "@/app/api/artists/[id]/infos/route";

import { getAccessToken } from "@/app/api/artists/[id]/infos/route";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const id = (await params).id; // 'a', 'b', or 'c'
    console.log(id);

    const cookieStore = await cookies();
    const hasCookie = cookieStore.has("spotify_token");
    let token = hasCookie
        ? cookieStore.get("spotify_token")!.value
        : await getAccessToken();

    try {
        const response = await axios.get(
            `https://api.spotify.com/v1/artists/${id}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            },
        );

        console.log(response.data);

        if (response.data.status === 429) {
            // Lógica para lidar com o erro 429 (Too Many Requests)
            console.error("Too many requests, retrying after 2 seconds...");
            await new Promise((resolve) => setTimeout(resolve, 2000));
            token = await getAccessToken(); // Atualiza o token
            return GET(request, { params });
        }

        const infos = await getArtistLastfmInfo(response.data.name);

        return NextResponse.json({ ...response.data, ...infos });
    } catch (error) {
        console.error("Erro ao buscar álbum do Spotify:", error);
        return NextResponse.json(
            { error: "Erro ao buscar álbum do Spotify" },
            { status: 500 },
        );
    }
}
