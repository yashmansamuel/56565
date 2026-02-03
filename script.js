/* 🔐 API KEYS (DO NOT EXPOSE IN PRODUCTION) */
const GROQ_API_KEY = "";
const CEREBRAS_API_KEY = "";
const OPENROUTER_API_KEY = "";

const SYSTEM_PROMPT = "You are Neo, an intelligent AI assistant.";
const messages = [{ role: "system", content: SYSTEM_PROMPT }];

const chatBox = document.getElementById("chatBox");
const input = document.getElementById("userInput");
const form = document.getElementById("chatForm");

/* ---------- FAST DOM APPEND ---------- */
function addMessage(text, sender) {
  const msg = document.createElement("div");
  msg.className = `message ${sender}`;
  msg.textContent = text;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

/* ---------- FETCH WITH TIMEOUT (FASTER FAIL) ---------- */
async function fetchWithTimeout(url, options, timeout = 20000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

/* ================= AI CALLS ================= */
async function callGroq(msgs) {
  if (!GROQ_API_KEY) return "";
  const data = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: "moonshotai/kimi-k2-instruct-0905",
      messages: msgs
    })
  });
  return data.choices?.[0]?.message?.content || "";
}

async function callCerebras(msgs) {
  if (!CEREBRAS_API_KEY) return "";
  const data = await fetchWithTimeout("https://api.cerebras.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${CEREBRAS_API_KEY}`
    },
    body: JSON.stringify({
      model: "gpt-oss-120b",
      messages: msgs
    })
  });
  return data.choices?.[0]?.message?.content || "";
}

async function callOpenRouter(msgs) {
  if (!OPENROUTER_API_KEY) return "";
  const data = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": "http://localhost",
      "X-Title": "Neo Quantum"
    },
    body: JSON.stringify({
      model: "google/gemma-3-27b-it:free",
      messages: msgs
    })
  });
  return data.choices?.[0]?.message?.content || "";
}

/* ================= JUDGE ================= */
async function judgeAnswers(question, answers) {
  const judgePrompt = `You are an AI judge. Combine the best parts of the answers below into one clear, accurate, and non-repetitive response.
Question:
${question}
Answer 1:
${answers[0] || ""}
Answer 2:
${answers[1] || ""}
Answer 3:
${answers[2] || ""}`;

  return callCerebras([{ role: "user", content: judgePrompt }]);
}

/* ================= MAIN SEND FUNCTION ================= */
async function sendMessage() {
  const text = input.value.trim();
  if (!text) return;

  input.value = "";
  addMessage(text, "user");
  messages.push({ role: "user", content: text });

  const thinkingMsg = addMessage("Neo Quantum is thinking across multiple AI brains...", "bot");

  try {
    const results = await Promise.allSettled([
      callGroq(messages),
      callCerebras(messages),
      callOpenRouter(messages)
    ]);

    const answers = results.map((result) => result.status === "fulfilled" ? result.value : "");
    if (answers.every((answer) => !answer)) throw new Error("All models failed");

    const finalAnswer = await judgeAnswers(text, answers);
    thinkingMsg.textContent = finalAnswer || "No response from judge model.";
    messages.push({ role: "assistant", content: finalAnswer });
  } catch (err) {
    thinkingMsg.textContent = "AI systems failed. Check API keys or network.";
    console.error(err);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage();
});
