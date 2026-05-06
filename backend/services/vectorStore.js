import { createClient } from "@supabase/supabase-js";
import { SupabaseVectorStore } from "@langchain/community/vectorstores/supabase";

/**
 * Creates a fresh Supabase client instance.
 */
export function createSupabaseClient() {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_KEY
    );
}

/**
 * Upserts documents into Supabase and returns the vector store instance.
 * Deletes all existing rows first so every /api/analyze call starts fresh.
 *
 * @param {import("@langchain/core/documents").Document[]} docs
 * @param {import("@langchain/community/embeddings/hf").HuggingFaceInferenceEmbeddings} embeddings
 */
export async function upsertDocuments(docs, embeddings) {
    const client = createSupabaseClient();

    // Clear old embeddings so stale data doesn't pollute results
    await client.from("documents").delete().neq("id", 0);

    const vectorStore = await SupabaseVectorStore.fromDocuments(docs, embeddings, {
        client,
        tableName: "documents",
        queryName: "match_documents",
    });

    return vectorStore;
}

/**
 * Returns a retriever backed by the Supabase vector store (read-only, no upsert).
 *
 * @param {import("@langchain/community/embeddings/hf").HuggingFaceInferenceEmbeddings} embeddings
 */
export function createRetriever(embeddings) {
    const client = createSupabaseClient();

    const vectorStore = new SupabaseVectorStore(embeddings, {
        client,
        tableName: "documents",
        queryName: "match_documents",
    });

    return vectorStore.asRetriever({ k: 6 });
}
