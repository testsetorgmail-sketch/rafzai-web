"use strict";

// ==========================================
// RAFZ AI V2 — MAIN APPLICATION
// ==========================================

const MODELS = [
{
id: "claude-fable-5.2",
name: "Claude Fable 5.2",
short: "Claude",
logo: "/logos/claude.svg",
color: "#d97858",
desc: "Anthropic-compatible"
},
{
id: "gpt-6.2-astra",
name: "GPT-6.2 Astra",
short: "GPT",
logo: "/logos/gpt.svg",
color: "#111111",
desc: "OpenAI-compatible"
},
{
id: "kimi-k3.1-pro",
name: "Kimi K3.1 Pro",
short: "Kimi",
logo: "/logos/kimi.svg",
color: "#161616",
desc: "OpenAI-compatible"
},
{
id: "glm-5.4",
name: "GLM 5.4",
short: "GLM",
logo: "/logos/glm.svg",
color: "#111111",
desc: "OpenAI-compatible"
},
{
id: "qwen4-max",
name: "Qwen4 Max",
short: "Qwen",
logo: "/logos/qwen.svg",
color: "#3155e9",
desc: "OpenAI-compatible"
},
{
id: "deepseek-v4.1-flash-1017",
name: "DeepSeek V4.1 Flash 1017",
short: "DeepSeek",
logo: "/logos/deepseek.svg",
color: "#fff",
desc: "OpenAI-compatible"
}
];

// ==========================================
// STATE
// ==========================================

let selected = MODELS[0].id;
let messages = [];
let busy = false;
let attachedFiles = [];

// ==========================================
// DOM
// ==========================================

const $ = id => document.getElementById(id);

const feed = $("chatFeed");
const welcome = $("welcome");
const input = $("promptInput");

// ==========================================
// MODEL SYSTEM
// ==========================================

function getModel(id) {
return MODELS.find(m => m.id === id) || MODELS[0];
}

function selectModel(id) {

selected = id;

const m = getModel(id);

$("activeModelName").textContent = m.name;

$("activeDot").innerHTML =
    `<img src="${m.logo}" alt="">`;

$("activeDot").style.background = "transparent";

document.querySelectorAll(".model-option").forEach(el => {

    el.classList.toggle(
        "selected",
        el.dataset.id === id
    );

});

$("modelPopover").classList.remove("open");

$("modelSelect").setAttribute(
    "aria-expanded",
    "false"
);

}

function optionHTML(m) {

return `
    <button
        class="model-option ${m.id === selected ? "selected" : ""}"
        data-id="${m.id}"
        role="option">

        <span
            class="model-logo"
            style="background:${m.color}">

            <img src="${m.logo}" alt="">

        </span>

        <span>
            <strong>${m.name}</strong>
            <small>${m.desc}</small>
        </span>

    </button>
`;

}

function renderModels() {

$("modelPopover").innerHTML =
    MODELS.map(optionHTML).join("");

$("drawerModels").innerHTML =
    MODELS.map(optionHTML).join("");

document.querySelectorAll(".model-option").forEach(el => {

    el.addEventListener("click", () => {

        selectModel(el.dataset.id);

        closeDrawer();

    });

});

selectModel(selected);

}

// ==========================================
// CHAT UI
// ==========================================

function showChat() {

welcome.classList.add("hidden");

feed.classList.add("active");

}

function addMessage(role, content) {

const message = document.createElement("article");

message.className = `message ${role}`;

const avatar = document.createElement("div");

avatar.className = "avatar";

if (role === "user") {

    avatar.textContent = "U";

} else {

    const logo = document.createElement("img");

    logo.src = getModel(selected).logo;
    logo.alt = "";

    avatar.appendChild(logo);

}

const body = document.createElement("div");

body.className = "message-body";

body.textContent = content;

message.append(avatar, body);

feed.appendChild(message);

feed.scrollTop = feed.scrollHeight;

return body;

}

// ==========================================
// NEW CHAT
// ==========================================

function newChat() {

if (busy) return;

messages = [];

attachedFiles = [];

feed.innerHTML = "";

feed.classList.remove("active");

welcome.classList.remove("hidden");

input.value = "";

$("fileInput").value = "";

input.style.height = "auto";

input.focus();

}

// ==========================================
// SEND MESSAGE
// ==========================================

