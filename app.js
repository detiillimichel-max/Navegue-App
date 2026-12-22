"use strict";
const $ = (id) => document.getElementById(id);
const frame = $("frame"), homeEl = $("home"), browserEl = $("browser");
const input = $("addressInput");

const DEFAULT_SHORTCUTS = [
  { name: "Google", url: "https://www.google.com", emoji: "🔍", color: "#4285f4" },
  { name: "YouTube", url: "https://www.youtube.com", emoji: "▶️", color: "#e62117" },
  { name: "WhatsApp", url: "https://web.whatsapp.com", emoji: "💬", color: "#25d366" },
  { name: "GitHub", url: "https://github.com", emoji: "🐙", color: "#333a45" },
  { name: "Instagram", url: "https://www.instagram.com", emoji: "📷", color: "#c13584" },
  { name: "Maps", url: "https://www.google.com/maps", emoji: "🗺️", color: "#34a853" },
  { name: "ML", url: "https://www.mercadolivre.com.br", emoji: "🛒", color: "#b59b00" },
  { name: "Wiki", url: "https://pt.wikipedia.org", emoji: "📖", color: "#5a6b84" }
];
const MY_APPS = [
  { name: "OIO Fam", url: "https://oio-fam.lovable.app", emoji: "👨‍👩‍👧", color: "#7c5cff" },
  { name: "Cinema do Drive", url: "https://detiillimichel-max.github.io/Pictures-Filmes/", emoji: "🎬", color: "#c62828" },
  { name: "Jarvis", url: "https://jarvis-pwa-theta-livid.vercel.app/", emoji: "🤖", color: "#1565c0" }
];
// Sites conhecidos por bloquear abertura dentro de outro aplicativo (iframe).
const KNOWN_BLOCKED = ["facebook.com", "instagram.com", "web.whatsapp.com", "twitter.com", "x.com"];

const store = {
  get(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem("navegue:" + key)); return v ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem("navegue:" + key, JSON.stringify(value)); } catch {} }
};

let shortcuts = store.get("shortcuts", DEFAULT_SHORTCUTS);
let favorites = store.get("favorites", []);
let historyList = store.get("history", []);
let editing = false;

// Pilha própria de navegação (o histórico do iframe não é acessível entre sites).
let stack = [], stackIndex = -1, currentUrl = "";
let loadTimer = null;

function normalize(raw) {
  const text = String(raw || "").trim();
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return text;
  const looksLikeDomain = /^[^\s]+\.[a-z]{2,}([/?#].*)?$/i.test(text);
  if (looksLikeDomain) return "https://" + text;
  return "https://www.google.com/search?q=" + encodeURIComponent(text);
}
function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } }
function isKnownBlocked(url) {
  const host = hostOf(url);
  return KNOWN_BLOCKED.some((d) => host === d || host.endsWith("." + d));
}

function showNotice(message, url) {
  $("noticeText").textContent = message;
  $("noticeLink").href = url;
  $("notice").hidden = false;
}
function hideNotice() { $("notice").hidden = true; }
$("noticeClose").addEventListener("click", hideNotice);

function updateButtons() {
  $("btnBack").disabled = stackIndex <= 0;
  $("btnForward").disabled = stackIndex >= stack.length - 1;
  const hasPage = Boolean(currentUrl);
  $("btnReload").disabled = !hasPage;
  $("btnStar").disabled = !hasPage;
  $("btnExternal").disabled = !hasPage;
  $("btnStar").textContent = favorites.some((f) => f.url === currentUrl) ? "★" : "☆";
}

function openUrl(rawUrl, push = true) {
  const url = normalize(rawUrl);
  if (!url) return;
  if (push) {
    stack = stack.slice(0, stackIndex + 1);
    stack.push(url);
    stackIndex = stack.length - 1;
  }
  currentUrl = url;
  input.value = url;
  homeEl.hidden = true;
  browserEl.hidden = false;
  hideNotice();
  $("loading").hidden = false;
  frame.src = url;

  historyList = [{ url, at: Date.now() }, ...historyList.filter((h) => h.url !== url)].slice(0, 50);
  store.set("history", historyList);
  renderLists();
  updateButtons();

  clearTimeout(loadTimer);
  if (isKnownBlocked(url)) {
    loadTimer = setTimeout(() => {
      $("loading").hidden = true;
      showNotice("Este site costuma bloquear a abertura dentro de outro aplicativo. Se a tela ficar branca, abra fora:", url);
    }, 2500);
  } else {
    loadTimer = setTimeout(() => {
      $("loading").hidden = true;
      showNotice("A página demorou para carregar. Alguns sites bloqueiam a abertura dentro de outro aplicativo:", url);
    }, 9000);
  }
}

frame.addEventListener("load", () => {
  if (!currentUrl || frame.src === "about:blank") return;
  $("loading").hidden = true;
  if (!isKnownBlocked(currentUrl)) { clearTimeout(loadTimer); hideNotice(); }
});

function goHome() {
  currentUrl = "";
  input.value = "";
  browserEl.hidden = true;
  homeEl.hidden = false;
  hideNotice();
  clearTimeout(loadTimer);
  frame.src = "about:blank";
  updateButtons();
}

