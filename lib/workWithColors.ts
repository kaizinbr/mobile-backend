import chroma from "chroma-js";
import { Color } from "colorthief";

const FALLBACK_COLOR = "gray";
const TARGET_BACKGROUND_LUMINANCE = 0.22;
const MIN_WHITE_CONTRAST = 4.5;

const TARGET_LIGHTNESS = 0.4;
const LIGHTNESS_SPREAD = 0.34;
const MIN_LIGHTNESS = 0.16;
const MAX_LIGHTNESS = 0.55;

// Abaixo disso, o hue é ruído numérico (instável perto do cinza/preto/branco)
// — não confiamos nele pra reconstruir cor.
const MIN_SATURATION_TO_TRUST_HUE = 0.12;
const SATURATION_TARGET = 0.35;

function tentScore(value: number, target: number, spread: number): number {
    return Math.max(0, 1 - Math.abs(value - target) / spread);
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const hp = h / 60;
    const x = c * (1 - Math.abs((hp % 2) - 1));
    let r = 0,
        g = 0,
        b = 0;
    if (hp < 1) [r, g, b] = [c, x, 0];
    else if (hp < 2) [r, g, b] = [x, c, 0];
    else if (hp < 3) [r, g, b] = [0, c, x];
    else if (hp < 4) [r, g, b] = [0, x, c];
    else if (hp < 5) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    const m = l - c / 2;
    return [
        Math.round((r + m) * 255),
        Math.round((g + m) * 255),
        Math.round((b + m) * 255),
    ];
}

function rgbToHex(r: number, g: number, b: number): string {
    const h = (v: number) => v.toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
}

export function selectBackgroundColor(
    colors: Color[],
) {
    if (!colors || colors.length === 0) {
        return { background: FALLBACK_COLOR, textColor: "#ffffff" };
    }

    const vibrant = colors.filter(
        (c) => c.hsl().s / 100 >= MIN_SATURATION_TO_TRUST_HUE,
    );
    const pool = vibrant.length > 0 ? vibrant : colors;

    let best: Color | null = null;
    let bestScore = -Infinity;

    for (const color of pool) {
        const { s: saturationPercent, l: lightnessPercent } = color.hsl();
        const s = saturationPercent / 100;
        const l = lightnessPercent / 100;
        const dominanceScore = color.proportion;
        const lightnessScore = tentScore(l, TARGET_LIGHTNESS, LIGHTNESS_SPREAD);
        const saturationScore = Math.min(s / SATURATION_TARGET, 1);
        // console.log("SCORES:", dominanceScore, lightnessScore, saturationScore);

        const score =
            0.35 * dominanceScore +
            0.4 * lightnessScore +
            0.3 * saturationScore;

        if (score > bestScore) {
            bestScore = score;
            best = color;
        }
    }

    if (!best) {
        return { background: FALLBACK_COLOR, textColor: "#ffffff" };
    }

    const { h, s: saturationPercent, l: lightnessPercent } = best.hsl();
    const s = saturationPercent / 100;
    const l = lightnessPercent / 100;
    const adjustedL = Math.min(Math.max(l, MIN_LIGHTNESS), MAX_LIGHTNESS);

    // Se nem o melhor candidato bateu o mínimo de saturação confiável (imagem
    // genuinamente monocromática), devolve cinza puro em vez de inventar hue.
    if (s < MIN_SATURATION_TO_TRUST_HUE) {
        const gray = Math.round(adjustedL * 255);
        return {
            background: rgbToHex(gray, gray, gray),
            textColor: adjustedL > 0.5 ? "#000000" : "#ffffff",
        };
    }

    const adjustedS =
        s < SATURATION_TARGET ? Math.min(s * 1.4, SATURATION_TARGET) : s;
    const [r, g, b] = hslToRgb(h, adjustedS, adjustedL);

    return {
        background: rgbToHex(r, g, b),
        textColor: adjustedL > 0.5 ? "#000000" : "#ffffff",
    };
}


export function selectAlbumColor(colors: Color[]) {
    if (!colors || colors.length === 0) {
        return {
            background: FALLBACK_COLOR,
            hex: FALLBACK_COLOR,
            textColor: "#ffffff",
        };
    }

    if (colors[0].hex() === "#071525") {
        return { background: "#071525", hex: "#071525", textColor: "#ffffff" };
    }

    const vibrant = colors.filter(
        (c) => c.hsl().s >= MIN_SATURATION_TO_TRUST_HUE,
    );
    const pool = vibrant.length > 0 ? vibrant : colors;

    let best: Color | null = null;
    let bestScore = -Infinity;

    for (const color of pool) {
        const { s, l } = color.hsl();
        const dominanceScore = color.proportion;
        const lightnessScore = tentScore(l, TARGET_LIGHTNESS, LIGHTNESS_SPREAD);
        const saturationScore = Math.min(s / SATURATION_TARGET, 1);
        // console.log("SCORES:", dominanceScore, lightnessScore, saturationScore);

        const score =
            0.35 * dominanceScore +
            0.4 * lightnessScore +
            0.3 * saturationScore;

        if (score > bestScore) {
            bestScore = score;
            best = color;
        }
    }

    if (chroma(best ? best.hex() : FALLBACK_COLOR).luminance() > 0.7) {
        return {
            background: FALLBACK_COLOR,
            hex: FALLBACK_COLOR,
            textColor: "#ffffff",
        };
    }

    if (!best) {
        return {
            background: FALLBACK_COLOR,
            hex: FALLBACK_COLOR,
            textColor: "#ffffff",
        };
    }

    // console.log("Selected color:", best.hex(), "with score:", bestScore);

    return {
        background: best.hex(),
        hex: best.hex(),
        textColor:
            chroma(best.hex()).luminance() < TARGET_BACKGROUND_LUMINANCE
                ? "#ffffff"
                : "#000000",
    };
}
