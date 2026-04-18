const API_KEY = "AIzaSyDZZyN18bc7h4g4Jb0u6ORP5OhTHNTugdU";

// ============ WELCOME VOICE ============
function speakWelcome() {
  speechSynthesis.cancel();
  
  setTimeout(() => {
    const voices = speechSynthesis.getVoices();
    const femaleVoice = voices.find(v =>
      v.name === 'Google UK English Female' ||
      v.name === 'Google हिंदी hi-IN' ||
      v.name.includes('Female')
    );

    const welcome = new SpeechSynthesisUtterance(
      "Vanakkam! Welcome to PramaanAI! Your intelligent document forgery detection system. Powered by Gemini AI. Upload any document to detect forgery instantly."
    );

    if (femaleVoice) welcome.voice = femaleVoice;
    welcome.rate = 0.85;
    welcome.pitch = 1.3;
    welcome.volume = 1;
    speechSynthesis.speak(welcome);
  }, 300);
}

// Auto speak on first click anywhere
document.addEventListener('click', function() {
  if (!window.welcomed) {
    window.welcomed = true;
    speakWelcome();
  }
});

// ============ ANALYZE DOCUMENT ============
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
      <div style="width:50px;height:50px;border:4px solid rgba(99,102,241,0.3);border-top-color:#6366f1;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 15px"></div>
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
      const errorData = await response.json();
      console.error("API Error:", errorData);
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    console.log("Success:", data);
    const result = data.candidates[0].content.parts[0].text;
    displayResult(result);
    speakResult(result);

  } catch (error) {
    console.error("Error:", error);
    document.getElementById("verdictBox").innerHTML = `
      <div style="color:#ef4444;padding:20px;text-align:center;font-size:16px">
        ❌ Error: ${error.message}<br>
        <small style="color:#64748b">Please wait a moment and try again!</small>
      </div>`;
  }

  document.getElementById("analyzeBtn").disabled = false;
}

// ============ DISPLAY RESULT ============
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
  document.getElementById("resultBox").style.display = "block";

  saveToHistory(verdict, verdictEmoji);

  document.getElementById("reportContent").innerHTML += `
    <br><br>
    <button onclick="downloadReport('${verdict}', \`${result.replace(/`/g, "'")}\`)"
      style="background:linear-gradient(135deg,#10b981,#06b6d4);color:white;border:none;padding:12px 30px;border-radius:50px;cursor:pointer;font-size:15px;font-weight:600">
      📥 Download Report
    </button>
  `;
}

// ============ SPEAK RESULT ============
function speakResult(result) {
  let verdict = "suspicious";
  if (result.includes("GENUINE")) verdict = "genuine";
  if (result.includes("FORGED")) verdict = "forged";

  speechSynthesis.cancel();

  setTimeout(() => {
    const voices = speechSynthesis.getVoices();
    const femaleVoice = voices.find(v =>
      v.name === 'Google UK English Female' ||
      v.name === 'Google हिंदी hi-IN' ||
      v.name.includes('Female')
    );

    const speech = new SpeechSynthesisUtterance(
      `Analysis complete! The document appears to be ${verdict}. Please check the detailed report for more information.`
    );

    if (femaleVoice) speech.voice = femaleVoice;
    speech.rate = 0.9;
    speech.pitch = 1.2;
    speechSynthesis.speak(speech);
  }, 300);
}

// ============ DOWNLOAD REPORT ============
function downloadReport(verdict, result) {
  const report = `
PRAMAAN AI - DOCUMENT FORGERY DETECTION REPORT
================================================
Generated: ${new Date().toLocaleString()}
================================================

${result}

================================================
Report generated by PramaanAI
Powered by Gemini AI | Built for ThinkRoot x Vortex '26
Team Shadowstack
  `;

  const blob = new Blob([report], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `PramaanAI_Report_${Date.now()}.txt`;
  a.click();
}

// ============ HISTORY ============
function saveToHistory(verdict, emoji) {
  const history = JSON.parse(localStorage.getItem('pramaanHistory') || '[]');
  history.unshift({
    verdict,
    emoji,
    time: new Date().toLocaleTimeString()
  });
  if (history.length > 3) history.pop();
  localStorage.setItem('pramaanHistory', JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem('pramaanHistory') || '[]');
  const container = document.getElementById('historyBox');
  if (!container || history.length === 0) return;

  container.innerHTML = `
    <h3 style="color:#a5b4fc;margin-bottom:15px">📋 Recent Analyses</h3>
    ${history.map(h => `
      <div style="display:flex;align-items:center;gap:10px;padding:10px;background:rgba(255,255,255,0.03);border-radius:10px;margin-bottom:8px">
        <span style="font-size:24px">${h.emoji}</span>
        <span style="color:#e2e8f0;font-weight:600">${h.verdict}</span>
        <span style="color:#64748b;font-size:13px;margin-left:auto">${h.time}</span>
      </div>
    `).join('')}
  `;
}

const style = document.createElement('style');
style.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);

window.onload = function() {
  renderHistory();
  speechSynthesis.getVoices();
};