/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import axios from "axios";
import { cookies } from "next/headers";

import { getAccessToken } from "@/app/api/artists/[id]/infos/route";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    try {
        const { searchParams } = new URL(request.url);
        const page = searchParams.get("p");
        const pageNumber = page ? parseInt(page, 10) : 1;
        const pageSize = 10;
        const skip = (pageNumber - 1) * pageSize;

        const id = (await params).id; // 'a', 'b', or 'c'
        console.log(id);

        const url = new URL(request.url);
        const offset = (pageNumber - 1) * 50; 
        const limit = url.searchParams.get("limit") || "50"; 

        const cookieStore = await cookies();
        const hasCookie = cookieStore.has("spotify_token");
        const token = hasCookie
            ? cookieStore.get("spotify_token")!.value
            : await getAccessToken();

        const response = await axios.get(
            `https://api.spotify.com/v1/artists/${id}/albums?include_groups=album,single&limit=${limit}&offset=${offset}&market=BR`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            },
        );


        return NextResponse.json(response.data);
    } catch (err) {
        console.error("fetch error", err);
        return NextResponse.json(
            { error: "Failed to fetch reviews" },
            { status: 500 },
        );
    }
}
