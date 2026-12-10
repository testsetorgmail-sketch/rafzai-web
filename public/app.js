// ==========================================
// RAFZ AI V2 — MONOCHROME EDITION
// Version 12.0
// ==========================================

"use strict";

// ==========================================
// CONFIGURATION
// ==========================================

const CONFIG = {
    API_URL: "/api/chat",
    MODEL: "gpt-6.2-astra",
    MODEL_NAME: "GPT-6.2 Astra",
    STORAGE_KEY: "rafzai_v2_history",
    MAX_HISTORY: 30,
    MAX_FILE_SIZE: 10 * 1024 * 1024,
    PARTICLE_COUNT: 65,
    PARTICLE_DISTANCE: 125
};

// ==========================================
// DOM
// ==========================================

const $ = id => document.getElementById(id);

const sidebar = $("sidebar");
const menuButton = $("menuButton");
const closeSidebar = $("closeSidebar");
const mobileScrim = $("mobileScrim");

const messagesContainer = $("messages");
const chatArea = $("chatArea");
const welcomeScreen = $("welcomeScreen");

const messageInput = $("messageInput");
const sendButton = $("sendButton");

const fileInput = $("fileInput");
const attachButton = $("attachButton");
const attachmentPreview = $("attachmentPreview");

const typingIndicator = $("typingIndicator");
const historyList = $("historyList");

const toastElement = $("toast");

// ==========================================
// STATE
// ==========================================

let messages = [];
let attachments = [];
let currentChatId = null;
let chatHistory = [];
let isLoading = false;
let toastTimer = null;

// ==========================================
// TOAST
// ==========================================

function showToast(message) {

    if (!toastElement) return;

    toastElement.textContent = message;
    toastElement.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toastElement.classList.remove("show");
    }, 2800);

}

// ==========================================
// SIDEBAR
// ==========================================

function setSidebar(open) {

    sidebar.classList.toggle("open", open);
    mobileScrim.classList.toggle("active", open);

}

menuButton.addEventListener("click", () => {
    setSidebar(true);
});

closeSidebar.addEventListener("click", () => {
    setSidebar(false);
});

mobileScrim.addEventListener("click", () => {
    setSidebar(false);
});

// ==========================================
// NEW CHAT
// ==========================================

function newChat() {

    if (isLoading) return;

    messages = [];
    attachments = [];
    currentChatId = null;

    messagesContainer.innerHTML = "";

    welcomeScreen.style.display = "block";

    typingIndicator.classList.remove("active");

    renderAttachments();

    messageInput.value = "";
    messageInput.style.height = "auto";

    setSidebar(false);

    showToast("New conversation started.");

}

$("newChat").addEventListener("click", newChat);
$("newChatTop").addEventListener("click", newChat);
$("homeButton").addEventListener("click", newChat);

// ==========================================
// MODEL LOCK
// ==========================================

// Model selection is intentionally disabled.
// Only GPT-6.2 Astra is available.

console.log("Active model:", CONFIG.MODEL_NAME);

// ==========================================
// SAFE TEXT RENDERING
// ==========================================

function escapeHTML(text) {

    return String(text).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

}

// ==========================================
// MESSAGE FORMATTER
// ==========================================