$("addressForm").addEventListener("submit", (e) => { e.preventDefault(); openUrl(input.value); input.blur(); });
$("btnHome").addEventListener("click", goHome);
$("btnBack").addEventListener("click", () => { if (stackIndex > 0) { stackIndex--; openUrl(stack[stackIndex], false); } });
$("btnForward").addEventListener("click", () => { if (stackIndex < stack.length - 1) { stackIndex++; openUrl(stack[stackIndex], false); } });
$("btnReload").addEventListener("click", () => { if (currentUrl) openUrl(currentUrl, false); });
$("btnExternal").addEventListener("click", () => { if (currentUrl) window.open(currentUrl, "_blank", "noopener"); });
$("btnStar").addEventListener("click", () => {
  if (!currentUrl) return;
  if (favorites.some((f) => f.url === currentUrl)) favorites = favorites.filter((f) => f.url !== currentUrl);
  else favorites = [{ url: currentUrl, name: hostOf(currentUrl) }, ...favorites].slice(0, 50);
  store.set("favorites", favorites);
  renderLists(); updateButtons();
});

// Abas de busca rápida
const SEARCHES = {
  buscar: (q) => "https://www.google.com/search?q=" + encodeURIComponent(q),
  noticias: (q) => "https://www.google.com/search?tbm=nws&q=" + encodeURIComponent(q || "notícias de hoje"),
  videos: (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q),
  clima: (q) => "https://www.google.com/search?q=" + encodeURIComponent("previsão do tempo " + (q || ""))
};
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const q = input.value.trim();
    if (q || tab.dataset.search !== "buscar") openUrl(SEARCHES[tab.dataset.search](q));
    else input.focus();
  });
});

// Voz (quando o navegador suporta)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const mic = $("btnMic");
  mic.hidden = false;
  mic.addEventListener("click", () => {
    const rec = new SpeechRecognition();
    rec.lang = "pt-BR";
    rec.interimResults = false;
    mic.textContent = "🔴";
    rec.onresult = (e) => { input.value = e.results[0][0].transcript; openUrl(input.value); };
    rec.onend = () => { mic.textContent = "🎙"; };
    rec.onerror = () => { mic.textContent = "🎙"; };
    rec.start();
  });
}

// Atalhos
function tile(item, onDelete) {
  const btn = document.createElement("button");
  btn.className = "tile";
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.style.background = item.color || "#33415e";
  badge.textContent = item.emoji || item.name.slice(0, 1).toUpperCase();
  const label = document.createElement("span");
  label.textContent = item.name;
  btn.append(badge, label);
  btn.addEventListener("click", () => { if (!editing) openUrl(item.url); });
  if (onDelete && editing) {
    const del = document.createElement("span");
    del.className = "del";
    del.textContent = "✕";
    del.addEventListener("click", (e) => { e.stopPropagation(); onDelete(); });
    btn.append(del);
  }
  return btn;
}
function renderShortcuts() {
  const box = $("shortcuts");
  box.replaceChildren(...shortcuts.map((s, i) =>
    tile(s, () => { shortcuts.splice(i, 1); store.set("shortcuts", shortcuts); renderShortcuts(); })));
  $("myApps").replaceChildren(...MY_APPS.map((a) => tile(a, null)));
}
$("btnEditShortcuts").addEventListener("click", () => {
  editing = !editing;
  $("btnEditShortcuts").textContent = editing ? "Pronto" : "Editar";
  $("shortcutForm").hidden = !editing;
  renderShortcuts();
});
$("shortcutForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("shortcutName").value.trim();
  const url = normalize($("shortcutUrl").value);
  if (!name || !url) return;
  shortcuts.push({ name, url, emoji: "🌐", color: "#33415e" });
  store.set("shortcuts", shortcuts);
  e.target.reset();
  renderShortcuts();
});
$("btnResetShortcuts").addEventListener("click", () => {
  shortcuts = [...DEFAULT_SHORTCUTS];
  store.set("shortcuts", shortcuts);
  renderShortcuts();
});

// Favoritos e histórico
function listItem(url, label, onDelete) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = url;
  a.textContent = label;
  a.addEventListener("click", (e) => { e.preventDefault(); openUrl(url); });
  const small = document.createElement("small");
  small.textContent = hostOf(url);
  const del = document.createElement("button");
  del.className = "del";
  del.textContent = "✕";
  del.setAttribute("aria-label", "Apagar item");
  del.addEventListener("click", onDelete);
  li.append(a, small, del);
  return li;
}
function renderLists() {
  $("favSection").hidden = favorites.length === 0;
  $("favorites").replaceChildren(...favorites.map((f, i) =>
    listItem(f.url, "⭐ " + (f.name || f.url), () => {
      favorites.splice(i, 1); store.set("favorites", favorites); renderLists(); updateButtons();
    })));
  $("histSection").hidden = historyList.length === 0;
  $("historyList").replaceChildren(...historyList.slice(0, 15).map((h, i) =>
    listItem(h.url, h.url, () => {
      historyList.splice(i, 1); store.set("history", historyList); renderLists();
    })));
}
$("btnClearFavs").addEventListener("click", () => { favorites = []; store.set("favorites", favorites); renderLists(); updateButtons(); });
$("btnClearHist").addEventListener("click", () => { historyList = []; store.set("history", historyList); renderLists(); });

renderShortcuts();
renderLists();
updateButtons();

// Embutido em outro app: ?url=... abre direto, ?q=... busca direto.
const params = new URLSearchParams(location.search);
if (params.get("url")) openUrl(params.get("url"));
else if (params.get("q")) openUrl(params.get("q"));

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
