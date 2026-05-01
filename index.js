import { readFile } from "fs/promises" // For reading the resume text file
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"; // For splitting the text into chunks
import { HuggingFaceInferenceEmbeddings } from "@langchain/community/embeddings/hf" // For creating embeddings    
import { loadEnvFile } from "process"
import { createClient } from "@supabase/supabase-js";
import { SupabaseVectorStore } from "@langchain/community/vectorstores/supabase";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";

loadEnvFile()


const resumeText = await readFile('./resume.txt', 'utf-8'); // Reading the resume text file

const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500, // For splitting the text into chunks of 500 characters
    chunkOverlap: 50, // For maintaining the context between chunks
}); // Creating a splitter for splitting the text into chunks

const docs = await splitter.createDocuments([resumeText]); // Creating documents from the text

const embeddings = new HuggingFaceInferenceEmbeddings({
    apiKey: process.env.HF_API_KEY,
    model: "sentence-transformers/all-MiniLM-L6-v2",
}) // Creating embeddings from the text

const client = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
)

// commenting becoz already stored in the database once
// SupabaseVectorStore.fromDocuments(docs, embeddings, {
//     client,
//     tableName: 'documents',
//     queryName: 'match_documents',
// })

const vectorStore = new SupabaseVectorStore(embeddings, {
    client,
    tableName: 'documents',
    queryName: 'match_documents', // Function to query the documents
}) // Creating a vector store

const retriever = vectorStore.asRetriever(); // Creating a retriever

const retrieveDocs = await retriever.invoke('what are strengths in my resume?'); // Retrieving documents

const context = retrieveDocs.map(doc => doc.pageContent).join('\n\n'); // Joining documents

const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
    model: "gemini-2.5-flash",
    temperature: 0.7,
    maxRetries: 1,
}) // Creating a language model 

const prompt = PromptTemplate.fromTemplate(`
    Your are a helpful carrer coach. Based on the following resume context, give constructive feedback about the user's strengths and what kinds of roles they are suited for.
    Resume:
    {context}
    
    Feedback:
`) // Creating a prompt template

const chain = prompt.pipe(llm).pipe(new StringOutputParser()) // Creating a chain
const result = await chain.invoke({ context }) // Invoking the chain

console.log(result) // Printing the result

