const API_KEY = "AIzaSyDZZyN18bc7h4g4Jb0u6ORP5OhTHNTugdU";

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
  });
}

async function analyzeDocument() {
  const fileInput = document.getElementById("fileInput");
  const file = fileInput.files[0];

  if (!file) {
    alert("Please upload a document first!");
    return;
  }

  document.getElementById("resultBox").style.display = "block";
  document.getElementById("verdictBox").innerHTML = `
    <div style="text-align:center;padding:30px;color:#a5b4fc;font-size:18px">
      ⏳ Analyzing your document... Please wait!
    </div>`;
  document.getElementById("reportContent").innerHTML = "";
  document.getElementById("analyzeBtn").disabled = true;

  try {
    const base64 = await toBase64(file);
    const mimeType = file.type || "image/jpeg";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64
                }
              },
              {
                text: `You are an expert document forgery detection system. Analyze this document image carefully.

Respond in EXACTLY this format:

VERDICT: [GENUINE or FORGED or SUSPICIOUS]

CONFIDENCE: [percentage like 87%]

REASONS:
- [specific reason 1]
- [specific reason 2]
- [specific reason 3]

SUSPICIOUS AREAS:
- [area 1]
- [area 2]

RECOMMENDATION:
[what verification officer should do]`
              }
            ]
          }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1024
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const result = data.candidates[0].content.parts[0].text;
    displayResult(result);

  } catch (error) {
    console.error("Error:", error);
    document.getElementById("verdictBox").innerHTML = `
      <div style="color:#ef4444;padding:20px;text-align:center">
        ❌ ${error.message}
      </div>`;
  }

  document.getElementById("analyzeBtn").disabled = false;
}

function displayResult(result) {
  let verdictClass = "verdict-suspicious";
  let verdictEmoji = "⚠️";
  let verdict = "SUSPICIOUS";

  if (result.includes("GENUINE")) {
    verdictClass = "verdict-genuine";
    verdictEmoji = "✅";
    verdict = "GENUINE";
  } else if (result.includes("FORGED")) {
    verdictClass = "verdict-forged";
    verdictEmoji = "❌";
    verdict = "FORGED";
  }

  document.getElementById("verdictBox").innerHTML = `
    <div class="${verdictClass}">
      <div style="font-size:48px;margin-bottom:10px">${verdictEmoji}</div>
      <div class="verdict-text">${verdict}</div>
    </div>
  `;

  const formatted = result
    .replace(/VERDICT:.*\n/, '')
    .replace(/CONFIDENCE:/g, '<strong>🎯 Confidence Level</strong>')
    .replace(/REASONS:/g, '<strong>🔎 Detection Reasons</strong>')
    .replace(/SUSPICIOUS AREAS:/g, '<strong>🚨 Suspicious Areas</strong>')
    .replace(/RECOMMENDATION:/g, '<strong>💡 Recommendation</strong>')
    .replace(/\n- /g, '<br>• ')
    .replace(/\n/g, '<br>');

  document.getElementById("reportContent").innerHTML = formatted;
}