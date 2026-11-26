"use strict";
// Everything you add stays in this phone's browser storage. Nothing is sent anywhere.
const KEY = "nexushub.v1";
const THEMES = [
	["dark", "Dark", "#14110e", "#2563eb"], ["light", "Light", "#f4f1ea", "#2563eb"],
	["cyberpunk", "Cyberpunk", "#0d0221", "#fcee0a"], ["steampunk", "Steampunk", "#1f140b", "#d98c2b"],
	["matrix", "Matrix", "#000000", "#7dffa0"], ["synthwave", "Synthwave", "#1b1036", "#ff7edb"],
	["ocean", "Ocean", "#06151f", "#22c1c3"],
];
const PRESETS = [
	["ChatGPT", "https://chatgpt.com", "#0d9488"], ["Claude", "https://claude.ai", "#c2410c"],
	["Gemini", "https://gemini.google.com", "#2563eb"], ["Grok", "https://grok.com", "#475569"],
	["Copilot", "https://copilot.microsoft.com", "#7c3aed"], ["Perplexity", "https://www.perplexity.ai", "#0e7490"],
	["Meta AI", "https://www.meta.ai", "#1d4ed8"], ["Muse", "https://muse.ai", "#be185d"],
];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const newId = () => "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Only web addresses, never javascript: or file: links. */
function cleanUrl(text) {
	let value = String(text || "").trim();
	if (!value) return "";
	if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = "https://" + value;
	try {
		const url = new URL(value);
		return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
	} catch (e) { return ""; }
}

/** One profile made safe to show, or null. Used for stored data and loaded backups. */
function cleanMuse(m) {
	if (!m || typeof m !== "object") return null;
	const url = cleanUrl(m.url);
	const name = String(m.name || "").trim().slice(0, 40);
	if (!url || !name) return null;
	const picture = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(m.picture || "") ? m.picture : "";
	const color = /^#[0-9a-f]{6}$/i.test(m.color || "") ? m.color : "#2563eb";
	return { id: /^[\w-]{1,60}$/.test(m.id || "") ? m.id : newId(), name, url, color, picture };
}

function cleanState(data) {
	const seen = new Set();
	const muses = (Array.isArray(data.muses) ? data.muses : []).map(cleanMuse).filter(Boolean);
	for (const m of muses) { if (seen.has(m.id)) m.id = newId(); seen.add(m.id); }
	return { theme: THEMES.some((t) => t[0] === data.theme) ? data.theme : "dark", muses };
}

function load() {
	try {
		const saved = localStorage.getItem(KEY);
		if (saved) return cleanState(JSON.parse(saved));
	} catch (e) { console.warn("Could not read saved profiles", e); }
	const starters = ["ChatGPT", "Claude", "Gemini", "Muse"];
	return cleanState({ muses: PRESETS.filter((p) => starters.includes(p[0])).map((p) => ({ name: p[0], url: p[1], color: p[2] })) });
}

let S = load(), editing = false, editId = null, presetColor = "", picture = "";

function store() {
	try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
	catch (e) { alert("This phone would not save that. Try a smaller picture."); return false; }
}

function render() {
	document.documentElement.dataset.theme = S.theme;
	document.querySelector('meta[name="theme-color"]').content = THEMES.find((t) => t[0] === S.theme)[2];
	$("themes").innerHTML = THEMES.map((t) => '<button data-theme-id="' + t[0] + '"' + (t[0] === S.theme ? ' class="on"' : "") +
		'><i style="background:linear-gradient(135deg,' + t[2] + " 50%," + t[3] + ' 50%)"></i>' + t[1] + "</button>").join("");
	const tiles = S.muses.map((m) => {
		const face = '<div class="avatar" style="background-color:' + m.color + (m.picture ? ";background-image:url('" + m.picture + "')" : "") + '">' +
			(m.picture ? "" : esc(m.name[0])) + '</div><div class="label">' + esc(m.name) + "</div>";
		return editing
			? '<button class="who" data-edit="' + esc(m.id) + '">' + face + '<div class="badge">&#9998;</div></button>'
			: '<a class="who" href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer">' + face + "</a>";
	});
	if (editing || !S.muses.length) tiles.push('<button class="who add" data-add="1" aria-label="Add an AI"><div class="avatar">+</div></button>');
	$("grid").innerHTML = tiles.join("");
	$("editbtn").textContent = editing ? "Done" : "Edit";
	$("editbtn").className = "pill" + (editing ? " on" : "");
	$("backup").hidden = !editing;
	$("tapsub").hidden = editing;
	$("hint").textContent = editing ? "Tap a picture to change or move it." : "";
}

