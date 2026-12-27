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
// Sites conhecidos por bloquear abertura dentro de outro aplicativo (iframe),
// conferidos pelos cabeçalhos X-Frame-Options / frame-ancestors em 2026-12-22:
// Google (busca e Maps), DuckDuckGo, Ecosia, Mojeek, Startpage, YouTube,
// Facebook, Instagram, WhatsApp Web e X bloqueiam. O Bing não bloqueia.
const KNOWN_BLOCKED = [
  "facebook.com", "instagram.com", "web.whatsapp.com", "twitter.com", "x.com",
  "youtube.com", "duckduckgo.com", "ecosia.org", "mojeek.com", "startpage.com",
  "search.brave.com", "accounts.google.com", "mail.google.com"
];
// google.com inteiro bloqueia (busca, Maps, etc.), em qualquer subdomínio.
function isGoogleHost(host) { return host === "google.com" || host.endsWith(".google.com") || /^google\.[a-z.]+$/.test(host); }

// Motor de busca: o padrão é o Bing porque ele abre dentro do Navegue.
// O Google bloqueia a busca dentro de outro aplicativo; quem escolher Google
// vê o aviso na hora e abre no navegador do celular.
const ENGINES = {
  bing:   { name: "Bing",   search: (q) => "https://www.bing.com/search?q=" + encodeURIComponent(q) + "&setlang=pt-BR&cc=BR&adlt=strict" },
  google: { name: "Google", search: (q) => "https://www.google.com/search?q=" + encodeURIComponent(q) + "&safe=active" }
};

