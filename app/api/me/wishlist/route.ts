import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import { auth } from "@/auth";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
       const session = await auth.api.getSession({
        headers: await headers()
    })

    if (!session?.user?.id) {
        return NextResponse.json(
            { error: "Parece que não está autenticado" },
            { status: 401 }
        );
    }

    try {
        
        const wishlistedAlbums = await prisma.wishlist.findMany({
            where: {
                profileId: session.user.id,
            },
            orderBy: {
                addedAt: "desc",
            },
        });

        return NextResponse.json(wishlistedAlbums, { status: 200 });
    } catch (err) {
        console.error("fetch error", err);
        return NextResponse.json(
            { error: "Failed to fetch wishlisted albums" },
            { status: 500 },
        );
    }
}
