/**
 * YouTube transcript extraction for YOUTUBE source imports.
 */

import {
    YoutubeTranscript,
    YoutubeTranscriptDisabledError,
    YoutubeTranscriptNotAvailableError,
    YoutubeTranscriptNotAvailableLanguageError,
    YoutubeTranscriptTooManyRequestError,
    YoutubeTranscriptVideoUnavailableError,
} from "youtube-transcript";
import { AppError, ValidationError } from "../types/app-error.js";

const VIDEO_ID_PATTERN = /^[\w-]{11}$/;
const YOUTUBE_HOSTS = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
]);
/** Path prefixes that are followed by the video id, e.g. `/shorts/<id>`. */
const ID_PATH_PREFIXES = new Set(["shorts", "embed", "live", "v"]);

/**
 * Reads the 11-character video id from a YouTube URL.
 *
 * Accepts `youtube.com/watch?v=<id>` (with `v` anywhere in the query),
 * `youtu.be/<id>`, and `youtube.com/{shorts,embed,live,v}/<id>`, on the
 * www, m and music subdomains.
 *
 * @param url - Any URL the user pasted
 * @returns The video id, or `null` when the URL is not a YouTube video link
 */
export function parseYoutubeVideoId(url: string): string | null {
    let parsed: URL;
    try {
        parsed = new URL(url.trim());
    } catch {
        return null;
    }

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return null;
    }

    const host = parsed.hostname.toLowerCase();
    const [first, second] = parsed.pathname.split("/").filter(Boolean);
    let videoId: string | null | undefined;

    if (host === "youtu.be") {
        videoId = first;
    } else if (YOUTUBE_HOSTS.has(host)) {
        if (first === "watch") {
            videoId = parsed.searchParams.get("v");
        } else if (first && ID_PATH_PREFIXES.has(first)) {
            videoId = second;
        }
    }

    return videoId && VIDEO_ID_PATTERN.test(videoId) ? videoId : null;
}

/**
 * Fetches the caption transcript and title of a YouTube video.
 *
 * @param url - YouTube video URL
 * @returns Video id, canonical watch URL, title (when YouTube returns one) and transcript text
 * @throws {ValidationError} When the URL is not a YouTube video, the video is
 *   unavailable, or it has no captions
 * @throws {AppError} 503 when YouTube is blocking the server, 502 on other failures
 */
export async function fetchYoutubeTranscript(url: string) {
    const videoId = parseYoutubeVideoId(url);

    if (!videoId) {
        throw new ValidationError("Enter a valid YouTube video URL");
    }

    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

    const [segments, title] = await Promise.all([
        YoutubeTranscript.fetchTranscript(videoId).catch((error: unknown) => {
            throw toAppError(error);
        }),
        fetchVideoTitle(watchUrl),
    ]);

    // Captions break lines mid-sentence; collapse all whitespace to single spaces.
    const content = segments
        .map((segment) => segment.text)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

    if (!content) {
        throw new ValidationError("This video's captions are empty");
    }

    return { videoId, url: watchUrl, title, content };
}

/**
 * Looks up a video's title through YouTube's oEmbed endpoint (no API key).
 * Best effort: any failure returns `undefined`, and the caller falls back to
 * another title.
 */
async function fetchVideoTitle(watchUrl: string): Promise<string | undefined> {
    try {
        const response = await fetch(
            `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`,
            { signal: AbortSignal.timeout(5000) },
        );

        if (!response.ok) {
            return undefined;
        }

        const data = (await response.json()) as { title?: unknown };
        return typeof data.title === "string" && data.title.trim()
            ? data.title.trim()
            : undefined;
    } catch {
        return undefined;
    }
}

/**
 * Turns a `youtube-transcript` failure into an `AppError`. Problems with the
 * video get a specific 400; problems on our side are logged and shown as a
 * generic message.
 */
function toAppError(error: unknown): AppError {
    if (
        error instanceof YoutubeTranscriptDisabledError ||
        error instanceof YoutubeTranscriptNotAvailableError ||
        error instanceof YoutubeTranscriptNotAvailableLanguageError
    ) {
        return new ValidationError("This video has no captions to import");
    }

    if (error instanceof YoutubeTranscriptVideoUnavailableError) {
        return new ValidationError(
            "This video is unavailable. It may be private or deleted",
        );
    }

    if (error instanceof YoutubeTranscriptTooManyRequestError) {
        console.error("YouTube is rate limiting transcript requests from this server");
        return new AppError(503, "YouTube import is unavailable right now. Try again later");
    }

    console.error("YouTube transcript fetch failed:", error);
    return new AppError(502, "Could not fetch the transcript from YouTube");
}
