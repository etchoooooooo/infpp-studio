const $ = (id) => document.getElementById(id),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  btn = (n, t, a, c = "") =>
    '<button class="' +
    c +
    '" title="' +
    t +
    '" aria-label="' +
    t +
    '" onclick="' +
    a +
    '">' +
    icon(n) +
    "</button>";
const tabs = [
    "Accueil",
    "Explorer",
    "Talents",
    "Challenges",
    "Favoris",
    "Questions fréquentes",
  ],
  cats = [
    "Packaging",
    "Affiche",
    "Identité visuelle",
    "3D",
    "Photographie",
    "Illustration",
    "UI/UX",
    "Motion design",
    "Vidéo",
    "Prépresse",
    "Vie de la filière",
    "Autre",
  ];
const samples = ["Atlas", "Néroli", "Chrome Bloom", "Zest"].map((title, i) => ({
  title,
  id: "demo" + i,
  uid: "demo",
  author: "INFPP Studio",
  category: cats[[1, 2, 3, 0][i]],
  description: [
    "Une affiche en deux encres qui fait dialoguer les reliefs de l’Atlas et le dessin des lettres.",
    "Une identité botanique déclinée sur un flacon et son étui.",
    "Recherche de volume et de reflets sur une sculpture numérique.",
    "Une gamme de boissons aux agrumes. La typographie suit les courbes des fruits pour donner du mouvement à la canette.",
  ][i],
  cover: "assets/" + i + ".webp",
  media: [],
}));
let projects = samples,
  slide = 3,
  page = 0,
  db,
  user,
  admin = false,
  approved = false,
  stop = () => {},
  timer,
  notice,
  chosen = "",
  saved = JSON.parse(localStorage.getItem("infpp-fav") || "[]");
function toast(t) {
  clearTimeout(notice);
  $("toast").textContent = t;
  notice = setTimeout(() => ($("toast").textContent = ""), 4500);
}
function popup(html) {
  if (openId && !html.includes('id="respond"')) uncomment();
  $("modal").innerHTML =
    btn("x", "Fermer", "closePop()", "close") + html + "<output></output>";
  let first = !$("modal").open;
  $("modal").showModal();
  if (first) fromOrigin($("modal"));
  $("modal").scrollTop = 0;
  icons();
}
function closePop() {
  $("modal").close();
}
$("modal").onclose = () => {
  clearInterval(timer);
  urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  $("modal").innerHTML = "";
  if (
    location.hash &&
    !location.hash.startsWith("#u/") &&
    !location.hash.startsWith("#c/")
  )
    history.replaceState(null, "", location.pathname + location.search + (chosen ? "#u/" + chosen : active ? "#c/" + active : ""));
};
// The public badge identifies a profile. Firestore enforces all privileges.
const verifiedUID = "GF3cetIGCreSnETpYE1k6s29nCb2";
function badge(uid) {
  return uid === verifiedUID || roles[uid]?.verified
    ? '<svg class="verified" viewBox="0 0 24 24" role="img" aria-label="Compte vérifié" xmlns="http://www.w3.org/2000/svg"><title>Compte vérifié · INFPP Studio</title><path fill="#1574f6" d="M12 0 15 2.1 18.7 2.2 20 5.6 23 7.7 22.2 11.5 23.5 15 20.5 17.4 19.3 21 15.6 21.3 12 24 8.4 21.3 4.7 21 3.5 17.4 .5 15 1.8 11.5 1 7.7 4 5.6 5.3 2.2 9 2.1Z"/><path d="m7.4 12 3 3 6.4-6.4" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
    : "";
}
let featured = "";
function selectHero() {
  const index = projects.findIndex((p) => p.id === featured);
  slide = index >= 0 ? index : projects === samples ? 3 : 0;
}
async function pin(id) {
  if (!admin) return;
  try {
    await db.doc("studio/home").set({ featured: id });
    closePop();
    go(0);
    toast(id ? "Projet mis à la une" : "Sélection automatique rétablie");
  } catch (e) {
    error(e);
  }
}
const faq = [
  [
    "Que veut dire INFPP ?",
    "Infographie et prépresse. On y travaille la composition, la typographie, le traitement des images et la préparation des fichiers pour l’impression.",
  ],
  [
    "Comment rejoindre la filière ?",
    "Cherchez la formation à Béni Mellal-Khénifra sur le portail My Way de l’OFPPT et consultez les conditions de la prochaine rentrée.",
  ],
  [
    "Qui peut publier ?",
    "Créez un compte étudiant. Une fois votre accès validé par le responsable, envoyez votre projet avec sa couverture. Il apparaîtra après relecture.",
  ],
  [
    "Quels fichiers partager ?",
    "Une couverture JPEG, PNG ou WebP, puis jusqu’à six fichiers (7 Mo au total) parmi des images, animations GIF, vidéos MP4 ou WebM et documents PDF. Les fichiers publiés sont publics.",
  ],
];
function showcase() {
  let i = 0;
  const next = () => {
    let p = projects[i++ % projects.length];
    popup(
      "<h2>" +
        esc(p.title) +
        "</h2><small>" +
        esc(p.author) +
        badge(p.uid) +
        '</small><img src="' +
        esc(p.cover) +
        '" alt="">',
    );
  };
  next();
  timer = setInterval(next, 5500);
}
const types = [
  "image/png",
  "image/webp",
  "image/jpeg",
  "image/gif",
  "video/mp4",
  "video/webm",
  "application/pdf",
];
const urls = [];
async function loadMedia(b, id, i, count, k) {
  b.disabled = true;
  try {
    let files =
      count === 0
        ? []
        : await Promise.all(
            Array.from({ length: count }, (_, j) =>
              proj()
                .doc(id)
                .collection("parts")
                .doc(i + "-" + j)
                .get(),
            ),
          );
    let type = types[k],
      url = URL.createObjectURL(
        count === 0
          ? await storageMedia(id, i)
          : new Blob(
              files.map((f) => f.data().bytes.toUint8Array()),
              { type },
            ),
      );
    urls.push(url);
    let el = document.createElement(k === 6 ? "a" : k >= 4 ? "video" : "img");
    if (k === 6) {
      el.href = url;
      el.download = "document.pdf";
      el.textContent = "Télécharger le PDF";
    } else {
      el.src = url;
      el.controls = true;
    }
    b.replaceWith(el);
  } catch (e) {
    b.disabled = false;
    error(e);
  }
}
async function compress(file, max = 1440, cap = 720000) {
  let image = await createImageBitmap(file),
    canvas = document.createElement("canvas");
  let factor = Math.min(1, max / Math.max(image.width, image.height));
  canvas.width = Math.max(1, image.width * factor);
  canvas.height = Math.max(1, image.height * factor);
  let c = canvas.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (let quality of [0.84, 0.67, 0.48, 0.28, 0.15]) {
    let data = canvas.toDataURL("image/jpeg", quality);
    if (data.length < cap) return data;
  }
  throw Error("Image trop grande");
}
async function share() {
  try {
    await navigator.clipboard.writeText(location.href);
    msg("Lien copié.");
  } catch {
    msg(location.href);
  }
}
function msg(s) {
  const out = document.querySelector("dialog output");
  if (out) out.textContent = s;
  else toast(s);
}
function error(e) {
  console.error(e.code);
  let t =
    "Opération impossible. Vérifiez la connexion et vos droits. " +
    (e.code || "");
  if ($("modal").open) msg(t);
  else toast(t);
}
async function requestAccess(u) {
  let ref = db.collection("members").doc(u.uid);
  return db.runTransaction(async (tx) => {
    if (!(await tx.get(ref)).exists)
      tx.set(ref, {
        name: u.displayName || "Étudiant",
        email: u.email,
        approved: false,
      });
  });
}

let ar = localStorage.lang === "ar",
  roles = {},
  profiles = {},
  settings = {},
  contests = [],
  stars = [],
  likes = [],
  views = [],
  following = [],
  activities = [],
  cloud = false,
  sort = 0,
  cap = 12,
  active = "",
  staff = false,
  jury = false,
  stops = [],
  privateStops = [],
  eventPrompt;
