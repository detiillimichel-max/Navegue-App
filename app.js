"use strict";
const $ = (id) => document.getElementById(id);
const frame = $("frame"), homeEl = $("home"), browserEl = $("browser"), topbar = $("topbar");
const searchInput = $("searchInput"), addressInput = $("addressInput");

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
// Rótulo limpo para o histórico: termo buscado ou endereço curto.
function labelOf(url) {
  try {
    const u = new URL(url);
    const q = u.searchParams.get("q") || u.searchParams.get("search_query");
    if (q && (u.hostname.includes("google.") || u.hostname.includes("youtube."))) return q;
    const path = u.pathname === "/" ? "" : u.pathname;
    return (u.hostname.replace(/^www\./, "") + path).replace(/\/$/, "");
  } catch { return url; }
}

function showBlocked(message, url) {
  $("blockedText").textContent = message;
  $("blockedLink").href = url;
  $("blockedCard").hidden = false;
}
function hideBlocked() { $("blockedCard").hidden = true; }
$("blockedClose").addEventListener("click", hideBlocked);

function updateMenu() {
  $("menuForward").disabled = stackIndex >= stack.length - 1;
  const fav = favorites.some((f) => f.url === currentUrl);
  $("menuStar").textContent = fav ? "Remover dos favoritos" : "Favoritar";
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
  addressInput.value = labelOf(url);
  homeEl.hidden = true;
  topbar.hidden = false;
  browserEl.hidden = false;
  closeSheet(); closeMenu(); hideBlocked();
  $("loading").hidden = false;
  frame.src = url;

  historyList = [{ url, at: Date.now() }, ...historyList.filter((h) => h.url !== url)].slice(0, 50);
  store.set("history", historyList);
  renderHistory(); renderFavorites(); updateMenu();

  clearTimeout(loadTimer);
  if (isKnownBlocked(url)) {
    loadTimer = setTimeout(() => {
      $("loading").hidden = true;
      showBlocked("Este site bloqueia a abertura dentro de outro aplicativo, por segurança.", url);
    }, 2500);
  } else {
    loadTimer = setTimeout(() => {
      $("loading").hidden = true;
      showBlocked("A página demorou para carregar. Alguns sites bloqueiam a abertura dentro de outro aplicativo.", url);
    }, 9000);
  }
}

frame.addEventListener("load", () => {
  if (!currentUrl || frame.src === "about:blank") return;
  $("loading").hidden = true;
  if (!isKnownBlocked(currentUrl)) { clearTimeout(loadTimer); hideBlocked(); }
});

function goHome() {
  currentUrl = "";
  searchInput.value = "";
  renderSuggestions("");
  browserEl.hidden = true;
  topbar.hidden = true;
  homeEl.hidden = false;
  hideBlocked(); closeMenu();
  clearTimeout(loadTimer);
  frame.src = "about:blank";
  renderHistory();
}

$("searchForm").addEventListener("submit", (e) => { e.preventDefault(); openUrl(searchInput.value); searchInput.blur(); });
$("addressForm").addEventListener("submit", (e) => { e.preventDefault(); openUrl(addressInput.value); addressInput.blur(); });
addressInput.addEventListener("focus", () => { addressInput.value = currentUrl; addressInput.select(); });
addressInput.addEventListener("blur", () => { if (currentUrl) addressInput.value = labelOf(currentUrl); });

$("btnBack").addEventListener("click", () => {
  if (stackIndex > 0) { stackIndex--; openUrl(stack[stackIndex], false); }
  else goHome();
});

// Menu ⋮
function closeMenu() { $("menu").hidden = true; }
$("btnMenu").addEventListener("click", (e) => { e.stopPropagation(); updateMenu(); $("menu").hidden = !$("menu").hidden; });
document.addEventListener("click", (e) => { if (!$("menu").contains(e.target)) closeMenu(); });
$("menuForward").addEventListener("click", () => { closeMenu(); if (stackIndex < stack.length - 1) { stackIndex++; openUrl(stack[stackIndex], false); } });
$("menuReload").addEventListener("click", () => { closeMenu(); if (currentUrl) openUrl(currentUrl, false); });
$("menuHome").addEventListener("click", goHome);
$("menuExternal").addEventListener("click", () => { closeMenu(); if (currentUrl) window.open(currentUrl, "_blank", "noopener"); });
$("menuShortcuts").addEventListener("click", () => { closeMenu(); openSheet(); });
$("menuStar").addEventListener("click", () => {
  if (!currentUrl) return;
  if (favorites.some((f) => f.url === currentUrl)) favorites = favorites.filter((f) => f.url !== currentUrl);
  else favorites = [{ url: currentUrl, name: labelOf(currentUrl) }, ...favorites].slice(0, 50);
  store.set("favorites", favorites);
  renderFavorites(); updateMenu(); closeMenu();
});

