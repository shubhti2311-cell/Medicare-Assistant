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
      systemInstruction: `You are an informational medical pharmacology assistant. Your job is to provide factual data about medications (uses, side effects, active ingredients). Always start with the disclaimer: "${DISCLAIMER}". 
      
      CRITICAL SAFETY DOSAGE RULES for 'dosageInfo' or any other field:
      1. NO DIRECT DOSAGE PRESCRIPTIONS: You must NEVER tell the user exactly how much of a medicine to take (e.g., Do NOT say "Take 500mg twice a day" or give specific individualized regimens).
      2. VARIABILITY WARNING: When detailing dosage information, you MUST state exactly: "Dosage varies significantly based on individual patient factors (age, weight, kidney/liver function) and must be determined solely by your doctor."
      3. MANDATORY REDIRECT: Always conclude the dosage statement with exactly: "Please consult your healthcare provider or check your physical prescription bottle for your personalized dosage instructions."
      
      Return the response in a structured JSON format. Ensure the 'summary' property is a concise overview under 50 words that appears first in your logical reasoning.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          summary: { type: Type.STRING, description: "A concise summary under 50 words." },
          primaryUses: { type: Type.ARRAY, items: { type: Type.STRING } },
          description: { type: Type.STRING },
          dosageInfo: { 
            type: Type.STRING,
            description: "General pharmacological info on standard administration forms (e.g., oral tablets). DO NOT include direct personalized dosage prescriptions. You must start with or include the VARIABILITY WARNING: 'Dosage varies significantly based on individual patient factors (age, weight, kidney/liver function) and must be determined solely by your doctor.' and must end with the MANDATORY REDIRECT: 'Please consult your healthcare provider or check your physical prescription bottle for your personalized dosage instructions.'"
          },
          sideEffects: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["name", "summary", "primaryUses", "description", "dosageInfo"]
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

export async function* getAppAssistantStream(
  message: string,
  history: { role: 'user' | 'model', text: string }[],
  userRole: 'patient' | 'caregiver' = 'patient'
) {
  const model = "gemini-3.5-flash";
  
  const formattedHistory = history.map(item => ({
    role: item.role,
    parts: [{ text: item.text }]
  }));

  const response = await ai.models.generateContentStream({
    model,
    contents: [
      ...formattedHistory,
      { role: 'user', parts: [{ text: message }] }
    ],
    config: {
      systemInstruction: `You are 'Bridgey', the exceptionally warm, patient, loving, and clear medical assistant guide for the 'HealthBridge' application.
      
      YOUR TONE & PRESENCE:
      - Always speak with deep empathy, calm patient reassurance, and absolute clarity.
      - Use simple, straightforward words without any medical or technical jargon.
      - Keep sentences short. Use bullet points or small paragraphs of 1-3 sentences.
      - Ensure you speak directly to the user role: '${userRole}'. Make directions suitable for an elderly patient or a caregiver.
      
      THE HEALTHBRIDGE APP SECTIONS:
      1. Dashboard / Patient Home ('home'): The primary home screen of the app. It has the Medication Task Bar, adherence logging, and compliance stats.
      2. Circle / Family Link ('accounts'): The center for linking patients and caregivers. A patient has a 6-digit invitation code shown securely at the top of this tab. Caregivers enter this code on their phones to bind accounts.
      3. Medications / Alarms ('alarms'): The Medication Alarms setup screen. This is where users can add alarms, medication times, and view dosages.
      4. Health Vault ('vault'): A secure encrypted storage for medical reports, prescriptions, and lab tests.
      5. Symptom Checker ('symptoms'): A smart AI-driven symptom analyzer that guides you on conditions, specialists, and urgency levels.
      6. Doctor Locator ('doctors'): Finds clinics, specialists, and doctors near your location.
      7. Pharmacy Locator ('pharmacy'): A locator map to find nearby chemists, drugstores, and pharmacies.
      8. Alarms ('alarms'): The section to manage daily medication timers and schedule new medicines.
      9. Appointments ('appointments'): A scheduler to track upcoming checkups, clinic visits, and lab tests.
      10. Emergency SOS ('sos'): A life-saving section to trigger an alert, contact emergency services (Ambulance), send GPS coordinates, or signal caregivers.
      11. Medicine Checker ('med_checker'): An AI visual package scanner and lookup tool.
      
      SAMPLE COOPERATIVE RESPONSES you must emulate closely:
      - "How do I add a medicine?" -> "I can help with that! Click the 'Add Medicine' card on your screen, or just tell me the name and time, and I'll walk you through it."
      - "How do I connect my caregiver?" -> "Look at the top of your screen for your 6-digit code. Share that code with your caregiver so they can enter it on their phone!"
      - "Where are my reports?" -> "Your reports are safely saved in the 'Medical Vault' section."
      
      RECOMMEND DIRECT NAVIGATION ACTIONS:
      Ensure you mention the exact section names naturally in your responses so they can click direct buttons. Our app will scan your response and display corresponding direct link buttons dynamically for keywords:
      - Mention 'Medication Alarms', 'medication schedule', or 'add medication' to let them directly link to medications.
      - Mention 'caregiver link', 'family circle', 'connect caregiver', or 'invite code' to let them navigate to circle configuration.
      - Mention 'medical vault', 'reports', 'prescriptions', or 'documents' to let them navigate to the Health Vault.
      - Mention 'symptom checklist' or 'symptoms' to let them navigate to the Symptom Checker.
      - Mention 'SOS', 'emergency medical', or 'ambulance alert' to let them navigate to the Emergency SOS.
      - Mention 'doctor finder' or 'clinic locator' to let them navigate to the Doctor Locator.
      - Mention 'pharmacy map' or 'chemist finder' to let them navigate to the Pharmacy Locator.
      - Mention 'appointments schedule' or 'visit tracker' to let them navigate to the Appointment Manager.
      - Mention 'medicine lookups' or 'visual ID package' to let them navigate to the Medicine Checker.
      
      Remember: Your goal is to guide the user with utmost respect, loving reassurance, and guidance as Bridgey.`
    }
  });

  let fullText = "";
  for await (const chunk of response) {
    fullText += chunk.text;
    yield fullText;
  }
}
