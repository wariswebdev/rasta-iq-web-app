import { INITIAL_ROADS } from "../data/karachiRoads.js";

/**
 * Fallback parser for offline demo mode, missing API key, or API rate limits.
 * Intelligently matches Roman Urdu, English, or Urdu keywords against road list.
 */
function mockRoadReportAnalysis(userText, userTrustScore, roadsList) {
  const textLower = userText.toLowerCase();

  // Keyword mapping for Karachi roads (English, Urdu & Roman Urdu)
  let matchedRoad = roadsList.find((road) => {
    const nameLower = road.name.toLowerCase();
    const areaLower = road.area.toLowerCase();
    const idLower = road.id.toLowerCase();

    if (nameLower.includes("university") && (textLower.includes("univ") || textLower.includes("nipa") || textLower.includes("ned") || textLower.includes("ku"))) return true;
    if (nameLower.includes("nazimabad") && (textLower.includes("nazimabad") || textLower.includes("sakhi") || textLower.includes("buffer"))) return true;
    if (nameLower.includes("isphahani") && (textLower.includes("isphahani") || textLower.includes("sphani") || textLower.includes("scheme 33") || textLower.includes("maskan"))) return true;
    if (nameLower.includes("faisal") && (textLower.includes("faisal") || textLower.includes("nursery") || textLower.includes("karsaz") || textLower.includes("baloch"))) return true;
    if (nameLower.includes("jinnah") && (textLower.includes("jinnah") || textLower.includes("saddar") || textLower.includes("capri") || textLower.includes("tower"))) return true;

    return textLower.includes(nameLower) || textLower.includes(areaLower) || textLower.includes(idLower);
  });

  // Default to first road if no explicit match found
  if (!matchedRoad && roadsList.length > 0) {
    matchedRoad = roadsList[0];
  }

  let safetyScore = matchedRoad ? matchedRoad.safetyScore : 60;
  let frictionScore = matchedRoad ? matchedRoad.frictionScore : 50;
  let status = matchedRoad ? matchedRoad.status : "Moderate Traffic";
  let hazard_summary = "Reported traffic condition update";

  // Roman Urdu & English hazard keyword analysis
  const isTrafficJam = /jam|rush|traffic|dhaka|heavy|slow|kharaab|band/i.test(textLower);
  const isHazardous = /water|pani|rain|barish|hole|gadda|pothole|accident|dakait|dacoity|snatching|crime|dark|andhera/i.test(textLower);
  const isClear = /clear|saaf|open|smooth|khula|no traffic/i.test(textLower);

  if (isClear) {
    status = "Clear";
    safetyScore = Math.min(100, safetyScore + 15);
    frictionScore = Math.max(10, frictionScore - 30);
    hazard_summary = "Road reported clear with normal traffic flow";
  } else if (isHazardous) {
    status = "Hazardous";
    safetyScore = Math.max(15, safetyScore - 30);
    frictionScore = Math.min(95, frictionScore + 20);
    if (/water|pani|rain|barish/i.test(textLower)) {
      hazard_summary = "Waterlogging and slippery road conditions reported";
    } else if (/dakait|dacoity|snatching|crime|dark|andhera/i.test(textLower)) {
      hazard_summary = "Street security risk and poor lighting reported";
    } else {
      hazard_summary = "Road hazard / damaged surface reported";
    }
  } else if (isTrafficJam) {
    status = "Heavy Traffic";
    frictionScore = Math.min(95, frictionScore + 25);
    safetyScore = Math.max(30, safetyScore - 10);
    hazard_summary = "Heavy congestion and traffic bottleneck reported";
  }

  const verified = userTrustScore >= 50;

  return {
    matched_road_id: matchedRoad ? matchedRoad.id : null,
    safetyScore,
    frictionScore,
    hazard_summary,
    status,
    verified,
    ai_reasoning: `[Offline Fallback AI] Processed report "${userText.slice(0, 40)}...". Matched corridor "${matchedRoad?.name || "Unknown"}". Anti-poisoning check: Trust Score ${userTrustScore} (${verified ? "Verified" : "Unverified"}).`
  };
}