// Moderação familiar local. Ela fecha o caminho fácil (busca explícita e
// domínios adultos conhecidos), sem prometer bloquear toda a internet.
const ADULT_DOMAINS = [
  "xvideos.com", "pornhub.com", "xnxx.com", "xhamster.com", "redtube.com",
  "youporn.com", "tube8.com", "spankbang.com", "eporner.com", "pornhd.com",
  "brazzers.com", "bangbros.com", "realitykings.com", "naughtyamerica.com",
  "onlyfans.com", "fansly.com", "chaturbate.com", "livejasmin.com",
  "stripchat.com", "bongacams.com", "cam4.com", "myfreecams.com",
  "adultfriendfinder.com", "fetlife.com", "sex.com", "porn.com", "xxx.com",
  "redgifs.com", "motherless.com", "thumbzilla.com", "fuq.com", "tnaflix.com",
  "drtuber.com", "hclips.com", "pornone.com", "sunporno.com", "porntrex.com",
  "beeg.com", "vporn.com", "javhd.com", "fapello.com", "erome.com",
  "imagefap.com", "literotica.com"
];
const SAFE_PHRASES = [
  "sexo do bebe", "educacao sexual", "cancer de mama", "amamentacao",
  "saude sexual", "doencas sexualmente transmissiveis", "infeccoes sexualmente transmissiveis",
  "prevencao de gravidez", "metodos contraceptivos", "exame de mama", "autoexame de mama"
];
const ADULT_WORDS = new Set([
  "porno", "pornografia", "porn", "pornography", "xxx", "xvideos", "pornhub",
  "redtube", "youporn", "xhamster", "xnxx", "onlyfans", "hentai", "milf",
  "nude", "nudes", "nua", "nuas", "pelada", "peladas", "pelado", "pelados",
  "buceta", "xereca", "xoxota", "piroca", "masturbacao", "blowjob", "handjob",
  "camgirl", "hardcore"
]);
const ADULT_PHRASES = [
  "mulheres nuas", "mulher nua", "homens nus", "homem nu", "mulheres peladas",
  "mulher pelada", "homens pelados", "homem pelado", "fotos peladas", "fotos nuas",
  "videos de sexo", "video de sexo", "filmes porno", "filme porno", "site porno",
  "sites porno", "conteudo adulto", "videos adultos", "video adulto", "sexo gratis",
  "sexo ao vivo", "sexo explicito", "sexo anal", "sexo oral", "peitos pelados",
  "naked women", "nude women", "naked girls", "nude girls", "nude pics",
  "sex videos", "adult videos", "porn videos", "anal sex", "oral sex"
];
function moderationText(raw) {
  return String(raw || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[@4]/g, "a").replace(/0/g, "o").replace(/[1!|]/g, "i")
    .replace(/3/g, "e").replace(/[5$]/g, "s").replace(/7/g, "t")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function squeezed(text) { return text.replace(/(.)\1+/g, "$1"); }
function isAdultSearch(raw) {
  let text = " " + moderationText(raw) + " ";
  for (const phrase of SAFE_PHRASES) text = text.split(" " + phrase + " ").join(" ");
  text = text.trim().replace(/\s+/g, " ");
  if (!text) return false;
  const words = text.split(" ");
  const squeezedWords = words.map(squeezed);
  if (words.some((w) => ADULT_WORDS.has(w)) || squeezedWords.some((w) => ADULT_WORDS.has(w))) return true;
  const padded = " " + text + " ";
  const squeezedPadded = " " + squeezedWords.join(" ") + " ";
  if (ADULT_PHRASES.some((p) => padded.includes(" " + p + " ") || squeezedPadded.includes(" " + p + " "))) return true;
  const compact = squeezed(text.replace(/ /g, ""));
  return ADULT_PHRASES.some((p) => compact.includes(squeezed(p.replace(/ /g, "")))) ||
    [...ADULT_WORDS].some((w) => w.length >= 4 && compact === squeezed(w));
}
function isAdultDomain(url) {
  const host = hostOf(url).toLowerCase();
  return ADULT_DOMAINS.some((d) => host === d || host.endsWith("." + d));
}
function searchQueryOf(url) {
  try {
    const u = new URL(url);
    if (!/(^|\.)bing\.com$|(^|\.)google\.[a-z.]+$|(^|\.)youtube\.com$|(^|\.)duckduckgo\.com$|(^|\.)search\.yahoo\.com$|(^|\.)search\.brave\.com$/.test(u.hostname)) return "";
    return u.searchParams.get("q") || u.searchParams.get("search_query") || u.searchParams.get("p") || "";
  } catch { return ""; }
}
function enforceSafeSearch(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (host === "bing.com" || host.endsWith(".bing.com")) u.searchParams.set("adlt", "strict");
    else if (/^(www\.)?google\.[a-z.]+$/.test(host)) u.searchParams.set("safe", "active");
    else if (host.endsWith("duckduckgo.com")) u.searchParams.set("kp", "1");
    else if (host === "search.yahoo.com") u.searchParams.set("vm", "r");
    else if (host === "search.brave.com") u.searchParams.set("safesearch", "strict");
    return u.href;
  } catch { return url; }
}

const store = {
  get(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem("navegue:" + key)); return v ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem("navegue:" + key, JSON.stringify(value)); } catch {} }
};

let shortcuts = store.get("shortcuts", DEFAULT_SHORTCUTS);
let favorites = store.get("favorites", []).filter((f) => !isAdultDomain(f.url) && !isAdultSearch(searchQueryOf(f.url)));
let historyList = store.get("history", []).filter((h) => !isAdultDomain(h.url) && !isAdultSearch(searchQueryOf(h.url)));
let editing = false;
let engine = store.get("engine", "bing");
if (!ENGINES[engine]) engine = "bing";

// Pilha própria de navegação (o histórico do iframe não é acessível entre sites).
let stack = [], stackIndex = -1, currentUrl = "";
let loadTimer = null;