const T = (fr, arab) => (ar ? arab : fr),
  proj = () => db.collection("projects"),
  col = (n) => db.collection(n),
  doc = (n, id) => col(n).doc(id),
  now = () => firebase.firestore.FieldValue.serverTimestamp(),
  data = (r) => r.docs.map((d) => ({ ...d.data(), id: d.id })),
  byId = (id) => projects.find((p) => p.id === id),
  safe = (x) => (/^[a-zA-Z0-9_-]{1,128}$/.test(x) ? x : ""),
  num = (n) => String(n).padStart(2, "0"),
  label = (fr, a) => esc(T(fr, a)),
  b = (txt, action, c = "soft") =>
    `<button type="button" class="${c}" onclick="${action}">${txt}</button>`,
  title = (x) => `<h2>${x}</h2>`,
  empty = (x) => `<p class="empty">${x}</p>`,
  heart =
    '<svg viewBox="0 0 24 24"><path d="M20.8 4.8a5.6 5.6 0 0 0-8 .1l-.8.9-.9-.9a5.6 5.6 0 0 0-8 8L12 21l8.8-8.1a5.7 5.7 0 0 0 0-8.1z"/></svg>',
  paths = {
    moon: "M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
    award: "M18 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M8 13l-2 9 6-3 6 3-2-9",
    arrow: "M5 19 19 5M6 5h13v13",
    bell: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 21h4",
    eye: "M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  };
const svg = (k) => `<svg viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`,
  count = (a, id) => a.filter((x) => x.project === id).length,
  mineLike = (id) => likes.some((x) => x.project === id && x.uid === user?.uid),
  photo = (src, alt = "", cl = "") =>
    `<img class="${cl}" alt="${esc(alt)}" src="${esc(src)}" loading="lazy">`;
const arabCats = [
    "التغليف",
    "ملصقات",
    "الهوية البصرية",
    "ثلاثي الأبعاد",
    "التصوير",
    "الرسم",
    "تصميم الواجهات",
    "موشن ديزاين",
    "الفيديو",
    "ما قبل الطباعة",
    "حياة الشعبة",
    "أخرى",
  ],
  cat = (x) => esc(ar ? arabCats[cats.indexOf(x)] || x : x);
tabs.push("Hall of Fame", "Découvrir INFPP");
const tr = (i) =>
  ar
    ? [
        "الرئيسية",
        "استكشف",
        "المواهب",
        "التحديات",
        "المفضلة",
        "الأسئلة الشائعة",
        "لوحة الشرف",
        "اكتشف الشعبة",
      ][i]
    : tabs[i];
const navIcons = ["house", "search", "users", "trophy", "bookmark", "circle-help", "", "graduation-cap"];
function navItem(i, extra = "") {
  const selected = page === i && !chosen;
  return `<button class="nav-item ${extra} ${selected ? "active" : ""}" aria-current="${selected ? "page" : "false"}" title="${tr(i)}" aria-label="${tr(i)}" onclick="go(${i})">${i === 6 ? svg("award") : icon(navIcons[i])}</button>`;
}
function myProfile() {
  if (user && approved && cloud) go(2, user.uid);
  else account();
}
function toggleTheme() {
  document.documentElement.dataset.theme = localStorage.theme =
    localStorage.theme === "dark" ? "light" : "dark";
  chromeUI();
}
function toggleLanguage() {
  localStorage.lang = ar ? "fr" : "ar";
  ar = !ar;
  render();
  studioMenu();
}
function studioMenu() {
  const dark = document.documentElement.dataset.theme === "dark";
  popup(title(T("Menu", "القائمة")) +
    '<div class="studio-menu">' +
    [2, 3, 6, 4, 7, 5].map(i =>
      b((i === 6 ? svg("award") : icon(navIcons[i])) + tr(i), "go(" + i + ")", "menu-entry")
    ).join("") +
    b(icon("user-round") + T("Mon espace", "حسابي"), "account()", "menu-entry") +
    (user ? b(svg("bell") + T("Notifications", "الإشعارات"), "inbox()", "menu-entry") : "") +
    b(svg(dark ? "sun" : "moon") + T("Changer le thème", "تغيير المظهر"), "toggleTheme();studioMenu()", "menu-entry") +
    b((ar ? "FR" : "عربي") + " · " + T("Langue", "اللغة"), "toggleLanguage()", "menu-entry") +
    (eventPrompt ? b(T("Installer", "تثبيت"), "installApp()", "menu-entry") : "") +
    '</div>');
}
function chromeUI() {
  document.documentElement.lang = ar ? "ar" : "fr";
  document.documentElement.dir = ar ? "rtl" : "ltr";
  const dark = document.documentElement.dataset.theme === "dark";
  const profileImg = profiles[user?.uid]?.portrait ? photo(profiles[user.uid].portrait) : icon("user-round");
  const profileSelected = !!(user && chosen === user.uid);
  $("rail").innerHTML =
    `<button class="logo" onclick="go(0)" aria-label="INFPP Studio">${photo(settings.logo || "assets/mark.svg")}</button>` +
    navItem(0) + navItem(1) +
    `<button class="nav-item mobile-only nav-publish" onclick="publish()" aria-label="${T("Publier", "نشر")}">${icon("plus")}</button>` +
    navItem(2, "desktop-only") + navItem(3, "desktop-only") + navItem(6, "desktop-only") + navItem(4) + navItem(7, "desktop-only") + navItem(5, "desktop-only") +
    `<button class="nav-item nav-profile ${profileSelected ? "active" : ""}" title="${T("Mon profil", "ملفي الشخصي")}" aria-label="${T("Mon profil", "ملفي الشخصي")}" aria-current="${profileSelected ? "page" : "false"}" onclick="myProfile()">${profileImg}</button>` +
    btn("menu", T("Menu", "القائمة"), "studioMenu()", "desktop-only nav-menu");
  $("bar").innerHTML =
    `<button class="brand" dir="ltr" onclick="go(0)">${photo(settings.logo || "assets/mark.svg")}<strong>INFPP <em>Studio</em></strong></button><small class="region">${T("Béni Mellal-Khénifra", "بني ملال خنيفرة")}</small><div class="space"></div>` +
    btn("search", T("Rechercher", "بحث"), "go(1);$('q').focus()", "search top-desktop") +
    b(ar ? "FR" : "عربي", "localStorage.lang=ar?'fr':'ar';ar=!ar;render()", "lang top-desktop") +
    b(svg(dark ? "sun" : "moon"), "toggleTheme()", "theme top-desktop") +
    (user ? b(svg("bell") + (unread() ? "<i></i>" : ""), "inbox()", "bell") : "") +
    `<button class="blue top-desktop" onclick="publish()" aria-label="${T("Publier", "نشر")}">${icon("plus")}<span>${T("Publier", "نشر")}</span></button><button class="avatar top-desktop" onclick="account()" aria-label="${T("Mon compte", "حسابي")}">${profileImg}${badge(user?.uid)}</button>` +
    btn("menu", T("Menu", "القائمة"), "studioMenu()", "header-menu");
  $("news").textContent =
    (ar ? settings.announcementAr : settings.announcement) || settings.announcement || "";
  $("foot").innerHTML =
    'INFPP Studio · Béni Mellal-Khénifra<div class="space"></div>' +
    b(tr(7), "go(7)", "") + b(tr(5), "go(5)", "") +
    (eventPrompt ? b(T("Installer", "تثبيت"), "installApp()", "blue") : "");
  icons();
}
function go(i, uid = "", id = "") {
  if (uid && cloud)
    loadViews().then(() => {
      if (chosen === uid) { $("intro").innerHTML = portfolio(uid); icons(); }
    });
  page = i;
  chosen = uid;
  active = id;
  cap = 12;
  sort = 0;
  closePop();
  history.replaceState(
    null,
    "",
    location.pathname +
      location.search +
      (uid ? "#u/" + uid : id ? "#c/" + id : ""),
  );
  $("q").value = "";
  $("filter").value = "";
  render();
  scrollTo(0, 0);
}
function feature(d = 0) {
  slide = (slide + d + projects.length) % projects.length;
  const p = projects[slide];
  $("hero").innerHTML =
    `<div class="weekly"><div class="weekly-content"><span class="weekly-label">${icon("star")} ${T("Projet de la semaine", "مشروع الأسبوع")}</span><h2 dir="auto">${esc(p.title)}</h2><small>${cat(p.category)} · ${esc(p.author)} ${badge(p.uid)}</small>${b(T("Découvrir", "اكتشف") + icon("chevron-right"), "detail(slide)", "weekly-link")}</div><button class="weekly-image" onclick="detail(slide)" aria-label="${esc(p.title)}">${photo(p.cover,p.title)}</button><div class="weekly-steps">${btn("chevron-left", T("Précédent", "السابق"), "feature(-1)")}${btn("chevron-right", T("Suivant", "التالي"), "feature(1)")}</div></div>`;
  icons();
}
function authorAvatar(p) {
  const r = profiles[p.uid] || {};
  return photo(r.portrait || settings.logo || "assets/mark.svg", "", "author-avatar");
}
function authorLink(p) {
  return `<button class="post-author" onclick="go(2,'${safe(p.uid)}')">${authorAvatar(p)}<span><strong dir="auto">${esc(profiles[p.uid]?.name || p.author)} ${badge(p.uid)}</strong><small>${cat(p.category)}${p.uid === "demo" ? " · " + T("Exemple", "مثال") : ""}</small></span></button>`;
}
function saveButton(p, i, cl = "") {
  const on = saved.includes(p.id);
  return `<button class="save-project ${cl} ${on ? "saved" : ""}" aria-pressed="${on}" title="${on ? T("Retirer des favoris", "إزالة من المفضلة") : T("Enregistrer", "حفظ")}" aria-label="${on ? T("Retirer des favoris", "إزالة من المفضلة") : T("Enregistrer", "حفظ")}" onclick="fav(${i})">${icon("bookmark")}</button>`;
}
function card(p, mode = "standard") {
  const i = projects.indexOf(p);
  if (mode === "feed") return `<article class="feed-post"><div class="post-head">${authorLink(p)}${btn("chevron-right", T("Ouvrir le projet", "فتح المشروع"), "detail(" + i + ")", "post-open")}</div><div class="tile post-media"><button aria-label="${esc(p.title)}" onclick="detail(${i})">${photo(p.cover, p.title)}</button></div><div class="post-body"><div class="post-toolbar">${likeButton(p)}<button class="post-comment" title="${T("Détails et commentaires", "التفاصيل والتعليقات")}" aria-label="${T("Détails et commentaires", "التفاصيل والتعليقات")}" onclick="detail(${i})"><svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.7-4A8.5 8.5 0 1 1 21 11.5Z"/></svg></button><span class="space"></span>${saveButton(p,i)}</div><button dir="auto" class="post-title" onclick="detail(${i})">${esc(p.title)}</button>${p.description ? `<p class="post-description" dir="auto">${esc(p.description)}</p>` : ""}<button class="post-more" onclick="detail(${i})">${T("Voir le projet et les étapes", "شاهد المشروع ومراحله")}</button></div></article>`;
  const tile = `<div class="tile"><button aria-label="${esc(p.title)}" onclick="detail(${i})">${photo(p.cover,p.title)}</button>${mode === "mosaic" ? `<span class="mosaic-label" aria-hidden="true">${esc(p.title)}</span>` : saveButton(p,i,"mark")}</div>`;
  if (mode === "mosaic") return `<article class="mosaic-post">${tile}<div class="mosaic-info"><button dir="auto" onclick="detail(${i})">${esc(p.title)}</button><small>${chosen ? cat(p.category) : esc(p.author)}</small></div></article>`;
  return `<article>${tile}<div class="caption"><div><button dir="auto" onclick="detail(${i})">${esc(p.title)}</button><small>${cat(p.category)}</small></div>${likeButton(p)}</div></article>`;
}
function grid() {
  let q = $("q").value.trim().toLowerCase(),
    v = $("filter").value,
    list = projects.filter((p) =>
      chosen
        ? p.uid === chosen
        : page === 4
          ? saved.includes(p.id)
          : page !== 1 ||
            ((!v || p.category === v) &&
              [p.title, p.author, p.description, p.credits, cat(p.category)]
                .join(" ")
                .toLowerCase()
                .includes(q)),
    );
  if (sort === 1)
    list.sort(
      (a, b) =>
        count(likes, b.id) +
        Number(localHearts.includes(b.id)) -
        (count(likes, a.id) + Number(localHearts.includes(a.id))),
    );
  if (sort === 2)
    list = list.filter((p) => following.some((x) => x.target === p.uid));
  const mode = page === 0 && !chosen ? "feed" : "mosaic";
  $("cards").className = mode;
  $("cards").innerHTML =
    list
      .slice(0, page ? cap : 8)
      .map(p => card(p, mode))
      .join("") ||
    empty(
      page === 4
        ? T(
            "Ajoutez un projet avec le marque-page.",
            "اضغط على رمز الحفظ لإضافة مشروع.",
          )
        : T("Aucun projet trouvé.", "لا توجد مشاريع."),
    );
  $("more").innerHTML =
    list.length > cap && page
      ? b(T("Voir plus", "المزيد"), "cap+=12;grid()")
      : "";
  icons();
}
function render() {
  if (
    typeof catalogReady !== "undefined" &&
    catalogReady &&
    (page || sort || (featured && !byId(featured)))
  )
    expandCatalog();
  chromeUI();
  document.body.dataset.page = chosen ? "profile" : String(page);
  $("hero").hidden = page !== 0;
  $("gallery").hidden = ![0, 1, 4].includes(page) && !chosen;
  $("tools").hidden = page !== 1;
  if (!page) feature();
  $("intro").innerHTML = chosen ? portfolio(chosen) : "";
  let filter = $("filter").value;
  $("filter").innerHTML =
    `<option value="">${T("Catégories", "الفئات")}</option>` +
    cats.map((c) => `<option value="${c}">${cat(c)}</option>`).join("");
  $("filter").value = filter;
  $("q").placeholder = T(
    "Rechercher…",
    "ابحث…",
  );
  $("filter").ariaLabel = T("Catégorie", "الفئة");
  $("heading").innerHTML =
    title(
      chosen
        ? '<span class="profile-grid-icon" aria-hidden="true">▦</span> ' + T("Publications", "المنشورات")
        : page
          ? tr(page)
          : T("Les projets", "المشاريع"),
    ) +
    ([0, 1].includes(page) && !chosen
      ? '<div class="sort">' +
        [
          T("Récents", "الأحدث"),
          T("Populaires", "الأكثر إعجاباً"),
          ...(user && cloud ? [T("Abonnements", "المتابَعون")] : []),
        ]
          .map((t, i) =>
            b(t, "sort=" + i + ";render()", sort === i ? "selected" : ""),
          )
          .join("") +
        "</div>"
      : "") +
    (!page
      ? b(T("Tout voir", "الكل") + icon("chevron-right"), "go(1)", "all")
      : "");
  grid();
  let out = "";
  if (!page)
    out =
      `<div class="links">${[7, 3, 6].map((i) => b(tr(i) + svg("arrow"), "go(" + i + ")", "")).join("")}</div>` +
      b(
        icon("presentation") + T("Exposition live", "عرض المشاريع"),
        "showcase()",
      );
  if (page === 2 && !chosen)
    out =
      title(tr(2)) +
      '<div class="tiles">' +
      [...new Set([...projects.map((p) => p.uid), ...Object.keys(profiles)])]
        .map((uid) => {
          let p = projects.find((p) => p.uid === uid),
            r = profiles[uid] || {};
          return b(
            photo(r.portrait || settings.logo || "assets/mark.svg", "", "talent-avatar") +
              `<span><strong>${esc(r.name || p?.author)} ${badge(uid)}</strong><small>${projects.filter(x => x.uid === uid).length} ${T("projets", "مشاريع")}</small></span>` + (r.banner ? photo(r.banner, "", "talent-banner") : ""),
            "go(2,'" + safe(uid) + "')",
            "talent",
          );
        })
        .join("") +
      "</div>";
  if (page === 3) out = challenges();
  if (page === 6) out = hall();
  if (page === 7) out = discover();
  if ([5, 7].includes(page))
    out +=
      title(tr(5)) +
      (ar
        ? [
            ["ما هي INFPP؟", "شعبة الإنفوغرافيا وما قبل الطباعة."],
            [
              "كيف أسجل؟",
              "ابحث عن التكوين بجهة بني ملال خنيفرة في بوابة My Way وراجع شروط السنة الحالية.",
            ],
            ["كيف أنشر؟", "أنشئ حساباً وانتظر الموافقة ثم أرسل عملك للمراجعة."],
            [
              "ما الملفات المقبولة؟",
              "صورة غلاف وستة مرفقات كحد أقصى، صور أو فيديو أو PDF.",
            ],
          ]
        : faq
      )
        .map(
          ([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`,
        )
        .join("");
  $("extra").innerHTML = out;
  icons();
  glide();
}
function field(key, name, value = "", type = "text", attrs = "") {
  let a = `name="${key}" ${attrs}`;
  return `<label>${name}${type === "area" ? `<textarea ${a} rows="3" dir="auto">${esc(value)}</textarea>` : `<input type="${type}" ${a} value="${esc(value)}">`}</label>`;
}
const save = () => T("Enregistrer", "حفظ"),
  actions = (s) => '<div class="actions">' + s + "</div>",
  need = () => {
    if (!user) {
      account();
      return true;
    }
    if (!cloud) {
      toast(
        T(
          "Synchronisation en attente de Firebase.",
          "المزامنة بانتظار تفعيل Firebase.",
        ),
      );
      return true;
    }
    return false;
  };
function form(name, html, fn, submit = save()) {
  popup(
    title(name) +
      `<form id="edit">${html}<button class="blue">${submit}</button></form>`,
  );
  $("edit").onsubmit = async (e) => {
    e.preventDefault();
    const button = e.submitter,
      initial = button.textContent;
    button.disabled = true;
    try {
      const f = new FormData(e.target);
      await fn(Object.fromEntries(f), f);
      if (button.isConnected) closePop();
    } catch (err) {
      if (err.message?.startsWith("!")) msg(err.message.slice(1));
      else error(err);
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = initial;
    }
  };
}
function account(register = false) {
  if (!db) return popup(title(T("Connexion au studio…", "جار الاتصال…")));
  if (user)
    return popup(
      title(T("Mon espace", "حسابي")) +
        "<h3>" +
        esc(user.displayName || user.email) +
        badge(user.uid) +
        "</h3><p>" +
        (admin
          ? T("Administration", "الإدارة")
          : staff
            ? T("Modération", "الإشراف")
            : jury
              ? T("Jury", "لجنة التحكيم")
              : approved
                ? T("Accès validé", "حساب مقبول")
                : T("Validation en attente", "في انتظار القبول")) +
        "</p>" +
        actions(
          b(T("Mes projets", "مشاريعي"), "mine()") +
            b(T("Notifications", "الإشعارات"), "inbox()") +
            (approved && cloud
              ? b(T("Modifier le profil", "تعديل الملف"), "editProfile()") +
                b("Portfolio", "go(2,user.uid)")
              : "") +
            (staff ? b(T("Modération", "المراجعة"), "review()") : "") +
            (admin
              ? b(T("Tableau de bord", "لوحة التحكم"), "dashboard()", "blue")
              : "") +
            b(T("Déconnexion", "خروج"), "firebase.auth().signOut();closePop()"),
        ),
    );
  let create = T("Créer un compte", "إنشاء حساب"),
    login = T("Connexion", "دخول");
  form(
    register ? create : login,
    (register
      ? field(
          "name",
          T("Nom public", "الاسم العام"),
          "",
          "text",
          'required maxlength="60"',
        )
      : "") +
      field("email", "E-mail", "", "email", "required") +
      field(
        "pwd",
        T("Mot de passe", "كلمة المرور"),
        "",
        "password",
        register ? 'required minlength="8"' : "required",
      ) +
      b(register ? login : create, "account(" + !register + ")"),
    async (f) => {
      let a = firebase.auth();
      if (register) {
        let r = await a.createUserWithEmailAndPassword(f.email, f.pwd);
        await r.user.updateProfile({ displayName: f.name });
        await requestAccess(r.user);
        toast(T("Compte envoyé pour validation.", "تم إرسال الطلب للمراجعة."));
      } else await a.signInWithEmailAndPassword(f.email, f.pwd);
    },
    register ? create : login,
  );
}
function portfolio(uid) {
  const r = profiles[uid] || {},
    p = projects.filter(x => x.uid === uid),
    on = following.some(x => x.target === uid),
    owner = uid === user?.uid,
    name = r.name || p[0]?.author || (owner ? user?.displayName : "") || T("Portfolio", "ملف المتدرب");
  const social = ["instagram", "behance"].map(k => r[k]
    ? `<a target="_blank" rel="noopener" href="https://www.${k}.com/${encodeURIComponent(r[k].replace(/^@/, ""))}">${k === "instagram" ? "Instagram" : "Behance"} ${svg("arrow")}</a>` : "").join("");
  const stats = [[p.length,T("Projets","مشاريع")]];
  if (cloud) stats.push(
    [p.reduce((a,x) => a + count(views,x.id),0),T("Vues","مشاهدات")],
    [p.reduce((a,x) => a + count(likes,x.id),0),T("J’aime","إعجابات")]);
  return `<section class="portfolio ig-profile"><div class="profile-top"><div class="profile-ring">${photo(r.portrait || settings.logo || "assets/mark.svg",name,"profile-photo")}</div><div class="profile-overview"><h1 dir="auto">${esc(name)} ${badge(uid)}</h1><div class="profile-stats">${stats.map(([n,t]) => `<div><strong>${n}</strong><small>${t}</small></div>`).join("")}</div></div></div><div class="profile-bio">${[r.year,r.specialty,r.tools].filter(Boolean).length ? `<p class="profile-meta" dir="auto">${[r.year,r.specialty,r.tools].filter(Boolean).map(esc).join(" · ")}</p>` : ""}${r.bio ? `<p class="bio-text" dir="auto">${esc(r.bio)}</p>` : ""}<div class="profile-social">${social}</div></div><div class="profile-actions">${uid === "demo" || !cloud ? "" : owner ? b(T("Modifier le profil","تعديل الملف"),"editProfile()","profile-action") : b(on ? T("Abonné","تمت المتابعة") : T("Suivre","متابعة"),"follow()",on ? "profile-action" : "profile-action blue")}${b(icon("link") + T("Partager","مشاركة"),"portfolioQR()","profile-action")}${b("PDF","print()","profile-action")}</div></section>`;
}
function portfolioQR() {
  let qr = qrcode(0, "M");
  qr.addData(location.href);
  qr.make();
  popup(
    title("Portfolio") +
      '<div class="qr">' +
      qr.createSvgTag(5, 20) +
      "</div>" +
      b(T("Copier le lien", "نسخ الرابط"), "share()"),
  );
}
function editProfile() {
  const r = profiles[user.uid] || {};
  form(
    "Portfolio",
    field(
      "name",
      T("Nom public", "الاسم العام"),
      r.name || user.displayName,
      "text",
      'required maxlength="60"',
    ) +
      [
        ["bio", T("Biographie", "نبذة")],
        ["year", T("Année", "السنة")],
        ["specialty", T("Spécialité", "التخصص")],
        ["tools", T("Logiciels", "البرامج")],
        ["instagram", "Instagram @"],
        ["behance", "Behance ID"],
      ]
        .map(([k, t]) => field(k, t, r[k], "text", 'maxlength="320"'))
        .join("") +
      field("portrait", T("Photo", "الصورة"), "", "file", 'accept="image/*"') +
      field("banner", T("Bannière", "الغلاف"), "", "file", 'accept="image/*"'),
    async (f) => {
      for (let k of ["portrait", "banner"])
        f[k] = f[k].size
          ? await compress(
              f[k],
              k === "portrait" ? 300 : 1200,
              k === "portrait" ? 120000 : 460000,
            )
          : r[k] || "";
      await doc("profiles", user.uid).set(f);
    },
  );
}
function sections(p) {
  return (p.process || []).length
    ? "<h3>Process</h3><ol>" +
        p.process
          .map((s, i) => `<li><strong>${esc(s)}</strong>${mediaBtn(p, i)}</li>`)
          .join("") +
        "</ol>"
    : "";
}
function mediaBtn(p, i) {
  let m = p.media?.[i],
    k = types.indexOf(m?.type);
  if (
    !m ||
    k < 0 ||
    !safe(p.id) ||
    !(m.storage || (Number.isInteger(m.parts) && m.parts > 0 && m.parts <= 10))
  )
    return "";
  return b(
    T("Afficher", "عرض") +
      " " +
      m.type.split("/")[1].toUpperCase() +
      " · " +
      (i + 1),
    `loadMedia(this,'${p.id}',${i},${m.storage ? 0 : m.parts},${k})`,
  );
}
function mediaHTML(p) {
  return (
    sections(p) +
    p.media
      .map((_, i) => (i < (p.process?.length || 0) ? "" : mediaBtn(p, i)))
      .join("")
  );
}
let openId = "",
  uncomment = () => {},
  comments = [];
function detail(i) {
  const p = projects[i];
  if (!p) return;
  openId = p.id;
  history.replaceState(null, "", "#" + p.id);
  let real = p.uid !== "demo";
  popup(
    `<div class="detail-post-head">${authorLink(p)}</div><h2 dir="auto" class="detail-title">${esc(p.title)}</h2>${photo(p.cover, p.title, "cover detail-cover")}<div class="post-toolbar detail-toolbar">${likeButton(p)}<span class="space"></span>${saveButton(p,i)}${btn("link", T("Copier le lien","نسخ الرابط"), "share()")}</div><p dir="auto">${esc(p.description)}</p>${mediaHTML(p)}<p>${esc(p.credits)}</p>` +
      actions(
        b("Portfolio", "go(2,'" + safe(p.uid) + "')") +
          (real && admin
            ? b(
                icon("star") +
                  (featured === p.id
                    ? T("Retirer", "إزالة")
                    : T("À la une", "مشروع الأسبوع")),
                featured === p.id ? "pin('')" : "pin(openId)",
              )
            : "") +
          (real && staff && cloud
            ? b(T("Modifier", "تعديل"), "editProject(openId)")
            : "") +
          (real && (admin || user?.uid === p.uid)
            ? b(T("Dépublier", "سحب المشروع"), "confirmHold(openId)")
            : ""),
      ) +
      (real && cloud
        ? "<h3>" +
          T("Commentaires", "التعليقات") +
          '</h3><div id="comments"></div><form id="respond">' +
          field(
            "message",
            T("Votre commentaire", "تعليقك"),
            "",
            "text",
            'maxlength="420" required',
          ) +
          '<button class="blue">' +
          T("Envoyer", "إرسال") +
          "</button></form>"
        : ""),
  );
  uncomment();
  if (!real || !cloud) return;
  track(p.id);
  uncomment = proj()
    .doc(p.id)
    .collection("comments")
    .orderBy("at", "desc")
    .limit(80)
    .onSnapshot((r) => {
      comments = data(r);
      if ($("comments"))
        $("comments").innerHTML = comments
          .map(
            (c, j) =>
              `<p><b>${esc(c.name)}</b> · ${esc(c.message)} ${staff || user?.uid === c.uid ? b(T("Supprimer", "حذف"), "removeComment(" + j + ")") : ""}</p>`,
          )
          .join("");
    }, error);
  $("respond").onsubmit = async (e) => {
    e.preventDefault();
    if (need()) return;
    let ref = proj().doc(p.id).collection("comments").doc(),
      batch = db.batch();
    batch.set(ref, {
      uid: user.uid,
      name: user.displayName || "Membre",
      message: e.target.message.value,
      at: now(),
    });
    notify(batch, p, "comment", ref.id);
    try {
      await batch.commit();
      e.target.reset();
    } catch (err) {
      error(err);
    }
  };
}
$("modal").addEventListener("close", () => {
  uncomment();
  openId = "";
  document.body.classList.remove("printing");
});
async function removeComment(i) {
  if (confirm(T("Supprimer ce commentaire ?", "حذف التعليق؟")))
    await proj()
      .doc(openId)
      .collection("comments")
      .doc(comments[i].id)
      .delete()
      .catch(error);
}
function notify(batch, p, kind, source) {
  if (p.uid !== user.uid)
    batch.set(doc("activity", source), {
      target: p.uid,
      uid: user.uid,
      project: p.id,
      kind,
      at: now(),
    });
}

async function likeById(id) {
  let current = byId(id);
  if (!current) return;
  if (!cloud || current.uid === "demo") {
    localHearts = localHearts.includes(id)
      ? localHearts.filter((x) => x !== id)
      : localHearts.concat(id);
    localStorage.setItem("studio-hearts", JSON.stringify(localHearts));
    pulse(id);
    grid();
    if (openId === id && $("modal").open)
      $("modal").querySelector(".react").outerHTML = likeButton(current);
    return;
  }
  if (need()) return;
  pulse(id);
  let ref = doc("likes", id + "_" + user.uid),
    batch = db.batch(),
    p = byId(id);
  if (mineLike(id)) {
    batch.delete(ref);
    if (p.uid !== user.uid) batch.delete(doc("activity", ref.id));
  } else {
    batch.set(ref, { project: id, uid: user.uid });
    notify(batch, p, "like", ref.id);
  }
  try {
    await batch.commit();
    if ($("modal").open && openId === id && $("modal").querySelector(".react"))
      $("modal").querySelector(".react").outerHTML = likeButton(p);
  } catch (e) {
    error(e);
  }
}
async function follow() {
  if (need()) return;
  let ref = doc("follows", user.uid + "_" + chosen);
  await (
    following.some((x) => x.target === chosen)
      ? ref.delete()
      : ref.set({ uid: user.uid, target: chosen })
  ).catch(error);
}
function fav(i) {
  let id = projects[i].id;
  saved = saved.includes(id) ? saved.filter((x) => x !== id) : saved.concat(id);
  if (user && cloud)
    doc("favorites", user.uid).set({ ids: saved }).catch(error);
  else localStorage.setItem("infpp-fav", JSON.stringify(saved));
  grid();
  if ($("modal").open && openId === id) {
    const current = $("modal").querySelector(".save-project");
    if (current) current.outerHTML = saveButton(projects[i],i);
    icons();
  }
}
function unread() {
  return activities.some(
    (x) => x.at?.toMillis() > +(localStorage["read" + user?.uid] || 0),
  );
}
function inbox() {
  if (!user) return account();
  localStorage["read" + user.uid] = Date.now();
  chromeUI();
  popup(
    title(T("Notifications", "الإشعارات")) +
      activities
        .slice()
        .sort((a, b) => b.at - a.at)
        .map(
          (x) =>
            "<p>" +
            {
              like: T("Nouvelle mention J’aime", "إعجاب جديد"),
              comment: T("Nouveau commentaire", "تعليق جديد"),
              published: T("Projet accepté", "تم قبول المشروع"),
              rejected: T("Projet refusé", "تم رفض المشروع"),
            }[x.kind] +
            " · " +
            esc(byId(x.project)?.title || x.title || "") +
            "</p>",
        )
        .join("") +
      b(T("Mes projets", "مشاريعي"), "mine()"),
  );
}
const storageRef = (id, i) =>
  firebase.storage().ref("projects/" + id + "/" + i);
async function storageMedia(id, i) {
  let res = await fetch(await storageRef(id, i).getDownloadURL());
  if (!res.ok) throw Error("media");
  return res.blob();
}
function projectFields(p = {}) {
  return (
    field(
      "title",
      T("Titre", "العنوان"),
      p.title,
      "text",
      'required maxlength="80"',
    ) +
    `<label>${T("Catégorie", "الفئة")}<select name="category">${cats.map((c) => `<option value="${c}" ${p.category === c ? "selected" : ""}>${cat(c)}</option>`).join("")}</select></label>` +
    field(
      "description",
      T("Description et démarche", "وصف المشروع"),
      p.description,
      "area",
      'required maxlength="4000"',
    ) +
    field(
      "credits",
      T("Équipe, encadrant, outils, année", "الفريق، المؤطر، الأدوات، السنة"),
      p.credits,
      "text",
      'maxlength="240"',
    ) +
    field(
      "process",
      T(
        "Process · une étape par ligne, dans l’ordre des fichiers (6 max.)",
        "مراحل الإنجاز · مرحلة في كل سطر حسب ترتيب الملفات (6 كحد أقصى)",
      ),
      (p.process || []).join("\n"),
      "area",
      'maxlength="1800"',
    )
  );
}
function meta(f) {
  return {
    title: f.title,
    category: f.category,
    description: f.description,
    credits: f.credits,
    process: f.process
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6),
  };
}
function publish(challenge = "") {
  if (!user || !approved) return account();
  let storage = cloud && settings.storage === true && !!firebase.storage;
  form(
    T("Nouveau projet", "مشروع جديد"),
    projectFields() +
      field(
        "cover",
        T("Couverture · 5 Mo", "الغلاف · 5 ميغا"),
        "",
        "file",
        'required accept="image/jpeg,image/png,image/webp"',
      ) +
      field(
        "media",
        T("Galerie · 6 fichiers, ", "المعرض · 6 ملفات، ") +
          (storage ? 50 : 7) +
          " MB",
        "",
        "file",
        'multiple accept="' + types.join(",") + '"',
      ) +
      "<small>" +
      T(
        "Publiez uniquement les contenus que vous êtes autorisé à partager.",
        "انشر فقط المحتوى المسموح لك بمشاركته.",
      ) +
      "</small>",
    async (f, all) => {
      let files = all.getAll("media").filter((x) => x.size),
        ref = proj().doc(),
        media = [],
        batch = db.batch(),
        uploads = [];
      if (
        files.length > 6 ||
        f.cover.size > 5242880 ||
        !types.slice(0, 3).includes(f.cover.type) ||
        files.some((x) => !types.includes(x.type))
      )
        throw Error("!" + T("Vérifiez vos fichiers.", "راجع ملفاتك."));
      progress(5);
      msg(T("Préparation…", "جار التحضير…"));
      let cover = await compress(f.cover);
      for (let [i, file] of files.entries())
        if (types.slice(0, 3).includes(file.type) && file.size > 650000) {
          let smaller = await (
            await fetch(await compress(file, 2000, 1800000))
          ).blob();
          if (smaller.size < file.size) files[i] = smaller;
        }
      if (files.reduce((a, x) => a + x.size, 0) > (storage ? 50 : 7) * 1048576)
        throw Error("!" + T("Galerie trop lourde.", "حجم المرفقات كبير."));
      try {
        for (let [i, file] of files.entries()) {
          progress(10 + Math.round((i / files.length) * 80));
          msg(T("Envoi ", "رفع ") + (i + 1) + " / " + files.length);
          if (storage) {
            let obj = storageRef(ref.id, i);
            let task = obj.put(file, {
              contentType: file.type,
              customMetadata: { owner: user.uid },
            });
            task.on("state_changed", (s) =>
              progress(
                10 +
                  Math.round(
                    ((i + s.bytesTransferred / s.totalBytes) / files.length) *
                      80,
                  ),
              ),
            );
            await task;
            uploads.push(obj);
            media.push({ storage: true, type: file.type });
            continue;
          }
          let parts = Math.ceil(file.size / 800000);
          for (let j = 0; j < parts; j++) {
            let bytes = firebase.firestore.Blob.fromUint8Array(
              new Uint8Array(
                await file.slice(j * 800000, (j + 1) * 800000).arrayBuffer(),
              ),
            );
            batch.set(ref.collection("parts").doc(i + "-" + j), { bytes });
          }
          media.push({ parts, type: file.type });
        }
        batch.set(ref, {
          uid: user.uid,
          author: profiles[user.uid]?.name || user.displayName || "Stagiaire",
          ...meta(f),
          challenge: challenge || false,
          cover,
          media,
          status: admin ? "published" : "pending",
          created: now(),
        });
        progress(94);
        await batch.commit();
        progress(100);
      } catch (err) {
        await Promise.allSettled(uploads.map((x) => x.delete()));
        throw err;
      }
      toast(
        admin
          ? T("Projet publié", "تم النشر")
          : T("Projet envoyé pour validation", "أُرسل للمراجعة"),
      );
    },
    admin ? T("Publier", "نشر") : T("Envoyer", "إرسال"),
  );
}
async function mine() {
  try {
    let list = data(await proj().where("uid", "==", user.uid).get());
    popup(
      title(T("Mes projets", "مشاريعي")) +
        (list
          .map(
            (p) =>
              `<p>${esc(p.title)} · ${{ published: T("Publié", "منشور"), pending: T("En attente", "قيد المراجعة"), rejected: T("Refusé", "مرفوض") }[p.status]} ${esc(p.reason || "")}${cloud && p.status !== "published" ? b(T("Corriger", "تعديل"), "editProject('" + safe(p.id) + "')") : ""}</p>`,
          )
          .join("") || empty(T("Aucun projet", "لا مشاريع"))),
    );
  } catch (e) {
    error(e);
  }
}
async function editProject(id) {
  try {
    let p = (await proj().doc(id).get()).data();
    form(T("Modifier le projet", "تعديل المشروع"), projectFields(p), (f) =>
      proj()
        .doc(id)
        .update({
          ...meta(f),
          ...(!staff ? { status: "pending", reason: "" } : {}),
        }),
    );
  } catch (e) {
    error(e);
  }
}
async function removeProject(id) {
  let ref = proj().doc(id),
    batch = db.batch();
  try {
    if (cloud) batch.update(ref, { status: "withdrawn" });
    else {
      byId(id).media.forEach((m, k) => {
        for (let j = 0; j < Math.min(m?.parts || 0, 10); j++)
          batch.delete(ref.collection("parts").doc(k + "-" + j));
      });
      batch.delete(ref);
    }
    await batch.commit();
    closePop();
  } catch (e) {
    error(e);
  }
}
let waiting = [],
  members = [];
async function review() {
  if (!staff) return;
  try {
    waiting = data(await proj().where("status", "==", "pending").get());
    members = admin
      ? data(await col("members").get()).filter((m) => m.id !== user.uid)
      : [];
    popup(
      title(T("Modération", "المراجعة")) +
        waiting
          .map(
            (p, i) =>
              `<hr><h3>${esc(p.title)} · ${esc(p.author)}</h3>${photo(p.cover, "", "cover")}<p>${esc(p.description)} · ${esc(p.credits)}</p>${mediaHTML(p)}${actions(b(T("Publier", "نشر"), "decide(" + i + ",true)", "blue") + b(T("Refuser", "رفض"), "decide(" + i + ",false)") + (cloud ? b(T("Modifier", "تعديل"), "editProject('" + safe(p.id) + "')") : ""))}`,
          )
          .join("") +
        (waiting.length
          ? ""
          : empty(T("Aucun projet en attente", "لا مشاريع قيد الانتظار"))) +
        (admin
          ? "<h3>" +
            T("Comptes", "الحسابات") +
            "</h3>" +
            members
              .map(
                (m, i) =>
                  `<p>${esc(m.name)} · ${esc(m.email)}${actions(b(m.approved ? T("Suspendre", "تعليق") : T("Valider", "قبول"), "approve(" + i + ")") + (cloud ? b(T("Rôle et badge", "الدور والتوثيق"), "roleForm(" + i + ")") : ""))}</p>`,
              )
              .join("")
          : ""),
    );
  } catch (e) {
    error(e);
  }
}
function approve(i) {
  let m = members[i];
  doc("members", m.id)
    .update({ approved: !m.approved })
    .then(review)
    .catch(error);
}
function roleForm(i) {
  let uid = members[i].id,
    r = roles[uid] || {};
  form(
    esc(members[i].name),
    '<select name="role">' +
      ["student", "moderator", "teacher"]
        .map(
          (k, j) =>
            `<option value="${k}" ${k === r.role ? "selected" : ""}>${[T("Stagiaire", "متدرب"), T("Modérateur", "مشرف"), T("Enseignant", "أستاذ")][j]}</option>`,
        )
        .join("") +
      "</select>" +
      field(
        "verified",
        T("Compte vérifié", "حساب موثق"),
        "yes",
        "checkbox",
        r.verified ? "checked" : "",
      ),
    (f) => doc("roles", uid).set({ role: f.role, verified: !!f.verified }),
  );
}
async function decide(i, yes) {
  let p = waiting[i],
    status = yes ? "published" : "rejected",
    reason = cloud && !yes ? prompt(T("Motif du refus", "سبب الرفض")) : "";
  if (reason === null) return;
  let batch = db.batch();
  batch.update(proj().doc(p.id), cloud ? { status, reason } : { status });
  if (cloud)
    batch.set(col("activity").doc(), {
      project: p.id,
      title: p.title,
      target: p.uid,
      uid: user.uid,
      kind: status,
      at: now(),
    });
  try {
    await batch.commit();
    await review();
  } catch (e) {
    error(e);
  }
}
async function loadViews() {
  if (!cloud) return;
  try {
    views = data(await col("views").orderBy("at", "desc").limit(2000).get());
  } catch (e) {
    error(e);
  }
}
async function dashboard() {
  await loadViews();
  if (!admin) return;
  expandCatalog();
  let online;
  try {
    online = data(await proj().where("status", "==", "published").get());
  } catch (e) {
    error(e);
    return;
  }
  popup(
    title(T("Tableau de bord", "لوحة التحكم")) +
      "<p>" +
      online.length +
      " " +
      T("projets", "مشروع") +
      (views.length === 2000
        ? T(" · 2 000 derniers événements", " · آخر 2000 حدث")
        : "") +
      " · " +
      count(views, "home") +
      " " +
      T("visites par session", "زيارة حسب الجلسات") +
      " · " +
      views.filter((v) => v.project !== "home").length +
      " " +
      T("vues des projets", "مشاهدة للمشاريع") +
      "</p>" +
      actions(
        b(T("Modération", "المراجعة"), "review()", "blue") +
          (cloud
            ? b(T("Contenu et identité", "المحتوى والهوية"), "contentForm()") +
              b(T("Nouveau challenge", "تحدٍ جديد"), "contestForm()") +
              b(tr(6), "awardForm()") +
              b(tr(3), "go(3)")
            : T(
                "Extensions en attente des règles Firebase.",
                "الإضافات بانتظار تفعيل قواعد Firebase.",
              )),
      ) +
      "<h3>" +
      T("Projet de la semaine", "مشروع الأسبوع") +
      '</h3><select id="featuredChoice"><option value="">Auto</option>' +
      online
        .map(
          (p) =>
            `<option value="${esc(p.id)}" ${featured === p.id ? "selected" : ""}>${esc(p.title)} · ${esc(p.author)}</option>`,
        )
        .join("") +
      "</select>" +
      b(save(), "pin($('featuredChoice').value)", "blue"),
  );
}
const contentKeys = [
  ["announcement", "Annonce", "إعلان"],
  ["intro", "La filière", "الشعبة"],
  ["modules", "Modules", "المواد"],
  ["jobs", "Débouchés", "المهن"],
  ["entry", "Conditions et inscription", "الشروط والتسجيل"],
  ["testimonials", "Témoignages autorisés", "شهادات بإذن أصحابها"],
];
function contentForm() {
  form(
    tr(7),
    contentKeys
      .map(
        ([k, t, a]) =>
          field(k, t, settings[k], "area", 'maxlength="2000"') +
          field(k + "Ar", a, settings[k + "Ar"], "area", 'maxlength="2000"'),
      )
      .join("") +
      field("video", "Vidéo MP4 · HTTPS", settings.video, "url") +
      field(
        "tour",
        T("Visite virtuelle · HTTPS", "جولة افتراضية · HTTPS"),
        settings.tour,
        "url",
      ) +
      field(
        "photos",
        T(
          "Photos des ateliers · une URL HTTPS par ligne",
          "صور الورشات · رابط HTTPS لكل سطر",
        ),
        settings.photos,
        "area",
      ) +
      field("logo", "Logo", "", "file", 'accept="image/*"') +
      field(
        "storage",
        T(
          "Storage · activer après configuration du bucket et de ses règles",
          "تفعيل Storage فقط بعد إعداد التخزين وقواعده",
        ),
        "on",
        "checkbox",
        settings.storage ? "checked" : "",
      ),
    async (f) => {
      f.logo = f.logo.size
        ? await compress(f.logo, 400, 160000)
        : settings.logo || "";
      f.storage = !!f.storage;
      await db.doc("studio/settings").set(f);
    },
  );
}
function discover() {
  let defaults = {
    intro: T(
      "Infographie et prépresse à Béni Mellal-Khénifra. Suivez la création d’un imprimé, du premier croquis au fichier prêt à imprimer.",
      "الإنفوغرافيا وما قبل الطباعة ببني ملال خنيفرة. اكتشف كيف يمر المطبوع من رسم أولي إلى ملف جاهز للطباعة.",
    ),
    modules: T(
      "Typographie, dessin vectoriel, retouche photo, mise en page et préparation des fichiers.",
      "الخطوط، الرسم المتجهي، معالجة الصور، الإخراج الفني وتجهيز ملفات الطباعة.",
    ),
    jobs: T(
      "Infographiste, maquettiste ou opérateur prépresse en studio ou en imprimerie.",
      "مصمم غرافيك، مصمم صفحات أو تقني ما قبل الطباعة في استوديو أو مطبعة.",
    ),
    entry: faq[1][1],
  };
  if (ar)
    defaults.entry =
      "في بوابة My Way، ابحث عن التكوين بالجهة وراجع شروط الولوج والآجال ثم اتبع خطوات الترشيح.";
  let url = (u) => (/^https:\/\//.test(u) ? esc(u) : "");
  return (
    title(tr(7)) +
    (url(settings.video)
      ? `<video controls preload="metadata" src="${url(settings.video)}"></video>`
      : "") +
    '<div class="tiles">' +
    (settings.photos || "")
      .split("\n")
      .filter(url)
      .map((u) => photo(u))
      .join("") +
    "</div>" +
    contentKeys
      .slice(1)
      .map(([k, t, a]) => {
        let x = settings[k + (ar ? "Ar" : "")] || defaults[k] || settings[k];
        return x ? `<h3>${T(t, a)}</h3><p dir="auto">${esc(x)}</p>` : "";
      })
      .join("") +
    actions(
      '<a class="blue" target="_blank" rel="noopener" href="https://www.myway.ac.ma/">My Way ↗</a>' +
        (url(settings.tour)
          ? `<a target="_blank" rel="noopener" href="${url(settings.tour)}">${T("Visite virtuelle", "جولة افتراضية")} ↗</a>`
          : ""),
    )
  );
}
let votes = [],
  scores = [];
const example = {
  id: "legacy",
  name: "Béni Mellal en deux couleurs",
  brief:
    "Créez une affiche A3 autour d’un lieu de votre région avec deux encres et une famille de caractères. Ajoutez votre croquis et votre composition finale.",
  period: "open",
};
const entries = (c) =>
  projects.filter(
    (p) => p.challenge === c.id || (c.id === "legacy" && p.challenge === true),
  );
function contestForm(id = "") {
  let c = contests.find((x) => x.id === id) || {};
  form(
    tr(3),
    field(
      "name",
      T("Titre", "العنوان"),
      c.name,
      "text",
      'required maxlength="100"',
    ) +
      field(
        "brief",
        T("Consignes", "التعليمات"),
        c.brief,
        "area",
        'required maxlength="2000"',
      ) +
      '<select name="period"><option value="week">' +
      T("Hebdomadaire", "أسبوعي") +
      '</option><option value="month" ' +
      (c.period === "month" ? "selected" : "") +
      ">" +
      T("Mensuel", "شهري") +
      "</option></select>" +
      field(
        "end",
        T(
          "Clôture locale · vide pour 7 ou 30 jours",
          "الإغلاق بالتوقيت المحلي · فارغ لمدة 7 أو 30 يوماً",
        ),
        c.end
          ? new Date(c.end.toMillis() - new Date().getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16)
          : "",
        "datetime-local",
      ),
    async (f) => {
      let end = f.end
        ? new Date(f.end)
        : new Date(Date.now() + (f.period === "week" ? 7 : 30) * 86400000);
      if (end <= new Date())
        throw Error("!" + T("Date future requise", "حدد تاريخاً مستقبلياً"));
      await (id ? doc("challenges", id) : col("challenges").doc()).set({
        ...f,
        end,
      });
    },
  );
}
const closed = (c) => c.end?.toMillis() <= Date.now();
function ranking(c) {
  const a = entries(c),
    v = votes.filter((x) => x.challenge === c.id);
  return a
    .map((p) => {
      let n = v.filter((x) => x.project === p.id).length,
        s = scores.filter((x) => x.challenge === c.id && x.project === p.id),
        avg = s.reduce((t, x) => t + x.score, 0) / (s.length || 1);
      return {
        p,
        n,
        avg,
        total: (v.length ? (n / v.length) * 50 : 0) + avg * 5,
      };
    })
    .sort((a, b) => b.total - a.total || a.p.id.localeCompare(b.p.id));
}
function clock() {
  let el = $("clock");
  if (!el) return;
  let n = Math.max(0, Math.ceil((Number(el.dataset.end) - Date.now()) / 1000));
  if (!n) {
    render();
    return;
  }
  el.textContent =
    Math.floor(n / 86400) +
    T(" j ", " يوم ") +
    [
      num(Math.floor(n / 3600) % 24),
      num(Math.floor(n / 60) % 60),
      num(n % 60),
    ].join(":");
}
setInterval(clock, 1000);
function challenges() {
  let all = [
      ...contests,
      ...(!contests.length || entries(example).length ? [example] : []),
    ],
    c =
      all.find((x) => x.id === active) || all.find((x) => !closed(x)) || all[0];
  let legacy = c.id === "legacy",
    done = closed(c),
    final = Array.isArray(c.winners),
    list = ranking(c);
  let h =
    title(tr(3)) +
    actions(
      (admin && cloud ? b("+ " + tr(3), "contestForm()", "blue") : "") +
        all
          .map((x) =>
            b(
              esc(x.name) + (closed(x) ? " · " + T("Archive", "الأرشيف") : ""),
              "go(3,'','" + safe(x.id) + "')",
              x === c ? "selected" : "soft",
            ),
          )
          .join(""),
    );
  h += `<div class="brief"><small>${legacy ? "INFPP Studio" : c.period === "week" ? T("Hebdomadaire", "أسبوعي") : T("Mensuel", "شهري")}</small><h2>${esc(c.name)}</h2><p>${esc(c.brief)}</p>${legacy || done ? "" : `<h3 id="clock" data-end="${c.end.toMillis()}" dir="ltr"></h3>`}${!done ? b(T("Participer", "شارك"), legacy ? "publish(true)" : "publish('" + safe(c.id) + "')", "white") : T("Terminé", "منتهٍ")} ${admin && !legacy && !done ? b(T("Modifier", "تعديل"), "contestForm('" + safe(c.id) + "')") : ""}</div>`;
  if (!legacy)
    h +=
      "<p>" +
      T(
        "Un vote par compte. Note sur 100 = 50 × part des voix + 5 × moyenne du jury sur 10. Égalité départagée par identifiant.",
        "صوت واحد لكل حساب. النتيجة من مئة تساوي 50 × حصة الأصوات + 5 × معدل اللجنة من عشرة. يفصل معرّف المشروع في حالة التعادل.",
      ) +
      "</p>";
  if (done && !final && admin && list.length)
    h += b(
      T("Valider le podium", "اعتماد النتائج"),
      "finalize('" + safe(c.id) + "')",
      "blue",
    );
  if (final) h += podium(c);
  h +=
    '<div class="tiles">' +
    list
      .map(({ p, n, avg }) => {
        let arg = "'" + safe(c.id) + "','" + safe(p.id) + "'";
        return (
          "<div>" +
          card(p) +
          (legacy
            ? ""
            : actions(
                b(
                  heart + n,
                  "ballot(" + arg + ")",
                  votes.some((v) => v.uid === user?.uid && v.project === p.id)
                    ? "liked"
                    : "soft",
                ) +
                  (jury && !done
                    ? b(T("Évaluer", "تقييم"), "ballot(" + arg + ",true)")
                    : "") +
                  "<small>Jury · " +
                  avg.toFixed(1) +
                  "/10</small>",
              )) +
          "</div>"
        );
      })
      .join("") +
    "</div>";
  queueMicrotask(clock);
  return h;
}
async function ballot(challenge, project, rate = false) {
  if (need()) return;
  if (closed(contests.find((c) => c.id === challenge)))
    return toast(T("Terminé", "منتهٍ"));
  let uid = user.uid;
  if (rate) {
    let s = prompt(T("Note sur 10", "نقطة من 10"));
    if (!s?.trim() || !(+s >= 0 && +s <= 10)) return;
    await doc("scores", project + "_" + uid)
      .set({ challenge, project, uid, score: +s })
      .catch(error);
  } else
    await doc("votes", challenge + "_" + uid)
      .set({ challenge, project, uid })
      .catch(error);
}
async function finalize(id) {
  let c = contests.find((x) => x.id === id);
  if (!ranking(c).some((x) => x.total > 0))
    return toast(
      T("Aucun vote ou score enregistré.", "لا توجد أصوات أو نقاط."),
    );
  if (
    !closed(c) ||
    !confirm(
      T("Confirmer les trois premiers ?", "اعتماد المراتب الثلاث الأولى؟"),
    )
  )
    return;
  await doc("challenges", id)
    .update({
      winners: ranking(c)
        .filter((x) => x.total > 0)
        .slice(0, 3)
        .map((x) => x.p.id),
    })
    .catch(error);
}
function podium(c) {
  return (
    '<div class="tiles podium">' +
    (c.winners || [])
      .map((id, i) => {
        let p = byId(id);
        return p
          ? `<div><h3>${svg("award")} ${num(i + 1)}</h3>${card(p)}${b(T("Certificat PDF", "شهادة PDF"), "certificate('" + safe(c.id) + "'," + i + ")")}</div>`
          : "";
      })
      .join("") +
    "</div>"
  );
}
function certificate(id, i) {
  let c = contests.find((x) => x.id === id),
    p = byId(c.winners[i]);
  document.body.classList.add("printing");
  popup(
    `<div class="diploma">${photo(settings.logo || "assets/mark.svg")}<h3>INFPP Studio · Béni Mellal-Khénifra</h3><h2>${T("Certificat de distinction", "شهادة تقديرية")}</h2><h1>${esc(p.author)}</h1><h3>${esc(p.title)} · ${T("Rang", "المرتبة")} ${i + 1}</h3><p>${esc(c.name)} · ${c.end.toDate().toLocaleDateString("fr")}</p></div>` +
      b("PDF", "print()", "blue"),
  );
}
function schoolYear() {
  const now = new Date(),
    year = now.getFullYear() - Number(now.getMonth() < 8);
  return year + "–" + (year + 1);
}
function awardForm() {
  form(
    tr(6),
    '<select name="project" required>' +
      projects
        .filter((p) => p.uid !== "demo")
        .map(
          (p) =>
            `<option value="${esc(p.id)}">${esc(p.title)} · ${esc(p.author)}</option>`,
        )
        .join("") +
      "</select>" +
      field(
        "year",
        T("Année scolaire", "السنة الدراسية"),
        schoolYear(),
        "text",
        'required maxlength="20"',
      ) +
      field(
        "label",
        T("Distinction", "التكريم"),
        "",
        "text",
        'required maxlength="100"',
      ),
    (f) => doc("honors", f.project).set(f),
  );
}
function hall() {
  let groups = new Map();
  for (let a of stars)
    if (byId(a.project)) groups.set(a.year, [...(groups.get(a.year) || []), a]);
  return (
    title(tr(6)) +
    (admin && cloud ? b("+ " + tr(6), "awardForm()", "blue") : "") +
    [...groups.keys()]
      .sort()
      .reverse()
      .map(
        (y) =>
          "<h3>" +
          esc(y) +
          '</h3><div class="tiles">' +
          groups
            .get(y)
            .map(
              (a) =>
                "<div>" +
                card(byId(a.project)) +
                "<p>" +
                esc(a.label) +
                "</p>" +
                (admin
                  ? b(
                      T("Retirer", "إزالة"),
                      "removeHonor('" + safe(a.id) + "')",
                    )
                  : "") +
                "</div>",
            )
            .join("") +
          "</div>",
      )
      .join("") +
    contests
      .filter((c) => c.winners?.length)
      .map(
        (c) =>
          "<h3>" +
          esc(c.name) +
          " · " +
          c.end.toDate().getFullYear() +
          "</h3>" +
          podium(c),
      )
      .join("") +
    (!groups.size && !contests.some((c) => c.winners?.length)
      ? '<div class="honor">' +
        svg("award") +
        "<h3>" +
        T("Le palmarès du studio", "سجل التميز") +
        "</h3><p>" +
        T(
          "Les projets distingués par année et les podiums des challenges seront réunis ici.",
          "هنا ستجد المشاريع المكرمة حسب السنة والفائزين في التحديات.",
        ) +
        "</p>" +
        b(tr(3) + svg("arrow"), "go(3)", "white") +
        "</div>"
      : "")
  );
}
function removeHonor(id) {
  if (confirm(T("Retirer la distinction ?", "إزالة التكريم؟")))
    doc("honors", id).delete().catch(error);
}
function track(project) {
  if (!cloud || sessionStorage["view:" + project]) return;
  sessionStorage["view:" + project] = "1";
  col("views")
    .add({ project, at: now() })
    .catch(() => delete sessionStorage["view:" + project]);
}
function access() {
  staff = admin || (approved && roles[user?.uid]?.role === "moderator");
  jury = admin || (approved && roles[user?.uid]?.role === "teacher");
}
function privateData() {
  privateStops.splice(0).forEach((f) => f());
  following = [];
  activities = [];
  saved = JSON.parse(localStorage.getItem("infpp-fav") || "[]");
  if (user && cloud) {
    let uid = user.uid;
    privateStops.push(
      doc("favorites", uid).onSnapshot((r) => {
        saved = r.data()?.ids || [];
        grid();
      }, error),
      col("follows")
        .where("uid", "==", uid)
        .onSnapshot((r) => {
          following = data(r);
          render();
        }, error),
      col("activity")
        .where("target", "==", uid)
        .onSnapshot((r) => {
          activities = data(r);
          chromeUI();
        }, error),
    );
  }
  render();
}
function extensions() {
  const obj = (xs) =>
    Object.fromEntries(xs.filter((x) => safe(x.id)).map((x) => [x.id, x]));
  for (const [name, set] of Object.entries({
    roles: (x) => {
      roles = obj(x);
      access();
    },
    profiles: (x) => (profiles = obj(x)),
    challenges: (x) => (contests = x.sort((a, b) => b.end - a.end)),
    honors: (x) => (stars = x),
    likes: (x) => (likes = x),
    votes: (x) => (votes = x),
    scores: (x) => (scores = x),
  })) {
    let q = col(name);
    stops.push(
      q.onSnapshot((r) => {
        set(data(r));
        if (
          ["roles", "profiles", "likes"].includes(name) ||
          page === 3 ||
          page === 6
        )
          render();
      }, error),
    );
  }
  privateData();
  track("home");
  if (chosen) loadViews().then(render);
}
function deep() {
  const h = location.hash.slice(1);
  if (h.startsWith("u/")) {
    chosen = safe(h.slice(2));
    page = 2;
  } else if (h.startsWith("c/")) {
    page = 3;
    active = safe(h.slice(2));
  } else if (h && !$("modal").open && byId(h))
    detail(projects.indexOf(byId(h)));
}
let catalogReady = false,
  expandCatalog = () => {};
function start() {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  firebase.auth().onAuthStateChanged(async (u) => {
    user = u;
    stop();
    admin = approved = false;
    access();
    privateData();
    if (!u) return;
    try {
      let r = await doc("admins", u.uid).get();
      if (user?.uid !== u.uid) return;
      admin = r.exists;
      approved = admin;
      access();
      if (!admin && u.displayName) await requestAccess(u).catch(error);
      if (user?.uid !== u.uid) return;
      stop = doc("members", u.uid).onSnapshot((s) => {
        approved = admin || s.data()?.approved === true;
        access();
        chromeUI();
      }, error);
    } catch (e) {
      error(e);
    }
  });
  db.doc("studio/home").onSnapshot((r) => {
    featured = r.data()?.featured || "";
    selectHero();
    if (!page) feature();
    if (featured && !byId(featured)) expandCatalog();
  }, error);
  db.doc("studio/settings").onSnapshot(
    (r) => {
      settings = r.data() || {};
      if (!cloud) {
        cloud = true;
        extensions();
      }
      render();
    },
    (e) => {
      if (e.code !== "permission-denied") error(e);
    },
  );
  const display = (r) => {
    projects = r.empty
      ? samples
      : data(r)
          .filter((p) => safe(p.id))
          .sort((a, b) => b.created?.seconds - a.created?.seconds);
    if (!projects.length) projects = samples;
    selectHero();
    deep();
    render();
  };
  const publicProjects = proj().where("status", "==", "published");
  let expanded = false,
    unsubscribe = () => {};
  expandCatalog = () => {
    if (expanded) return;
    expanded = true;
    unsubscribe();
    unsubscribe = publicProjects.onSnapshot(display, error);
  };
  if (page || location.hash) expandCatalog();
  else
    unsubscribe = publicProjects
      .orderBy("created", "desc")
      .limit(12)
      .onSnapshot((r) => {
        catalogReady = true;
        display(r);
      }, expandCatalog);
}
// Motion is tied to the control that changed. No timers keep the gallery moving.
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
function animate(el, frames, duration = 320) {
  if (!reduce.matches && el?.animate)
    return el.animate(frames, {
      duration,
      easing: "cubic-bezier(.2,.8,.25,1)",
    });
}
let origin,
  priorPill,
  lastPointer,
  tilted,
  magnet,
  likePulse = "",
  searched = false;
function squash(el) {
  animate(
    el,
    [
      { transform: "scale(1)" },
      { transform: "scale(1.22,.76)" },
      { transform: "scale(.92,1.12)" },
      { transform: "scale(1)" },
    ],
    380,
  );
}
document.addEventListener(
  "click",
  (e) => {
    let item = e.target.closest("button");
    if (!item) return;
    let r = item.getBoundingClientRect();
    origin = {
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      time: performance.now(),
    };
    if (item.closest(".sort"))
      priorPill = document
        .querySelector(".sort .selected")
        ?.getBoundingClientRect();
    if (item.matches('.search,[onclick="go(1)"]')) searched = true;
    if (item.matches(".theme,.mark,.lang"))
      requestAnimationFrame(() =>
        squash(
          item.matches(".theme")
            ? document.querySelector(".theme")
            : item.matches(".lang")
              ? document.querySelector(".lang")
              : document.elementFromPoint(origin.x, origin.y)?.closest(".mark"),
        ),
      );
  },
  true,
);
function glide() {
  if (priorPill) {
    const el = document.querySelector(".sort .selected"),
      r = el?.getBoundingClientRect();
    if (r) {
      let back = document.createElement("i");
      back.className = "glide";
      el.append(back);
      animate(
        back,
        [
          {
            transform: `translate(${priorPill.left - r.left}px,${priorPill.top - r.top}px) scaleX(${priorPill.width / r.width})`,
          },
          { transform: "none" },
        ],
        300,
      );
    }
    priorPill = null;
  }
  if (searched) {
    searched = false;
    animate($("tools"), [
      { opacity: 0, clipPath: "inset(0 0 0 90% round 30px)" },
      { opacity: 1, clipPath: "inset(0 0 0 0 round 10px)" },
    ]);
    $("q").focus({ preventScroll: true });
  }
}
function fromOrigin(el) {
  let rect = el.getBoundingClientRect(),
    fresh = origin && performance.now() - origin.time < 650;
  el.style.transformOrigin = fresh
    ? `${origin.x - rect.left}px ${origin.y - rect.top}px`
    : "center";
  animate(
    el,
    [
      { opacity: 0, transform: "scale(.82)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    240,
  );
}
document.addEventListener(
  "pointermove",
  (e) => {
    if (reduce.matches || e.pointerType !== "mouse") return;
    let tile = e.target.closest(".tile"),
      btn = e.target.closest("header .blue,.copy .white,.brief .white");
    if (tilted && tilted !== tile) tilted.style.transform = "";
    if (magnet && magnet !== btn) magnet.style.transform = "";
    if (btn) {
      let r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - r.x - r.width / 2) * 0.14}px,${(e.clientY - r.y - r.height / 2) * 0.2}px)`;
    }
    if (tile && lastPointer && lastPointer.tile === tile) {
      let dt = Math.max(8, e.timeStamp - lastPointer.time),
        clamp = (n) => Math.max(-5, Math.min(5, (n * 3) / dt));
      tile.style.transform = `perspective(680px) rotateX(${clamp(lastPointer.y - e.clientY)}deg) rotateY(${clamp(e.clientX - lastPointer.x)}deg)`;
      clearTimeout(tile.restore);
      tile.restore = setTimeout(() => (tile.style.transform = ""), 115);
    }
    lastPointer = { x: e.clientX, y: e.clientY, time: e.timeStamp, tile };
    tilted = tile;
    magnet = btn;
  },
  { passive: true },
);
document.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget && magnet) magnet.style.transform = "";
});
function reveal(img) {
  let tile = img.closest(".tile");
  if (!tile) return;
  let first = !seenCovers.has(img.src.slice(-140));
  tile.classList.add("loaded");
  if (first) {
    seenCovers.add(img.src.slice(-140));
    animate(
      img,
      [
        { opacity: 0, transform: "scale(1.03)" },
        { opacity: 1, transform: "none" },
      ],
      460,
    );
  }
}
function progress(percent) {
  const el = document.querySelector(
    "#edit button[type=submit],#edit button:not([type])",
  );
  if (!el) return;
  el.setAttribute("aria-busy", "true");
  el.style.setProperty("--p", percent + "%");
  el.textContent = T("Envoi", "الرفع") + " · " + percent + "%";
}
function confirmHold(id) {
  popup(
    title(T("Retirer le projet ?", "سحب المشروع؟")) +
      "<p>" +
      esc(byId(id)?.title) +
      "</p><p>" +
      T(
        "Maintenez le bouton une seconde pour confirmer.",
        "اضغط مطولاً لثانية واحدة للتأكيد.",
      ) +
      '</p><button class="hold">' +
      T("Maintenir pour retirer", "اضغط مطولاً للسحب") +
      "</button>" +
      b(T("Annuler", "إلغاء"), "closePop()"),
  );
  let el = document.querySelector(".hold"),
    token;
  const cancel = () => {
    clearTimeout(token);
    token = null;
    el.classList.remove("holding");
  };
  function begin() {
    if (token) return;
    el.classList.add("holding");
    token = setTimeout(() => {
      if (el.isConnected && $("modal").open) {
        el.disabled = true;
        removeProject(id).finally(cancel);
      }
    }, 1000);
  }
  el.onpointerdown = (e) => {
    if (e.button === 0) begin();
  };
  el.onkeydown = (e) => {
    if ([" ", "Enter"].includes(e.key)) {
      e.preventDefault();
      begin();
    }
  };
  el.onpointerup =
    el.onpointerleave =
    el.onpointercancel =
    el.onkeyup =
    el.onblur =
      cancel;
  el.oncontextmenu = (e) => e.preventDefault();
  el.onclick = (e) => {
    if (
      e.detail === 0 &&
      !token &&
      !el.disabled &&
      confirm(T("Confirmer le retrait ?", "تأكيد السحب؟"))
    )
      removeProject(id);
  };
}
function likeButton(p) {
  const local = !cloud || p.uid === "demo",
    on = local ? localHearts.includes(p.id) : mineLike(p.id),
    n = local ? Number(on) : count(likes, p.id);
  return `<button class="react ${on ? "liked" : "like"} ${likePulse === p.id ? "pulse" : ""}" aria-pressed="${on}" title="${local ? T("J’aime sur cet appareil", "إعجاب على هذا الجهاز") : T("J’aime", "إعجاب")}" onclick="likeById('${safe(p.id)}')"><span>${heart + heart}</span>${n}</button>`;
}
function pulse(id) {
  likePulse = id;
  setTimeout(() => {
    if (likePulse === id) likePulse = "";
  }, 560);
}

const seenCovers = new Set();
let localHearts = JSON.parse(localStorage.getItem("studio-hearts") || "[]");
document.addEventListener(
  "load",
  (e) => {
    if (e.target.tagName === "IMG") reveal(e.target);
  },
  true,
);
selectHero();
deep();
render();
if (window.firebaseConfig?.projectId) {
  let script = document.createElement("script");
  script.src = "assets/firebase-web.js";
  script.onload = start;
  document.head.append(script);
}
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  eventPrompt = e;
  chromeUI();
});
async function installApp() {
  await eventPrompt.prompt();
  eventPrompt = null;
  chromeUI();
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