async function sendMessage(text) {

if (!text.trim() || busy) return;

const clean = text.trim();

showChat();

addMessage("user", clean);

messages.push({
    role: "user",
    content: clean
});

input.value = "";

resizeInput();

busy = true;

$("sendBtn").disabled = true;

const pending = addMessage(
    "assistant",
    "Sedang berpikir..."
);

pending.classList.add("typing");

try {

    const response = await fetch("/api/chat", {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({

            model: selected,

            messages: messages

        })

    });

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.error || `HTTP ${response.status}`
        );

    }

    const reply =
        data.reply || "Model tidak mengembalikan jawaban.";

    pending.classList.remove("typing");

    pending.textContent = reply;

    messages.push({

        role: "assistant",

        content: reply

    });

} catch (error) {

    pending.classList.remove("typing");

    pending.classList.add("error");

    pending.textContent =
        "Gagal: " + error.message +
        "\nPeriksa konfigurasi API di Cloudflare.";

} finally {

    busy = false;

    $("sendBtn").disabled = false;

    feed.scrollTop = feed.scrollHeight;

    input.focus();

}

}

// ==========================================
// INPUT RESIZE
// ==========================================

function resizeInput() {

input.style.height = "auto";

input.style.height =
    Math.min(input.scrollHeight, 130) + "px";

}

// ==========================================
// DRAWER
// ==========================================

function openDrawer() {

$("drawer").classList.add("open");

$("scrim").classList.add("show");

}

function closeDrawer() {

$("drawer").classList.remove("open");

$("scrim").classList.remove("show");

}

// ==========================================
// MODEL SELECTOR
// ==========================================

$("modelSelect").addEventListener("click", () => {

const popover = $("modelPopover");

popover.classList.toggle("open");

$("modelSelect").setAttribute(
    "aria-expanded",
    popover.classList.contains("open")
);

});

// ==========================================
// CHAT FORM
// ==========================================

$("chatForm").addEventListener("submit", event => {

event.preventDefault();

sendMessage(input.value);

});

input.addEventListener("input", resizeInput);

input.addEventListener("keydown", event => {

if (
    event.key === "Enter" &&
    !event.shiftKey &&
    !event.isComposing
) {

    event.preventDefault();

    sendMessage(input.value);

}

});

// ==========================================
// NAVIGATION
// ==========================================

$("newChatBtn").addEventListener("click", newChat);

$("homeBtn").addEventListener("click", newChat);

$("menuBtn").addEventListener("click", openDrawer);

$("closeDrawer").addEventListener("click", closeDrawer);

$("scrim").addEventListener("click", closeDrawer);

// ==========================================
// HISTORY
// ==========================================

$("historyBtn").addEventListener("click", () => {

alert(
    "Riwayat chat lokal belum diaktifkan pada versi awal ini."
);

});

// ==========================================
// FILE ATTACHMENT
// ==========================================

$("attachBtn").addEventListener("click", () => {

$("fileInput").click();

});

$("fileInput").addEventListener("change", event => {

const files = Array.from(event.target.files || []);

if (!files.length) return;

files.forEach(file => {

    attachedFiles.push(file.name);

    input.value +=
        (input.value ? "\n" : "") +
        `[File dipilih: ${file.name}]`;

});

input.focus();

resizeInput();

});

// ==========================================
// VOICE INPUT
// ==========================================

$("micBtn").addEventListener("click", () => {

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (!SpeechRecognition) {

    alert(
        "Browser ini belum mendukung input suara."
    );

    return;

}

const recognition = new SpeechRecognition();

recognition.lang = "id-ID";

recognition.interimResults = false;

recognition.onresult = event => {

    const transcript =
        event.results[0][0].transcript;

    input.value +=
        (input.value ? " " : "") + transcript;

    resizeInput();

};

recognition.onerror = () => {

    alert("Input suara gagal. Silakan coba lagi.");

};

recognition.start();

});

// ==========================================
// CLOSE POPOVER
// ==========================================

document.addEventListener("click", event => {

if (
    !$("modelSelect").contains(event.target) &&
    !$("modelPopover").contains(event.target)
) {

    $("modelPopover").classList.remove("open");

    $("modelSelect").setAttribute(
        "aria-expanded",
        "false"
    );

}

});

// ==========================================
// INITIALIZATION
// ==========================================

renderModels();

console.log("RafzAi V2 berhasil dijalankan.");
console.log("Maintenance overlay: DISABLED");