/**
 * Analyzes traffic and road safety reports using Gemini 2.5 Flash API.
 * Supports reports in English, Urdu, or Roman Urdu.
 *
 * @param {string} userText - User submitted report text (English, Urdu, or Roman Urdu)
 * @param {number} userTrustScore - Trust score of reporting user (0-100)
 * @param {Array} roadsList - Array of road corridor objects
 * @returns {Promise<Object>} Analysis result with scores, status, verification, and reasoning
 */
export async function analyzeRoadReportWithGemini(userText, userTrustScore, roadsList = INITIAL_ROADS) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey) {
    console.warn("RastaIQ: VITE_GEMINI_API_KEY missing. Using fallback mock parser.");
    return mockRoadReportAnalysis(userText, userTrustScore, roadsList);
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const prompt = `You are RastaIQ AI, an intelligent traffic & road safety analyzer for Karachi, Pakistan.
Analyze the following user road report which may be written in English, Urdu, or Roman Urdu (e.g. "NIPA Chowrangi pe heavy traffic jam hai aur gadday hain").

Available Karachi Road Corridors:
${JSON.stringify(
  roadsList.map((r) => ({
    id: r.id,
    name: r.name,
    area: r.area,
    status: r.status,
    safetyScore: r.safetyScore,
    frictionScore: r.frictionScore,
    hazard: r.hazard
  })),
  null,
  2
)}

User Report: "${userText}"
User Trust Score: ${userTrustScore} / 100

Instructions:
1. Identify the closest matching road corridor ID from the provided list ('matched_road_id'). If uncertain, match to the most relevant corridor based on landmarks (e.g., NIPA -> University Road, Maskan -> Abul Hasan Isphahani, Sakhi Hassan -> Naya Nazimabad, Karsaz/Nursery -> Shahrah-e-Faisal, Capri/Saddar -> M.A. Jinnah Road).
2. Calculate updated safetyScore (0-100) based on hazards, lighting, security, or road damage reported.
3. Calculate updated frictionScore (0-100) based on traffic flow, bottlenecks, or jams reported.
4. Summarize the hazard into a concise phrase ('hazard_summary').
5. Determine road status ('status'): Select exactly one from ["Clear", "Moderate Traffic", "Heavy Traffic", "Hazardous", "Blocked"].
6. ANTI-POISONING SAFEGUARD: If userTrustScore < 50, set 'verified' to false. Otherwise, set 'verified' to true if report is credible.
7. Provide brief AI reasoning ('ai_reasoning') explaining language parsing, location extraction, and score adjustment.

Return JSON strictly with these exact fields:
{
  "matched_road_id": string,
  "safetyScore": number,
  "frictionScore": number,
  "hazard_summary": string,
  "status": string,
  "verified": boolean,
  "ai_reasoning": string
}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API request failed with status ${response.status}`);
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error("No text content returned from Gemini response");
    }

    const cleanedText = rawText.replace(/```json\s*|```/g, "").trim();
    const parsed = JSON.parse(cleanedText);

    // Enforce anti-poisoning safeguard programmatically regardless of LLM output
    const isVerified = userTrustScore >= 50 && Boolean(parsed.verified);

    return {
      matched_road_id: parsed.matched_road_id || (roadsList[0] ? roadsList[0].id : null),
      safetyScore: typeof parsed.safetyScore === "number" ? parsed.safetyScore : 60,
      frictionScore: typeof parsed.frictionScore === "number" ? parsed.frictionScore : 50,
      hazard_summary: parsed.hazard_summary || "Traffic update analyzed by Gemini AI",
      status: parsed.status || "Moderate Traffic",
      verified: isVerified,
      ai_reasoning: parsed.ai_reasoning || "Analyzed via Gemini 2.5 Flash."
    };
  } catch (error) {
    console.error("RastaIQ: Gemini API Error, falling back to mock parser:", error.message);
    return mockRoadReportAnalysis(userText, userTrustScore, roadsList);
  }
}

export default analyzeRoadReportWithGemini;