function normalize(raw) {
  const text = String(raw || "").trim();
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return text;
  const looksLikeDomain = /^[^\s]+\.[a-z]{2,}([/?#].*)?$/i.test(text);
  if (looksLikeDomain) return "https://" + text;
  return ENGINES[engine].search(text);
}
function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } }
const EXECUTABLE_EXTENSIONS = new Set(["apk","aab","exe","msi","bat","cmd","scr","jar","dmg","pkg","deb","rpm","ps1","vbs","js","hta"]);
const ARCHIVE_EXTENSIONS = new Set(["zip","rar","7z"]);
function downloadKind(url) {
  try {
    let path = new URL(url).pathname;
    for (let i = 0; i < 3; i++) { const d = decodeURIComponent(path); if (d === path) break; path = d; }
    const last = path.split("/").pop().split(";")[0];
    const ext = last.includes(".") ? last.split(".").pop().toLowerCase() : "";
    if (EXECUTABLE_EXTENSIONS.has(ext)) return { kind: "executable", ext };
    if (ARCHIVE_EXTENSIONS.has(ext)) return { kind: "archive", ext };
  } catch {}
  return null;
}
function isKnownBlocked(url) {
  const host = hostOf(url);
  return isGoogleHost(host) || KNOWN_BLOCKED.some((d) => host === d || host.endsWith("." + d));
}
// Rótulo limpo para o histórico: termo buscado ou endereço curto.
function labelOf(url) {
  try {
    const u = new URL(url);
    const q = u.searchParams.get("q") || u.searchParams.get("search_query");
    if (q && /(google\.|youtube\.|bing\.com|duckduckgo\.)/.test(u.hostname)) return q;
    const path = u.pathname === "/" ? "" : u.pathname;
    return (u.hostname.replace(/^www\./, "") + path).replace(/\/$/, "");
  } catch { return url; }
}

function showBlocked(message, url, allowExternal = true) {
  $("blockedText").textContent = message;
  $("blockedLink").href = allowExternal ? url : "#";
  $("blockedLink").hidden = !allowExternal;
  $("blockedCard").hidden = false;
}
function hideBlocked() { $("blockedCard").hidden = true; }
$("blockedBack").addEventListener("click", () => {
  hideBlocked();
  if (stackIndex > 0) { stackIndex--; openUrl(stack[stackIndex], false); }
  else goHome();
});

function updateMenu() {
  $("menuForward").disabled = stackIndex >= stack.length - 1;
  const fav = favorites.some((f) => f.url === currentUrl);
  $("menuStar").textContent = fav ? "Remover dos favoritos" : "Favoritar";
}

function showModerationBlock(label) {
  homeEl.hidden = true; topbar.hidden = false; browserEl.hidden = false;
  closeSheet(); closeMenu(); clearTimeout(loadTimer);
  $("loading").hidden = true; frame.src = "about:blank";
  addressInput.value = label || "";
  showBlocked("Busca ou site bloqueado pela moderação familiar do Navegue. Toque em Voltar e tente outra pesquisa.", "#", false);
}

