import { GoogleGenAI, Type } from "@google/genai";
import { SymptomResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const DISCLAIMER = "Disclaimer: I am an AI, not a doctor. This information is for educational purposes. Consult a professional for diagnosis.";

export async function* checkSymptoms(symptoms: string) {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContentStream({
    model,
    contents: `Analyze these symptoms: "${symptoms}". 
    Provide potential conditions, the type of specialist to see, and an urgency level.
    If symptoms like "chest pain", "difficulty breathing", "severe bleeding", or "unconsciousness" are mentioned, set urgency to "emergency".`,
    config: {
      systemInstruction: `You are a medical assistant AI. Always start your analysis with: "${DISCLAIMER}". 
      Be concise, clear, and use non-jargon language. 
      If life-threatening symptoms are detected, prioritize immediate emergency care.
      Return the response in a structured JSON format.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          potentialConditions: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          specialistType: { type: Type.STRING },
          urgency: { 
            type: Type.STRING, 
            enum: ['low', 'medium', 'high', 'emergency'] 
          },
          advice: { type: Type.STRING }
        },
        required: ["potentialConditions", "specialistType", "urgency", "advice"]
      }
    }
  });

  let fullText = "";
  for await (const chunk of response) {
    fullText += chunk.text;
    yield fullText;
  }
}

export async function* lookupMedicine(query: string) {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContentStream({
    model,
    contents: `Provide information for the drug: "${query}". Include a short 50-word summary first, then primary uses, a brief description, common dosage, and side effects.`,
    config: {
      systemInstruction: `You are a pharmacology assistant. Always start with the disclaimer: "${DISCLAIMER}". 
      Return the response in a structured JSON format. Ensure the 'summary' property is a concise overview under 50 words that appears first in your logical reasoning.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          summary: { type: Type.STRING, description: "A concise summary under 50 words." },
          primaryUses: { type: Type.ARRAY, items: { type: Type.STRING } },
          description: { type: Type.STRING },
          dosageInfo: { type: Type.STRING },
          sideEffects: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["name", "summary", "primaryUses", "description"]
      }
    }
  });

  let fullText = "";
  for await (const chunk of response) {
    fullText += chunk.text;
    try {
      // Try to parse partial JSON? No, standard JSON.parse will fail on partials.
      // For now, we accumulate and yield the full text so the caller can see progress if they want,
      // but primarily we want the end result to be parsed.
      // To make it REALLY fast, we'd avoid JSON during stream, but let's try to just use streaming
      // and update the full object as it grows if possible (hard with JSON).
      
      // Better approach: yield the full text so UI can show it.
      yield fullText;
    } catch (e) {
      // ignore
    }
  }
}

export async function extractMedicineNameFromImage(base64Image: string): Promise<string | null> {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          { text: "Look at this image of a medicine package or bottle. Extract the main name of the medicine. Return only the name, nothing else. If no medicine name is found, return 'null'." },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(',')[1] // Remove the data:image/jpeg;base64, prefix
            }
          }
        ]
      }
    ]
  });

  const text = response.text?.trim() || "null";
  return text.toLowerCase() === "null" ? null : text;
}
