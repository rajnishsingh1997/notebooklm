import { Inngest, NonRetriableError, type InngestFunction } from "inngest";
import { findChunksBySourceId } from "../repository/source-chunk.repository.js";
import { findSourceById } from "../repository/source.repository.js";
import {
    chunkSourceContent,
    embedAndIndexSource,
    extractSourceContent,
    markSourceFailed,
    markSourceProcessing,
} from "../services/source-processing.service.js";
import { deleteSourceVectors } from "./qdrant.js";

export const inngest = new Inngest({ id: "sourcebook" });

/**
 * Runs one step's work. If it fails because the source was deleted meanwhile,
 * removes any vectors the job saved after the delete and stops without retrying.
 */
async function stopIfDeleted<T>(sourceId: string, work: () => Promise<T>): Promise<T> {
    try {
        return await work();
    } catch (error) {
        if (await findSourceById(sourceId)) {
            throw error;
        }
        await deleteSourceVectors([sourceId]);
        throw new NonRetriableError("Source was deleted", { cause: error });
    }
}

/**
 * Turns a new source into searchable vectors: extract, chunk, then embed.
 * Each step is retried on its own; if one keeps failing, the source is `FAILED`.
 *
 * Inngest stores what steps return and sends it back to this server, so they
 * return only small values. The text and chunks are read from Postgres instead.
 */
export const processSource = inngest.createFunction(
    {
        id: "process-source",
        retries: 3,
        triggers: [{ event: "source/created" }],
        // A separate run, so it also covers failures outside the steps below.
        onFailure: async ({ event, error, step }) => {
            const { sourceId } = event.data.event.data;

            await step.run("mark-failed", async () => {
                const source = await findSourceById(sourceId);
                if (source) {
                    await markSourceFailed(sourceId, error, source.metadata);
                }
            });
        },
    },
    async ({ event, step }) => {
        const { sourceId } = event.data;

        await step.run("mark-processing", () =>
            stopIfDeleted(sourceId, async () => {
                await markSourceProcessing(sourceId);
            }),
        );

        await step.run("extract-and-chunk", () =>
            stopIfDeleted(sourceId, async () => {
                const { text, pages } = await extractSourceContent(sourceId);
                const chunks = await chunkSourceContent(sourceId, text, pages);

                return { chunkCount: chunks.length };
            }),
        );

        const result = await step.run("embed-and-index", () =>
            stopIfDeleted(sourceId, async () => {
                const source = await findSourceById(sourceId);
                if (!source) {
                    throw new Error("Source not found");
                }

                const chunks = await findChunksBySourceId(sourceId);
                // Ends by updating the source, which fails if it was deleted.
                await embedAndIndexSource(source, chunks);

                return { chunkCount: chunks.length };
            }),
        );

        return { sourceId, status: "READY", ...result };
    },
);

export const inngestFunctions: InngestFunction.Any[] = [processSource];
