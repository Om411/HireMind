import { HuggingFaceInferenceEmbeddings } from "@langchain/community/embeddings/hf";

/**
 * Returns a configured HuggingFace embeddings instance.
 * Model: sentence-transformers/all-MiniLM-L6-v2 (384-dim)
 */
export function createEmbeddings() {
    return new HuggingFaceInferenceEmbeddings({
        apiKey: process.env.HF_API_KEY,
        model: "sentence-transformers/all-MiniLM-L6-v2",
    });
}