function openModal(id) {
	editId = id; presetColor = "";
	const m = S.muses.find((x) => x.id === id);
	picture = m ? m.picture : "";
	$("mtitle").textContent = m ? "Edit " + m.name : "Add an AI";
	$("f-name").value = m ? m.name : "";
	$("f-url").value = m ? m.url : "";
	$("presetwrap").hidden = !!m;
	$("m-del").hidden = $("moverow").hidden = !m;
	$("m-pic").textContent = picture ? "Change picture" : "Add picture";
	$("err").textContent = "";
	$("modal").hidden = false;
}
const closeModal = () => { $("modal").hidden = true; editId = null; };

function save() {
	const old = S.muses.find((x) => x.id === editId);
	const muse = cleanMuse({ id: editId, name: $("f-name").value, url: $("f-url").value,
		color: presetColor || (old && old.color), picture });
	if (!muse) { $("err").textContent = "It needs a name and a web address."; return; }
	const before = S.muses;
	S.muses = old ? before.map((m) => (m.id === editId ? muse : m)) : [...before, muse];
	if (!store()) { S.muses = before; return; }
	closeModal(); render();
}

function move(step) {
	const from = S.muses.findIndex((m) => m.id === editId);
	const to = from + step;
	if (from < 0 || to < 0 || to >= S.muses.length) return;
	[S.muses[from], S.muses[to]] = [S.muses[to], S.muses[from]];
	store(); render();
}

/** Square-crop a chosen photo and shrink it so it fits in storage. */
async function shrink(file) {
	const url = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = url;
		await img.decode();
		const side = Math.min(img.width, img.height);
		const canvas = Object.assign(document.createElement("canvas"), { width: 320, height: 320 });
		canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
		const webp = canvas.toDataURL("image/webp", 0.85);
		return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png");
	} finally { URL.revokeObjectURL(url); }
}

document.addEventListener("click", (ev) => {
	const el = (a) => ev.target.closest("[" + a + "]");
	let x;
	if (ev.target.closest("#themebtn")) { $("themes").hidden = !$("themes").hidden; return; }
	if ((x = el("data-theme-id"))) { S.theme = x.dataset.themeId; store(); render(); }
	$("themes").hidden = true;
	if ((x = el("data-edit"))) openModal(x.dataset.edit);
	else if (el("data-add")) openModal(null);
});
$("editbtn").onclick = () => { editing = !editing; render(); };
$("presets").innerHTML = PRESETS.map((p, i) => '<button class="pill" data-preset="' + i + '">' + p[0] + "</button>").join("");
$("presets").onclick = (ev) => {
	const b = ev.target.closest("[data-preset]");
	if (!b) return;
	const p = PRESETS[+b.dataset.preset];
	$("f-name").value = p[0]; $("f-url").value = p[1]; presetColor = p[2];
};
$("m-save").onclick = save;
$("m-cancel").onclick = closeModal;
$("m-left").onclick = () => move(-1);
$("m-right").onclick = () => move(1);
$("m-del").onclick = () => {
	const m = S.muses.find((x) => x.id === editId);
	if (m && confirm("Remove " + m.name + "?")) { S.muses = S.muses.filter((x) => x.id !== editId); store(); closeModal(); render(); }
};
$("m-pic").onclick = () => $("picfile").click();
$("picfile").onchange = async () => {
	const file = $("picfile").files[0];
	$("picfile").value = "";
	if (!file) return;
	try { picture = await shrink(file); $("m-pic").textContent = "Picture chosen"; $("err").textContent = ""; }
	catch (e) { $("err").textContent = "That file could not be read as a picture."; }
};
$("export").onclick = () => {
	const blob = new Blob([JSON.stringify({ app: "nexus-hub", ...S }, null, 1)], { type: "application/json" });
	const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "nexus-hub-backup.json" });
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};
$("import").onclick = () => $("backupfile").click();
$("backupfile").onchange = async () => {
	const file = $("backupfile").files[0];
	$("backupfile").value = "";
	if (!file) return;
	let next = null;
	try {
		const data = JSON.parse(await file.text());
		if (data.app === "nexus-hub") next = cleanState(data);
	} catch (e) { /* handled below */ }
	if (!next || !next.muses.length) { alert("That is not a Nexus Hub backup."); return; }
	if (!confirm("Replace what is here with " + next.muses.length + " profiles from the backup?")) return;
	const before = S;
	S = next;
	if (!store()) S = before;
	else editing = false;
	render();
};

render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch((e) => console.warn("No offline copy", e));