function openUrl(rawUrl, push = true) {
  const rawText = String(rawUrl || "").trim();
  const looksLikeAddress = /^https?:\/\//i.test(rawText) || /^[^\s]+\.[a-z]{2,}([/?#].*)?$/i.test(rawText);
  if (rawText && !looksLikeAddress && isAdultSearch(rawText)) {
    showModerationBlock(rawText);
    return;
  }
  let url = normalize(rawUrl);
  if (!url) return;
  if (isAdultDomain(url) || isAdultSearch(searchQueryOf(url))) {
    showModerationBlock(labelOf(url));
    return;
  }
  url = enforceSafeSearch(url);
  const download = downloadKind(url);
  if (download?.kind === "executable") {
    homeEl.hidden = true; topbar.hidden = false; browserEl.hidden = false;
    closeSheet(); closeMenu(); clearTimeout(loadTimer);
    $("loading").hidden = true; frame.src = "about:blank";
    addressInput.value = labelOf(url);
    showBlocked(`Download direto de arquivo .${download.ext} bloqueado por segurança. Nunca instale aplicativo vindo de link. Toque em Voltar.`, url, false);
    return;
  }
  if (download?.kind === "archive" && !window.confirm(`Atenção: este endereço baixa um arquivo compactado .${download.ext}, que pode esconder um programa perigoso.\n\n${hostOf(url)}\n${url}\n\nAbrir mesmo assim?`)) {
    return;
  }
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
  clearTimeout(loadTimer);
  if (isKnownBlocked(url)) {
    // Cartão na hora: nunca tela branca silenciosa esperando timeout.
    $("loading").hidden = true;
    frame.src = "about:blank";
    const isSearch = /google\./.test(hostOf(url)) && url.includes("/search");
    showBlocked(isSearch
      ? "O Google não deixa a busca abrir dentro de outro aplicativo. Você pode abrir no navegador do celular, ou trocar o motor para o Bing nos atalhos (⊞) e buscar aqui dentro."
      : "Este site bloqueia a abertura dentro de outro aplicativo, por segurança.", url);
  } else {
    $("loading").hidden = false;
    frame.src = url;
    loadTimer = setTimeout(() => {
      $("loading").hidden = true;
      showBlocked("A página demorou para carregar. Alguns sites bloqueiam a abertura dentro de outro aplicativo.", url);
    }, 9000);
  }

  historyList = [{ url, at: Date.now() }, ...historyList.filter((h) => h.url !== url)].slice(0, 50);
  store.set("history", historyList);
  renderHistory(); renderFavorites(); updateMenu();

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
  { icon: "⌕", label: (q) => q, url: (q) => ENGINES[engine].search(q) },
  { icon: "📰", label: (q) => q + " — notícias",
    url: (q) => engine === "google"
      ? "https://www.google.com/search?tbm=nws&safe=active&q=" + encodeURIComponent(q)
      : "https://www.bing.com/news/search?q=" + encodeURIComponent(q) + "&setlang=pt-BR&cc=BR&adlt=strict" },
  { icon: "▶", label: (q) => q + " — vídeos",
    url: (q) => engine === "google"
      ? "https://www.youtube.com/results?search_query=" + encodeURIComponent(q)
      : "https://www.bing.com/videos/search?q=" + encodeURIComponent(q) + "&setlang=pt-BR&cc=BR&adlt=strict" },
  { icon: "☀", label: (q) => "previsão do tempo " + q, url: (q) => ENGINES[engine].search("previsão do tempo " + q) }
];
function renderSuggestions(q) {
  const box = $("suggestions");
  const text = q.trim();
  box.hidden = !text;
  $("historyList").hidden = Boolean(text);
  $("btnClearHist").hidden = Boolean(text) || historyList.length === 0;
  if (!text) { box.replaceChildren(); return; }
  if (isAdultSearch(text)) {
    const btn = document.createElement("button");
    btn.textContent = "🛡 Busca bloqueada pela moderação familiar";
    btn.addEventListener("click", () => openUrl(text));
    box.replaceChildren(btn);
    return;
  }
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
  if (isAdultDomain(url) || isAdultSearch(searchQueryOf(url))) { showModerationBlock(labelOf(url)); return; }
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

function renderEngine() {
  document.querySelectorAll("#engineRow .engine-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.engine === engine);
  });
}
document.querySelectorAll("#engineRow .engine-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    engine = btn.dataset.engine;
    store.set("engine", engine);
    renderEngine();
  });
});

renderShortcuts();
renderEngine();
renderHistory();
renderFavorites();

// Embutido em outro app: ?url=... abre direto, ?q=... busca direto.
const params = new URLSearchParams(location.search);
if (params.get("url")) openUrl(params.get("url"));
else if (params.get("q")) openUrl(params.get("q"));

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js?v=7", { updateViaCache: "none" }).catch(() => {});
}

// v7: página restaurada do cache de voltar/avançar não pode manter
// busca antiga sem moderação; recarrega uma vez para revalidar.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
if ("serviceWorker" in navigator) {
  let recarregou = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (recarregou) return;
    recarregou = true;
    location.reload();
  });
}
