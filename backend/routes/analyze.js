import { Router } from "express";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { StringOutputParser } from "@langchain/core/output_parsers";

import { createEmbeddings } from "../services/embeddings.js";
import { upsertDocuments, createRetriever } from "../services/vectorStore.js";
import { createLLM } from "../services/llm.js";
import { analyzePrompt } from "../prompts/analyzePrompt.js";

const router = Router();

/**
 * POST /api/analyze
 * Body: { resumeText: string, jobDescription: string }
 * Returns structured JSON analysis of the resume against the job description.
 */
router.post("/", async (req, res) => {
    const { resumeText, jobDescription } = req.body;

    // ── Validation ──────────────────────────────────────────────────────────
    if (!resumeText || typeof resumeText !== "string" || resumeText.trim().length === 0) {
        return res.status(400).json({ error: "resumeText is required and must be a non-empty string." });
    }
    if (!jobDescription || typeof jobDescription !== "string" || jobDescription.trim().length === 0) {
        return res.status(400).json({ error: "jobDescription is required and must be a non-empty string." });
    }

    try {
        // ── Step 1: Chunk the resume ─────────────────────────────────────────
        const splitter = new RecursiveCharacterTextSplitter({
            chunkSize: 500,
            chunkOverlap: 50,
        });
        const docs = await splitter.createDocuments([resumeText.trim()]);

        // ── Step 2: Embed & upsert into Supabase ─────────────────────────────
        const embeddings = createEmbeddings();
        await upsertDocuments(docs, embeddings);

        // ── Step 3: Retrieve the most relevant chunks ─────────────────────────
        const retriever = createRetriever(embeddings);
        const relevantDocs = await retriever.invoke(jobDescription);
        const context = relevantDocs.map((doc) => doc.pageContent).join("\n\n");

        // ── Step 4: Build chain and invoke Gemini ─────────────────────────────
        const llm = createLLM();
        const chain = analyzePrompt.pipe(llm).pipe(new StringOutputParser());

        const rawResult = await chain.invoke({ context, jobDescription });

        // ── Step 5: Parse and return structured JSON ──────────────────────────
        let analysis;
        try {
            // Strip any accidental markdown code fences Gemini may add
            const cleaned = rawResult
                .replace(/^```json\s*/i, "")
                .replace(/^```\s*/i, "")
                .replace(/```\s*$/i, "")
                .trim();

            analysis = JSON.parse(cleaned);
        } catch (parseError) {
            console.error("JSON parse failed. Raw Gemini output:\n", rawResult);
            return res.status(502).json({
                error: "The AI returned an unexpected response format. Please try again.",
                raw: rawResult,
            });
        }

        // Validate expected keys are present
        const requiredKeys = [
            "overall_match_score",
            "strengths",
            "weaknesses",
            "matching_keywords",
            "missing_keywords",
            "ats_score",
            "top_recommendation",
        ];
        const missingKeys = requiredKeys.filter((k) => !(k in analysis));
        if (missingKeys.length > 0) {
            console.warn("Gemini response missing keys:", missingKeys);
            return res.status(502).json({
                error: `AI response is missing required fields: ${missingKeys.join(", ")}`,
                partial: analysis,
            });
        }

        return res.status(200).json(analysis);
    } catch (err) {
        console.error("Error in /api/analyze:", err);
        return res.status(500).json({ error: "Internal server error. Check server logs." });
    }
});

export default router;