function formatMessage(text) {

    let output = escapeHTML(text);

    output = output.replace(
        /```([\s\S]*?)```/g,
        (_, code) => `<pre><code>${code.trim()}</code></pre>`
    );

    output = output.replace(
        /`([^`]+)`/g,
        "<code>$1</code>"
    );

    output = output.replace(
        /\*\*(.*?)\*\*/g,
        "<strong>$1</strong>"
    );

    output = output.replace(
        /\n/g,
        "<br>"
    );

    return output;

}

// ==========================================
// ADD MESSAGE
// ==========================================

function addMessage(role, content) {

    const wrapper = document.createElement("div");

    wrapper.className = `message ${role}`;

    const avatar = document.createElement("div");

    avatar.className = role === "user"
        ? "user-avatar"
        : "assistant-avatar";

    avatar.textContent = role === "user" ? "U" : "R";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";

    const text = document.createElement("div");
    text.className = "message-text";

    text.innerHTML = formatMessage(content);

    const time = document.createElement("div");
    time.className = "message-time";

    time.textContent = new Date().toLocaleTimeString(
        "id-ID",
        {
            hour: "2-digit",
            minute: "2-digit"
        }
    );

    messageContent.appendChild(text);
    messageContent.appendChild(time);

    wrapper.appendChild(avatar);
    wrapper.appendChild(messageContent);

    messagesContainer.appendChild(wrapper);

    welcomeScreen.style.display = "none";

    scrollToBottom();

}

// ==========================================
// SCROLL
// ==========================================

function scrollToBottom() {

    requestAnimationFrame(() => {
        chatArea.scrollTo({
            top: chatArea.scrollHeight,
            behavior: "smooth"
        });
    });

}

// ==========================================
// TYPING INDICATOR
// ==========================================

function setTyping(active) {

    typingIndicator.classList.toggle("active", active);

    if (active) scrollToBottom();

}

// ==========================================
// SEND MESSAGE
// ==========================================

async function sendMessage() {

    if (isLoading) return;

    const text = messageInput.value.trim();

    if (!text && attachments.length === 0) return;

    if (!text && attachments.length > 0) {
        showToast("Tambahkan pesan untuk mengirim lampiran.");
        return;
    }

    let userContent = text;

    // Preserve the existing backend message format.
    // The existing backend receives text messages.
    // File contents are not transmitted by this interface.

    if (attachments.length > 0) {

        const fileNames = attachments
            .map(file => file.name)
            .join(", ");

        userContent += `\n\n[File dipilih: ${fileNames}]`;

    }

    messages.push({
        role: "user",
        content: userContent
    });

    addMessage("user", userContent);

    messageInput.value = "";
    messageInput.style.height = "auto";

    attachments = [];
    renderAttachments();

    isLoading = true;
    sendButton.disabled = true;

    setTyping(true);

    try {

        const response = await fetch(CONFIG.API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                model: CONFIG.MODEL,
                messages: messages

            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error ||
                data.message ||
                `HTTP ${response.status}`
            );

        }

        if (!data.reply) {
            throw new Error("Respons AI tidak ditemukan.");
        }

        const reply = String(data.reply);

        messages.push({
            role: "assistant",
            content: reply
        });

        setTyping(false);

        addMessage("assistant", reply);

        saveCurrentChat();

    } catch (error) {

        console.error("RAFZ AI ERROR:", error);

        setTyping(false);

        addMessage(
            "assistant",
            "Gagal: " + error.message
        );

        showToast("Gagal menghubungkan ke RAFZ AI.");

    } finally {

        isLoading = false;
        sendButton.disabled = false;

        messageInput.focus();

    }

}

// ==========================================
// SEND BUTTON
// ==========================================

sendButton.addEventListener("click", sendMessage);

// ==========================================
// ENTER TO SEND
// ==========================================

messageInput.addEventListener("keydown", event => {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {

        event.preventDefault();

        sendMessage();

    }

});

// ==========================================
// AUTO RESIZE INPUT
// ==========================================

messageInput.addEventListener("input", () => {

    messageInput.style.height = "auto";

    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 150) + "px";

});

// ==========================================
// SUGGESTIONS
// ==========================================

document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", () => {

        messageInput.value = button.dataset.prompt;

        messageInput.focus();

        messageInput.dispatchEvent(
            new Event("input")
        );

    });

});

// ==========================================
// FILE UPLOAD
// ==========================================

attachButton.addEventListener("click", () => {
    fileInput.click();
});

fileInput.addEventListener("change", event => {

    const selectedFiles = Array.from(event.target.files || []);

    selectedFiles.forEach(file => {

        if (file.size > CONFIG.MAX_FILE_SIZE) {

            showToast(`${file.name} terlalu besar. Maksimal 10 MB.`);

            return;

        }

        if (
            attachments.some(item =>
                item.name === file.name &&
                item.size === file.size
            )
        ) return;

        attachments.push(file);

    });

    renderAttachments();

    fileInput.value = "";

});

// ==========================================
// RENDER ATTACHMENTS
// ==========================================

function renderAttachments() {

    attachmentPreview.innerHTML = "";

    attachments.forEach((file, index) => {

        const item = document.createElement("div");

        item.className = "attachment-item";

        const name = document.createElement("span");
        name.textContent = file.name;

        const remove = document.createElement("button");

        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Remove attachment");

        remove.addEventListener("click", () => {

            attachments.splice(index, 1);

            renderAttachments();

        });

        item.appendChild(name);
        item.appendChild(remove);

        attachmentPreview.appendChild(item);

    });

}

// ==========================================
// LOCAL CHAT HISTORY
// ==========================================

function loadHistory() {

    try {

        const stored = localStorage.getItem(
            CONFIG.STORAGE_KEY
        );

        chatHistory = stored
            ? JSON.parse(stored)
            : [];

        if (!Array.isArray(chatHistory)) {
            chatHistory = [];
        }

    } catch (error) {

        chatHistory = [];

    }

    renderHistory();

}

// ==========================================
// SAVE HISTORY
// ==========================================

function saveCurrentChat() {

    if (messages.length === 0) return;

    if (!currentChatId) {

        currentChatId =
            Date.now().toString();

    }

    const firstUserMessage = messages.find(
        item => item.role === "user"
    );

    const title = firstUserMessage
        ? firstUserMessage.content.slice(0, 45)
        : "New conversation";

    const existingIndex = chatHistory.findIndex(
        item => item.id === currentChatId
    );

    const chatData = {

        id: currentChatId,
        title: title,
        messages: messages,
        updatedAt: Date.now()

    };

    if (existingIndex >= 0) {

        chatHistory[existingIndex] = chatData;

    } else {

        chatHistory.unshift(chatData);

    }

    chatHistory = chatHistory.slice(
        0,
        CONFIG.MAX_HISTORY
    );

    try {

        localStorage.setItem(
            CONFIG.STORAGE_KEY,
            JSON.stringify(chatHistory)
        );

    } catch (error) {

        showToast("Penyimpanan riwayat penuh.");

    }

    renderHistory();

}

// ==========================================
// RENDER HISTORY
// ==========================================

function renderHistory() {

    historyList.innerHTML = "";

    chatHistory.forEach(chat => {

        const button = document.createElement("button");

        button.className = "history-entry";
        button.textContent = chat.title || "Conversation";

        button.addEventListener("click", () => {

            openHistory(chat.id);

        });

        historyList.appendChild(button);

    });

}

// ==========================================
// OPEN HISTORY
// ==========================================

function openHistory(id) {

    const chat = chatHistory.find(
        item => item.id === id
    );

    if (!chat) return;

    currentChatId = chat.id;

    messages = chat.messages.map(item => ({
        role: item.role,
        content: item.content
    }));

    messagesContainer.innerHTML = "";

    welcomeScreen.style.display = "none";

    messages.forEach(item => {

        addMessage(
            item.role,
            item.content
        );

    });

    setSidebar(false);

    showToast("Conversation restored.");

}

// ==========================================
// HISTORY BUTTON
// ==========================================

function showHistory() {

    setSidebar(true);

    showToast(
        chatHistory.length
            ? `${chatHistory.length} conversations saved.`
            : "Belum ada riwayat percakapan."
    );

}

$("historyButton").addEventListener("click", showHistory);
$("historyTop").addEventListener("click", showHistory);

// ==========================================
// VOICE INPUT
// ==========================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "id-ID";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = event => {

        const transcript =
            event.results[0][0].transcript;

        messageInput.value += transcript;

        messageInput.dispatchEvent(
            new Event("input")
        );

    };

    recognition.onerror = () => {

        showToast("Voice input tidak tersedia.");

    };

}

$("voiceButton").addEventListener("click", () => {

    if (!recognition) {

        showToast("Browser tidak mendukung voice input.");

        return;

    }

    try {

        recognition.start();

        showToast("Mendengarkan suara...");

    } catch (error) {

        showToast("Voice input sedang digunakan.");

    }

});

// ==========================================
// ABSTRACT PARTICLE SYSTEM
// ==========================================

(function initParticles() {

    const canvas = $("particleCanvas");
    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;

    let particles = [];

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    function resize() {

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        createParticles();

    }

    function createParticles() {

        const count = Math.min(
            CONFIG.PARTICLE_COUNT,
            Math.max(20, Math.floor(width * height / 13000))
        );

        particles = [];

        for (let i = 0; i < count; i++) {

            particles.push({

                x: Math.random() * width,
                y: Math.random() * height,

                radius: Math.random() * 1.5 + .5,

                vx: (Math.random() - .5) * .35,
                vy: (Math.random() - .5) * .35,

                alpha: Math.random() * .45 + .2

            });

        }

    }

    function draw() {

        ctx.clearRect(0, 0, width, height);

        particles.forEach((particle, index) => {

            if (!reducedMotion) {

                particle.x += particle.vx;
                particle.y += particle.vy;

                if (particle.x < 0 || particle.x > width) {
                    particle.vx *= -1;
                }

                if (particle.y < 0 || particle.y > height) {
                    particle.vy *= -1;
                }

            }

            // PARTICLE DOT

            ctx.beginPath();

            ctx.arc(
                particle.x,
                particle.y,
                particle.radius,
                0,
                Math.PI * 2
            );

            ctx.fillStyle =
                `rgba(255,255,255,${particle.alpha})`;

            ctx.fill();

            // CONNECTION LINES

            for (let j = index + 1; j < particles.length; j++) {

                const other = particles[j];

                const dx = particle.x - other.x;
                const dy = particle.y - other.y;

                const distance = Math.sqrt(
                    dx * dx + dy * dy
                );

                if (distance < CONFIG.PARTICLE_DISTANCE) {

                    const opacity =
                        (1 - distance / CONFIG.PARTICLE_DISTANCE) * .13;

                    ctx.beginPath();

                    ctx.moveTo(
                        particle.x,
                        particle.y
                    );

                    ctx.lineTo(
                        other.x,
                        other.y
                    );

                    ctx.strokeStyle =
                        `rgba(255,255,255,${opacity})`;

                    ctx.lineWidth = .6;

                    ctx.stroke();

                }

            }

        });

        requestAnimationFrame(draw);

    }

    window.addEventListener("resize", resize);

    resize();
    draw();

})();

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    loadHistory();

    console.log(
        "%c RAFZ AI V2 ",
        "background:#fff;color:#000;padding:9px 15px;font-weight:bold;border-radius:7px;"
    );

    console.log(
        "%c MONOCHROME EDITION INITIALIZED ",
        "color:#aaa;font-size:11px;"
    );

    console.log(
        "Active model:",
        CONFIG.MODEL
    );

});