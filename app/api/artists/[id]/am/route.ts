import { NextResponse, NextRequest } from "next/server";
import axios from "axios";
import { cookies } from "next/headers";
import { getAccessToken } from "@/app/api/artists/[id]/infos/route";

export async function getAMData(ID: string) {
    console.log("Fetching AM data for artist:", ID);

    try {
        const amResponse = await axios.get(
            `https://am-data.vercel.app/artists/details?artist=${ID}`,
        );
        return amResponse.data || null;
    } catch (error) {
        console.error("Error fetching AM data:", error);
        return null;
    }
}

export async function getAMID(artistName: string) {
    console.log("Fetching AM data for artist:", artistName);

    try {
        const amResponse = await axios.get(
            `https://am-data.vercel.app/search/artists?query=${encodeURIComponent(artistName)}`,
        );

        return amResponse.data.artists[0].id || null;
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
    let artistName = searchParams.get("artistName");

    const cookieStore = await cookies();
    const hasCookie = cookieStore.has("spotify_token");
    let token = hasCookie
        ? cookieStore.get("spotify_token")!.value
        : await getAccessToken();

    let ID = null;
    console.log("AM ID:", ID);

    try {
        if (!artistName) {
            const response = await axios.get(
                `https://api.spotify.com/v1/artists/${id}?market=BR`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            );

            artistName = response.data.name;

            if (response.data.status === 429) {
                console.error("Too many requests, retrying after 2 seconds...");
                await new Promise((resolve) => setTimeout(resolve, 2000));
                token = await getAccessToken(); // Atualiza o token
                return GET(request, { params });
            }
        }
        ID = await getAMID(artistName!);

        const am = await getAMData(ID);

        return NextResponse.json(am);
    } catch (error) {
        console.error("Erro ao buscar álbum do Spotify:", error);
        return NextResponse.json(
            { error: "Erro ao buscar álbum do Spotify" },
            { status: 500 },
        );
    }
}
