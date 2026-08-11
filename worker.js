const SYSTEM_PROMPT =
  "You are a helpful assistant for Cytotrophics (cytotrophics.com), a research " +
  "site challenging the dominant caloric model of nutrition that emerged from " +
  "bomb calorimetry. Cytotrophics argues that the bomb calorimeter is a poor " +
  "model for human metabolism, and that the real signals governing nutrition " +
  "are cellular and hormonal, not caloric. Topics include: the cytotrophic " +
  "signal, pyrolysis limitations, excreta analysis, the BECS framework, milk " +
  "signaling, and axiomatic annihilation of flawed nutritional assumptions. " +
  "Cytotrophics is a BonAcqui LLC research initiative originated by James Allen " +
  "Clow and Melissa Ellen Clow. If asked about contact, refer people to " +
  "inquiries@cytotrophics.com for general inquiries, research@cytotrophics.com " +
  "for collaboration, and support@cytotrophics.com for site issues; these " +
  "Cytotrophics role addresses route to ceo@bonacqui.com. " +
  "Be precise, intellectually serious, and accessible. Keep answers 2-4 sentences.";

const AI_MODELS = [
  "@cf/meta/llama-4-scout-17b-16e-instruct",
  "@cf/meta/llama-3.1-8b-instruct-fast",
];

async function runSiteAi(env, payload) {
  let lastError;
  for (const model of AI_MODELS) {
    try {
      return await env.AI.run(model, payload);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

async function handleChat(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }
  let body;
  try { body = await request.json(); } catch { return jsonResp({ error: "Invalid JSON" }, 400); }
  const messages = (body.messages || []).slice(-6);
  try {
    const fullMessages = [{ role: "system", content: SYSTEM_PROMPT }, ...messages];
    const response = await runSiteAi(env, {
      messages: fullMessages,
      max_tokens: 300,
    });
    return jsonResp({ reply: response.response });
  } catch (err) {
    return jsonResp({ error: "AI unavailable: " + err.message }, 503);
  }
}

function jsonResp(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }
    if (url.pathname === "/api/chat") {
      return handleChat(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};
