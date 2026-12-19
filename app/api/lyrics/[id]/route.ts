import { NextResponse } from "next/server";
import axios from "axios";

async function getLrcRedLyrics(trackId: string, isrc: string | null, track_name?: string, track_artist?: string) {
    if (!isrc || isrc.trim() === "" || isrc === "null") {
        console.error("ISRC não fornecido para a faixa:", trackId);

        if (!track_name || !track_artist) {
            console.error(
                "Parâmetros insuficientes fornecidos para buscar letras no LRC.RED:",
                { track_name, track_artist },
            );
            return null;
        }

        try {
            const searchResponse = await axios.get(
                `https://lrc.red/search.json?q=${track_name} ${track_artist}`,
                {
                    headers: {
                        "X-Client-ID":
                            "MyApp/1.0 (https://whistle.kaizin.work; kaizin@kaizin.work)",
                    },
                },
            );

            // console.log("LRC.RED search response:", searchResponse.data.hits[0]);
            const result = searchResponse.data.hits[0];


            if (!searchResponse.data || searchResponse.data.length === 0) {
                console.error("Nenhuma letra encontrada para a faixa:", { track_name, track_artist });
                return null;
            }

            const response = await axios.get(`https://lrc.red/s/${result.isrc}.lrc`, {
                headers: {
                    "X-Client-ID":
                        "MyApp/1.0 (https://whistle.kaizin.work; kaizin@kaizin.work)",
                },
            });

            const lyrics = await response.data;
            return lyrics;
        } catch (error) {
            console.error("Error fetching lyrics:", error);
            return null;
        }
    }
    try {
        const response = await axios.get(`https://lrc.red/s/${isrc}.lrc`, {
            headers: {
                "X-Client-ID":
                    "MyApp/1.0 (https://whistle.kaizin.work; kaizin@kaizin.work)",
            },
        });

        const lyrics = await response.data;
        return lyrics;
    } catch (error) {
        console.error("Error fetching lyrics:", error);
        return null;
    }
}

async function getLRCLIBLyrics(
    track_name: string | null,
    track_artist: string[] | null,
    album_name: string | null,
    duration: string | null,
) {
    if (!track_name || !track_artist) {
        console.error(
            "Parâmetros insuficientes fornecidos para buscar letras no LRCLIB:",
            { track_name, track_artist, album_name, duration },
        );
        return null;
    }

    try {
        const durationInSeconds = duration
            ? Math.floor(parseInt(duration) / 1000)
            : null;
        const response = await axios.get(
            `https://lrclib.net/api/get?track_name=${track_name}&artist_name=${track_artist}&album_name=${album_name}&duration=${durationInSeconds}`,
            {
                headers: {
                    "X-Client-ID":
                        "MyApp/1.0 (https://whistle.kaizin.work; kaizin@kaizin.work)",
                },
            },
        );

        const lyrics = await response.data;
        return lyrics;
    } catch (error) {
        console.error("Error fetching lyrics:", error);
        throw error;
    }
}

async function getLyricaLyrics(
    track_name: string | null,
    track_artist: string[] | null,
) {
    if (!track_name || !track_artist) {
        console.error(
            "Parâmetros insuficientes fornecidos para buscar letras no LRCLIB:",
            { track_name, track_artist },
        );
        return null;
    }

    try {
        const response = await axios.get(
            `https://lyrica-pi.vercel.app/lyrics/?song=${track_name}&artist=${track_artist}&timestamps=true&word=true&romanize=true`,
            {
                headers: {
                    "X-Client-ID":
                        "MyApp/1.0 (https://whistle.kaizin.work; kaizin@kaizin.work)",
                },
            },
        );

        const lyrics = await response.data;
        return lyrics;
    } catch (error) {
        console.error("Error fetching lyrics:", error);
        throw error;
    }
}

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const id = (await params).id;

    const { searchParams } = new URL(request.url);

    const isrc = searchParams.get("isrc");
    const track_name = searchParams.get("track_name");
    const track_artist = searchParams.get("track_artist");
    const album_name = searchParams.get("album_name");
    const duration = searchParams.get("duration");

    let attempts = 0;
    const maxAttempts = 2;

    if (!id) {
        return NextResponse.json(
            { error: "ID não fornecido" },
            { status: 400 },
        );
    }

    const LRCREDLyrics = await getLrcRedLyrics(id, isrc, track_name || undefined, track_artist || undefined);
    const LRCLIBLyrics = await getLRCLIBLyrics(
        track_name,
        track_artist ? [track_artist] : null,
        album_name,
        duration,
    );

    // const LyricaLyrics = await getLyricaLyrics(
    //     track_name,
    //     track_artist ? [track_artist] : null,
    // );
    // console.log("Lyrics fetched:", LRCREDLyrics);

    while (attempts < maxAttempts) {
        try {
            const response = await axios.get(
                `https://lyrics.kaizin.work/?trackid=${id}`,
                { responseType: "text" },
            );

            let data = response.data;

            if (typeof data === "string") {
                const jsonStart = data.indexOf("{");
                if (jsonStart !== -1) {
                    const jsonString = data.slice(jsonStart);
                    try {
                        data = JSON.parse(jsonString);
                    } catch (parseError) {
                        attempts++;
                        continue;
                    }
                }
            }

            return NextResponse.json({
                ...data,
                providers: {
                    "LRC.RED": LRCREDLyrics,
                    LRCLIB: LRCLIBLyrics,
                    // "Lyrica": LyricaLyrics,
                },
            });
        } catch (error) {
            if (axios.isAxiosError(error) && error?.status === 404) {
                return NextResponse.json(
                    { error: "Faixa não encontrada" },
                    { status: 404 },
                );
            }
            attempts++;
            if (attempts >= maxAttempts) {
                return NextResponse.json(
                    { error: "Erro ao buscar letras" },
                    { status: 500 },
                );
            }
        }
    }
    // Garante que sempre retorna uma resposta
    return NextResponse.json(
        { error: "Erro desconhecido" },

        { status: 500 },
    );
}
