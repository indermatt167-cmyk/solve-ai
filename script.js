"use strict";

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-nav");

function closeMenu() {
  if (!menuButton || !navigation) return;
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation");
  navigation.classList.remove("is-open");
}

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  navigation?.classList.toggle("is-open", !isOpen);
});

navigation?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

const guidance = [
  {
    match: /iphone|ipad|apple|ios|passcode|face id/i,
    title: "Use Apple's official iPhone recovery steps",
    copy: "Start with a force restart. If your device still won't start, Apple's recovery-mode guide explains the next steps and when a restore may erase data.",
    url: "https://support.apple.com/iphone/restore",
    link: "Open Apple recovery guide",
  },
  {
    match: /android|pixel|samsung|phone|mobile|locked|freeze|frozen|won.t turn on|won't start/i,
    title: "Start with the official Android troubleshooting guide",
    copy: "Check charging and try a restart before considering a reset. Google explains safe troubleshooting and the consequences of factory resets.",
    url: "https://support.google.com/android/answer/7663172?hl=en",
    link: "Open Android Help",
  },
  {
    match: /scam|phish|suspicious|clicked|link|fraud|hack|hacked|stolen|identity|money|payment/i,
    title: "Pause and use trusted scam-response guidance",
    copy: "Don't reply, pay, or share a verification code. If you shared account or payment details, contact the affected provider using a number from its official site.",
    url: "https://consumer.ftc.gov/scams",
    link: "Visit FTC Scam Advice",
  },
  {
    match: /password|account|sign.?in|login|security|privacy|verify|verification/i,
    title: "Secure your account through its official recovery page",
    copy: "Open the service's website or app directly, review its account recovery options, and turn on multi-factor authentication. Never share a sign-in code.",
    url: "#privacy",
    link: "See the privacy checklist",
  },
  {
    match: /internet|wifi|wi-fi|router|connection|network/i,
    title: "Try a safe connection check",
    copy: "Check whether other devices can connect, then restart your router using its normal power controls. Avoid factory-resetting network equipment unless your provider recommends it.",
    url: "#privacy",
    link: "Browse the safety checklist",
  },
  {
    match: /battery|charge|charging|power|screen/i,
    title: "Check the basics before trying a reset",
    copy: "Use a known-good cable and power adapter, check for visible damage, and let the device charge for a while. Avoid heat or forcing anything into the charging port.",
    url: "#recovery",
    link: "Browse device recovery guides",
  },
];

const form = document.querySelector("#solver-form");
const problemInput = document.querySelector("#problem-input");
const result = document.querySelector("#solver-result");
const resultTitle = document.querySelector("#result-title");
const resultCopy = document.querySelector("#result-copy");
const resultLink = document.querySelector("#result-link");

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const problem = problemInput?.value.trim();
  if (!problem) {
    problemInput?.focus();
    return;
  }

  const suggestion = guidance.find((item) => item.match.test(problem));
  const answer = suggestion ?? {
    title: "Start with the basics, then use official support",
    copy: "Write down what changed just before the problem started. Restart the device or app if it's safe to do so, then check the manufacturer's official support site for your model.",
    url: "#recovery",
    link: "Browse device recovery guides",
  };
  resultTitle.textContent = answer.title;
  resultCopy.textContent = answer.copy;
  resultLink.href = answer.url;
  if (resultLink.firstChild) resultLink.firstChild.nodeValue = `${answer.link} `;
  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!problemInput) return;
    problemInput.value = button.dataset.prompt ?? "";
    problemInput.focus();
  });
});

const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatLanguage = document.querySelector("#chat-language");
const chatMessagesElement = document.querySelector("#chat-messages");
const chatError = document.querySelector("#chat-error");
const chatSubmit = chatForm?.querySelector('button[type="submit"]');
const chatHistory = [];
const chatCopy = {
  en: {
    welcome: "Hi! Tell me what's going on with your device or online account, and we'll find a safe next step.",
    placeholder: "Describe your tech problem...",
    error: "Sorry, I couldn't get a response right now. Please try again shortly.",
  },
  hi: {
    welcome: "नमस्ते! अपने डिवाइस या ऑनलाइन खाते की समस्या बताइए। हम अगला सुरक्षित कदम ढूँढेंगे।",
    placeholder: "अपनी तकनीकी समस्या बताइए...",
    error: "अभी जवाब नहीं मिल सका। कृपया थोड़ी देर बाद फिर कोशिश करें।",
  },
  pa: {
    welcome: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਆਪਣੇ ਡਿਵਾਈਸ ਜਾਂ ਔਨਲਾਈਨ ਖਾਤੇ ਦੀ ਸਮੱਸਿਆ ਦੱਸੋ। ਅਸੀਂ ਸੁਰੱਖਿਅਤ ਅਗਲਾ ਕਦਮ ਲੱਭਾਂਗੇ।",
    placeholder: "ਆਪਣੀ ਤਕਨੀਕੀ ਸਮੱਸਿਆ ਦੱਸੋ...",
    error: "ਇਸ ਵੇਲੇ ਜਵਾਬ ਨਹੀਂ ਮਿਲ ਸਕਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਕੁਝ ਦੇਰ ਬਾਅਦ ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  },
};

function addChatMessage(role, content) {
  if (!chatMessagesElement) return;
  const message = document.createElement("p");
  message.className = `chat-message ${role === "user" ? "user-message" : "assistant-message"}`;
  message.textContent = content;
  chatMessagesElement.append(message);
  chatMessagesElement.scrollTop = chatMessagesElement.scrollHeight;
}

chatLanguage?.addEventListener("change", () => {
  const copy = chatCopy[chatLanguage.value] ?? chatCopy.en;
  if (chatInput) chatInput.placeholder = copy.placeholder;
  if (chatHistory.length === 0) {
    const welcome = chatMessagesElement?.querySelector("[data-chat-welcome]");
    if (welcome) welcome.textContent = copy.welcome;
  }
});

chatForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = chatInput?.value.trim();
  if (!message || !chatInput || !chatSubmit) return;

  chatError?.setAttribute("hidden", "");
  chatHistory.push({ role: "user", content: message });
  addChatMessage("user", message);
  chatInput.value = "";
  chatInput.disabled = true;
  chatSubmit.disabled = true;

  try {
    const response = await fetch("/.netlify/functions/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: chatLanguage?.value ?? "en",
        messages: chatHistory.slice(-8),
      }),
    });
    const data = await response.json();
    if (!response.ok || typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("The chat service returned an error.");
    }
    chatHistory.push({ role: "assistant", content: data.reply });
    addChatMessage("assistant", data.reply);
  } catch {
    if (chatError) {
      chatError.textContent = (chatCopy[chatLanguage?.value] ?? chatCopy.en).error;
      chatError.hidden = false;
    }
  } finally {
    chatInput.disabled = false;
    chatSubmit.disabled = false;
    chatInput.focus();
  }
});

const checklist = document.querySelector("#checklist");
const progressCount = document.querySelector("#progress-count");
const progressBar = document.querySelector("#progress-bar");
const progressTrack = document.querySelector(".progress-track");

checklist?.addEventListener("change", () => {
  const boxes = [...checklist.querySelectorAll('input[type="checkbox"]')];
  const completed = boxes.filter((box) => box.checked).length;
  if (progressCount) progressCount.textContent = `${completed} of ${boxes.length}`;
  if (progressBar) progressBar.style.width = `${boxes.length ? (completed / boxes.length) * 100 : 0}%`;
  progressTrack?.setAttribute("aria-valuenow", String(completed));
});

const year = document.querySelector("#current-year");
if (year) year.textContent = String(new Date().getFullYear());
