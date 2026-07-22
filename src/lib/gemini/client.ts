import { GoogleGenerativeAI } from "@google/generative-ai";

export function getGeminiClient(): GoogleGenerativeAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenerativeAI(apiKey);
}

export function getGeminiModel() {
  const client = getGeminiClient();
  if (!client) return null;
  return client.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
}
