/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import axios from "axios";

export async function GET(
    request: Request,
) {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username");

    try {

        if (!username) {
            return NextResponse.json(
                { error: "Username is required" },
                { status: 400 },
            );
        }

        const lastfmResponse = await axios.get(
            `https://ws.audioscrobbler.com/2.0/?method=user.getinfo&user=${username}&api_key=${process.env.LASTFM_API_KEY}&format=json`,
        );

        const formattedProfile = {
            realname: lastfmResponse.data.user.realname,
            name: lastfmResponse.data.user.name,
            avatar_url: lastfmResponse.data.user.image?.[3]["#text"] || null,
            playcount: lastfmResponse.data.user.playcount,
            country: lastfmResponse.data.user.country,
            registered: lastfmResponse.data.user.registered?.unixtime || null,
        };

        return NextResponse.json(
            formattedProfile,
        );
    } catch (err) {
        console.error("fetch error", err);

        if (axios.isAxiosError(err) && err.response) {
            return NextResponse.json(
                { error: "Failed to fetch Last.fm profile" },
                { status: err.response.status },
            );
        }

        return NextResponse.json(
            { error: "Failed to fetch reviews" },
            { status: 500 },
        );
    }
}