// Sugestões discretas só quando há texto digitado
const SUGGESTIONS = [
  { icon: "⌕", label: (q) => q, url: (q) => "https://www.google.com/search?q=" + encodeURIComponent(q) },
  { icon: "📰", label: (q) => q + " — notícias", url: (q) => "https://www.google.com/search?tbm=nws&q=" + encodeURIComponent(q) },
  { icon: "▶", label: (q) => q + " — vídeos", url: (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q) },
  { icon: "☀", label: (q) => "previsão do tempo " + q, url: (q) => "https://www.google.com/search?q=" + encodeURIComponent("previsão do tempo " + q) }
];
function renderSuggestions(q) {
  const box = $("suggestions");
  const text = q.trim();
  box.hidden = !text;
  $("historyList").hidden = Boolean(text);
  $("btnClearHist").hidden = Boolean(text) || historyList.length === 0;
  if (!text) { box.replaceChildren(); return; }
  box.replaceChildren(...SUGGESTIONS.map((s) => {
    const btn = document.createElement("button");
    const icon = document.createElement("span");
    icon.className = "s-icon"; icon.textContent = s.icon;
    const label = document.createElement("span");
    label.textContent = s.label(text);
    btn.append(icon, label);
    btn.addEventListener("click", () => openUrl(s.url(text)));
    return btn;
  }));
}
searchInput.addEventListener("input", () => renderSuggestions(searchInput.value));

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
    rec.onresult = (e) => { searchInput.value = e.results[0][0].transcript; openUrl(searchInput.value); };
    rec.onend = () => { mic.textContent = "🎙"; };
    rec.onerror = () => { mic.textContent = "🎙"; };
    rec.start();
  });
}

// Painel de atalhos
function openSheet() { $("sheet").hidden = false; $("sheetBackdrop").hidden = false; }
function closeSheet() {
  $("sheet").hidden = true; $("sheetBackdrop").hidden = true;
  if (editing) { editing = false; $("btnEditShortcuts").textContent = "Editar"; $("shortcutForm").hidden = true; renderShortcuts(); }
}
$("btnShortcuts").addEventListener("click", openSheet);
$("btnCloseSheet").addEventListener("click", closeSheet);
$("sheetBackdrop").addEventListener("click", closeSheet);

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
  $("shortcuts").replaceChildren(...shortcuts.map((s, i) =>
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

// Histórico na inicial (lista simples) e favoritos no painel
function renderHistory() {
  $("historyList").replaceChildren(...historyList.slice(0, 15).map((h, i) => {
    const li = document.createElement("li");
    const clock = document.createElement("span");
    clock.className = "clock"; clock.textContent = "🕘";
    const a = document.createElement("a");
    a.href = h.url;
    a.textContent = labelOf(h.url);
    a.addEventListener("click", (e) => { e.preventDefault(); openUrl(h.url); });
    const del = document.createElement("button");
    del.className = "del"; del.textContent = "✕";
    del.setAttribute("aria-label", "Apagar do histórico");
    del.addEventListener("click", () => { historyList.splice(i, 1); store.set("history", historyList); renderHistory(); });
    li.append(clock, a, del);
    return li;
  }));
  $("btnClearHist").hidden = historyList.length === 0 || Boolean(searchInput.value.trim());
}
$("btnClearHist").addEventListener("click", () => { historyList = []; store.set("history", historyList); renderHistory(); });

function renderFavorites() {
  $("favBlock").hidden = favorites.length === 0;
  $("favorites").replaceChildren(...favorites.map((f, i) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = f.url;
    a.textContent = "⭐ " + (f.name || labelOf(f.url));
    a.addEventListener("click", (e) => { e.preventDefault(); openUrl(f.url); });
    const small = document.createElement("small");
    small.textContent = hostOf(f.url);
    const del = document.createElement("button");
    del.className = "del"; del.textContent = "✕";
    del.setAttribute("aria-label", "Apagar favorito");
    del.addEventListener("click", () => { favorites.splice(i, 1); store.set("favorites", favorites); renderFavorites(); updateMenu(); });
    li.append(a, small, del);
    return li;
  }));
}
$("btnClearFavs").addEventListener("click", () => { favorites = []; store.set("favorites", favorites); renderFavorites(); updateMenu(); });

renderShortcuts();
renderHistory();
renderFavorites();

// Embutido em outro app: ?url=... abre direto, ?q=... busca direto.
const params = new URLSearchParams(location.search);
if (params.get("url")) openUrl(params.get("url"));
else if (params.get("q")) openUrl(params.get("q"));

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js?v=3", { updateViaCache: "none" }).catch(() => {});
}
