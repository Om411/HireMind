import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

/**
 * Returns a configured Gemini LLM instance.
 * Low temperature for deterministic, structured JSON output.
 */
export function createLLM() {
    return new ChatGoogleGenerativeAI({
        apiKey: process.env.GEMINI_API_KEY,
        model: "gemini-2.5-flash",
        temperature: 0.2,
        maxRetries: 2,
    });
}
