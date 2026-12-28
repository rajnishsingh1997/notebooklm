/**
 * Firecrawl integration for scraping website content into markdown sources.
 *
 * Requires `FIRECRAWL_API_KEY` in the environment.
 */

import Firecrawl, { SdkError } from "firecrawl";
import { AppError, ValidationError } from "../types/app-error.js";

const IMPORT_UNAVAILABLE = "Website import is unavailable right now";

/**
 * Scrapes a public URL and returns clean markdown suitable for RAG indexing.
 *
 * @param url - Page URL to scrape (must be reachable by Firecrawl)
 * @returns Markdown content, optional page title, and canonical source URL
 * @throws {AppError} 503 when Firecrawl is not configured or out of credits
 * @throws {ValidationError} When the URL cannot be scraped or has no content
 * @throws {AppError} 429, 502 or 504 when Firecrawl is rate limited, failing or too slow
 */
export async function scrapeWebsite(url: string) {
    const apiKey = process.env.FIRECRAWL_API_KEY;

    if (!apiKey) {
        console.error("FIRECRAWL_API_KEY is not set");
        throw new AppError(503, IMPORT_UNAVAILABLE);
    }

    const client = new Firecrawl({ apiKey });

    const result = await client
        .scrape(url, { formats: ["markdown"] })
        .catch((error: unknown) => {
            throw toAppError(error);
        });

    const siteStatus = result.metadata?.statusCode;
    if (siteStatus && siteStatus >= 400) {
        throw new ValidationError(
            `The website responded with an error (HTTP ${siteStatus})`,
        );
    }

    const markdown = result.markdown?.trim();

    if (!markdown) {
        throw new ValidationError("Could not extract content from this URL");
    }

    return {
        markdown,
        title: result.metadata?.title,
        sourceUrl: result.metadata?.sourceURL ?? url,
    };
}

/**
 * Turns a Firecrawl SDK failure into an `AppError` with a status and message
 * that make sense to the client. Problems on our side (API key, credits,
 * Firecrawl outages) are logged in full but shown to the user only as a
 * generic message.
 */
function toAppError(error: unknown): AppError {
    if (!(error instanceof SdkError)) {
        console.error("Unexpected Firecrawl error:", error);
        return new AppError(502, IMPORT_UNAVAILABLE);
    }

    const { status, code } = error;

    if (status === 408 || code === "ECONNABORTED" || code === "ETIMEDOUT") {
        return new AppError(504, "The website took too long to respond");
    }

    if (status === 429) {
        return new AppError(
            429,
            "Too many website imports. Try again in a minute",
        );
    }

    if (status === 401 || status === 402 || status === 403) {
        console.error(`Firecrawl rejected the request (${status}):`, error.message);
        return new AppError(503, IMPORT_UNAVAILABLE);
    }

    if (status && status >= 400 && status < 500) {
        return new ValidationError(
            "This website can't be imported. Check the URL and try again",
        );
    }

    console.error(`Firecrawl request failed (${status ?? code ?? "no status"}):`, error.message);
    return new AppError(502, IMPORT_UNAVAILABLE);
}
