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
$("rail").innerHTML =
  '<div class="logo"><svg viewBox="0 0 40 40">' +
  Array.from(
    { length: 10 },
    (_, i) =>
      '<rect x="17" y="1" width="6" height="21" rx="1" fill="#4547ed" transform="rotate(' +
      i * 36 +
      ' 20 20)"/>',
  ).join("") +
  "</svg></div>" +
  tabs
    .map((t, i) =>
      btn(
        ["house", "compass", "users", "trophy", "bookmark", "circle-help"][i],
        t,
        "go(" + i + ")",
      ),
    )
    .join("");
$("filter").innerHTML = ["Toutes les catégories", ...cats]
  .map((x) => "<option>" + x + "</option>")
  .join("");
function toast(t) {
  clearTimeout(notice);
  $("toast").textContent = t;
  notice = setTimeout(() => ($("toast").textContent = ""), 4500);
}
function popup(html) {
  $("modal").innerHTML =
    btn("x", "Fermer", "closePop()", "close") + html + "<output></output>";
  $("modal").showModal();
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
  if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
};
function go(i, uid = "") {
  page = i;
  chosen = uid;
  closePop();
  $("q").value = "";
  $("filter").selectedIndex = 0;
  render();
  scrollTo(0, 0);
}
// The public badge identifies a profile. Firestore enforces all privileges.
const verifiedUID = "GF3cetIGCreSnETpYE1k6s29nCb2";
function badge(uid) {
  return uid === verifiedUID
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
function feature(d = 0) {
  slide = (slide + d + projects.length) % projects.length;
  let p = projects[slide];
  $("hero").innerHTML =
    '<img src="' +
    esc(p.cover) +
    '" alt=""><b>' +
    icon("star") +
    " Projet à la une</b><h1>" +
    esc(p.title) +
    "</h1><p>" +
    esc(p.category) +
    " · " +
    esc(p.author) +
    badge(p.uid) +
    '</p><button class="white" onclick="detail(slide)">Voir le projet</button>' +
    (projects.length > 1
      ? '<div class="controls"><div class="dots">' +
        projects
          .slice(0, 6)
          .map(
            (_, i) => '<i class="' + (i === slide % 6 ? "on" : "") + '"></i>',
          )
          .join("") +
        "</div>" +
        btn("chevron-left", "Précédent", "feature(-1)") +
        btn("chevron-right", "Suivant", "feature(1)") +
        "</div>"
      : "");
  icons();
}
function grid() {
  let list = projects
    .map((p, i) => {
      if (
        (page === 4 && !saved.includes(p.id)) ||
        (chosen && chosen !== p.uid) ||
        (page === 1 &&
          (!$("filter").selectedIndex
            ? false
            : p.category !== $("filter").value)) ||
        (page === 1 &&
          ![p.author, p.title, p.category, p.description]
            .join(" ")
            .toLowerCase()
            .includes($("q").value.toLowerCase()))
      )
        return "";
      return (
        '<article><button class="work" onclick="detail(' +
        i +
        ')"><img alt="" src="' +
        esc(p.cover) +
        '"><strong>' +
        esc(p.title) +
        "</strong><small>" +
        esc(p.author) +
        badge(p.uid) +
        " · " +
        esc(p.category) +
        "</small></button>" +
        btn(
          "bookmark",
          saved.includes(p.id) ? "Retirer des favoris" : "Ajouter aux favoris",
          "fav(" + i + ")",
          "mark " + (saved.includes(p.id) ? "saved" : ""),
        ) +
        "</article>"
      );
    })
    .filter(Boolean);
  $("cards").innerHTML =
    (page === 0 ? list.slice(0, 6) : list).join("") ||
    "<p>" +
      (page === 4
        ? "Enregistrez un projet avec le marque-page."
        : "Aucun projet trouvé.") +
      "</p>";
  icons();
}
function fav(i) {
  let id = projects[i].id;
  saved = saved.includes(id) ? saved.filter((x) => x !== id) : saved.concat(id);
  localStorage.setItem("infpp-fav", JSON.stringify(saved));
  grid();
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
function render() {
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => b.classList.toggle("active", page === i));
  $("hero").hidden = page !== 0;
  $("gallery").hidden = ![0, 1, 4].includes(page) && !chosen;
  $("tools").hidden = page !== 1;
  $("all").hidden = page !== 0;
  $("heading").textContent = chosen
    ? projects.find((p) => p.uid === chosen)?.author || "Portfolio"
    : page === 0
      ? "Derniers projets"
      : tabs[page];
  if (chosen) $("heading").insertAdjacentHTML("beforeend", badge(chosen));
  if (page === 0) feature();
  grid();
  let html = "";
  if (page === 0)
    html =
      '<div class="tiles"><button onclick="go(2)">' +
      icon("users") +
      'Nos talents</button><button onclick="go(3)">' +
      icon("trophy") +
      'Challenges</button><button onclick="showcase()">' +
      icon("presentation") +
      'Exposition live</button></div><div class="row"><h2>La filière INFPP</h2></div><p>De l’esquisse au tirage papier, découvrez les travaux d’infographie et de prépresse de Béni Mellal-Khénifra.</p><a class="blue" href="https://www.myway.ac.ma/" target="_blank" rel="noopener">Rejoindre la filière</a>';
  if (page === 2 && !chosen)
    html =
      '<h2>Nos talents</h2><p>Découvrez les portfolios par auteur.</p><div class="tiles">' +
      projects
        .map((p, i) =>
          projects.findIndex((x) => x.uid === p.uid) === i
            ? '<button onclick="go(2,projects[' +
              i +
              '].uid)">' +
              icon("user-round") +
              esc(p.author) +
              badge(p.uid) +
              "</button>"
            : "",
        )
        .join("") +
      "</div>";
  if (page === 3)
    html =
      '<h2>Challenge du studio</h2><h3 style="margin-top:32px">Béni Mellal en deux couleurs</h3><p>Créez une affiche A3 autour d’un lieu de votre région. Choisissez deux encres et une seule famille de caractères. Ajoutez votre croquis et votre composition finale.</p><button class="blue" onclick="publish(true)">Participer</button><div class="actions">' +
      projects
        .map((p, i) =>
          p.challenge
            ? '<button onclick="detail(' +
              i +
              ')">' +
              esc(p.title) +
              "</button>"
            : "",
        )
        .join("") +
      "</div>";
  if (!page || page === 5)
    html +=
      '<div class="row"><h2>Questions fréquentes</h2></div>' +
      faq
        .map(
          ([q, a]) =>
            "<details><summary>" + q + "</summary><p>" + a + "</p></details>",
        )
        .join("");
  $("extra").innerHTML = html;
  icons();
}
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
function detail(i) {
  let p = projects[i];
  history.replaceState(null, "", "#" + p.id);
  popup(
    "<h2>" +
      esc(p.title) +
      "</h2><small>" +
      esc(p.category) +
      " · " +
      esc(p.author) +
      badge(p.uid) +
      (p.uid === "demo" ? " · Projet illustratif" : "") +
      '</small><p dir="auto">' +
      esc(p.description) +
      '</p><img src="' +
      esc(p.cover) +
      '" alt="">' +
      mediaHTML(p) +
      "<p>" +
      esc(p.credits) +
      '</p><div class="actions"><button onclick="go(2,projects[' +
      i +
      '].uid)">Portfolio</button><button onclick="share()">' +
      icon("link") +
      "Copier le lien</button>" +
      (admin && p.uid !== "demo"
        ? '<button id="pinProject">' +
          icon("star") +
          (featured === p.id ? "Retirer de la une" : "Mettre à la une") +
          "</button>"
        : "") +
      (p.uid !== "demo" && (admin || user?.uid === p.uid)
        ? '<button onclick="removeProject(' + i + ')">Dépublier</button>'
        : "") +
      "</div>",
  );
  if ($("pinProject"))
    $("pinProject").onclick = () => pin(featured === p.id ? "" : p.id);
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
function mediaHTML(p) {
  return p.media
    .map((m, i) =>
      m &&
      types.includes(m.type) &&
      Number.isInteger(m.parts) &&
      m.parts > 0 &&
      m.parts <= 10 &&
      /^[a-zA-Z0-9]{20}$/.test(p.id)
        ? '<button class="soft" onclick="loadMedia(this,&quot;' +
          p.id +
          "&quot;," +
          i +
          "," +
          m.parts +
          "," +
          types.indexOf(m.type) +
          ')">Afficher ' +
          m.type.split("/")[1].toUpperCase() +
          " · " +
          (i + 1) +
          "</button>"
        : "",
    )
    .join("");
}
async function loadMedia(b, id, i, count, k) {
  b.disabled = true;
  try {
    let files = await Promise.all(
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
        new Blob(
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
async function compress(file) {
  let image = await createImageBitmap(file),
    canvas = document.createElement("canvas");
  let factor = Math.min(1, 1440 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, image.width * factor);
  canvas.height = Math.max(1, image.height * factor);
  let c = canvas.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (let quality of [0.84, 0.67, 0.48, 0.28, 0.15]) {
    let data = canvas.toDataURL("image/jpeg", quality);
    if (data.length < 720000) return data;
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
  document.querySelector("dialog output").textContent = s;
}
function error(e) {
  console.error(e.code);
  let t =
    "Opération impossible. Vérifiez la connexion et vos droits. " +
    (e.code || "");
  if ($("modal").open) msg(t);
  else toast(t);
}
function account(register = false) {
  if (!db)
    return popup(
      "<h2>Compte étudiant</h2><p>Le studio attend sa connexion à Firebase. Les comptes et les envois seront disponibles après configuration.</p>",
    );
  if (user)
    return popup(
      "<h2>Mon espace</h2><p>" +
        esc(user.displayName || user.email) +
        badge(user.uid) +
        "</p><p>" +
        (admin
          ? user.uid === verifiedUID
            ? "Propriétaire · INFPP Studio"
            : "Administration"
          : approved
            ? "Accès étudiant validé"
            : "Accès en attente de validation") +
        '</p><div class="actions"><button onclick="mine()">Mes projets</button>' +
        (admin
          ? '<button onclick="review()">Modération</button><button onclick="publish()">Publication directe</button><button onclick="dashboard()">Tableau de bord</button>'
          : "") +
        '<button onclick="firebase.auth().signOut();closePop()">Déconnexion</button></div>',
    );
  popup(
    "<h2>" +
      (register ? "Créer un compte" : "Connexion") +
      '</h2><form id="login">' +
      (register
        ? '<label>Nom public<input name="author" required maxlength="60"></label>'
        : "") +
      '<label>E-mail<input name="email" type="email" required></label><label>Mot de passe<input name="pwd" type="password" required minlength="8"></label><button class="blue">' +
      (register ? "Créer mon compte" : "Connexion") +
      '</button></form><button onclick="account(' +
      !register +
      ')">' +
      (register ? "Déjà inscrit ?" : "Créer un compte") +
      "</button>",
  );
  $("login").onsubmit = async (e) => {
    e.preventDefault();
    let f = new FormData(e.target);
    try {
      let a = firebase.auth();
      if (register) {
        let r = await a.createUserWithEmailAndPassword(
          f.get("email"),
          f.get("pwd"),
        );
        await r.user.updateProfile({ displayName: f.get("author") });
        await requestAccess(r.user);
      } else await a.signInWithEmailAndPassword(f.get("email"), f.get("pwd"));
      closePop();
    } catch (err) {
      error(err);
    }
  };
}
async function requestAccess(u) {
  let ref = db.collection("members").doc(u.uid);
  if (!(await ref.get()).exists)
    await ref.set({
      name: u.displayName || "Étudiant",
      email: u.email,
      approved: false,
    });
}
function publish(challenge = false) {
  if (!user || !approved) return account();
  popup(
    '<h2>Nouveau projet</h2><form id="upload"><label>Titre<input name="title" maxlength="80" required></label><label>Catégorie<select name="category">' +
      cats.map((x) => "<option>" + x + "</option>").join("") +
      '</select></label><label>Description et démarche<textarea name="description" maxlength="4000" rows="4" required></textarea></label><label>Équipe, encadrant, logiciels et année<input name="credits" maxlength="240"></label><label>Couverture · 5 Mo maximum<input required type="file" name="cover" accept="image/jpeg,image/webp,image/png"></label><label>Galerie · 6 fichiers, 7 Mo au total<input multiple type="file" name="media" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,application/pdf"></label><p>Utilisez uniquement des contenus que vous pouvez partager publiquement.</p><button class="blue">' +
      (admin ? "Publier maintenant" : "Envoyer pour validation") +
      "</button></form>",
  );
  $("upload").onsubmit = async (e) => {
    e.preventDefault();
    let f = new FormData(e.target),
      files = [f.get("cover"), ...f.getAll("media").filter((x) => x.size)];
    if (
      files.length > 7 ||
      files[0].size > 5242880 ||
      files.slice(1).reduce((a, x) => a + x.size, 0) > 7340032 ||
      files.some((x) => !x.size || !types.includes(x.type))
    )
      return msg("Vérifiez la taille et le nombre des fichiers.");
    let b = e.submitter;
    b.disabled = true;
    let uid = user.uid,
      ref = db.collection("projects").doc(),
      media = [];
    try {
      let batch = db.batch(),
        cover = await compress(files.shift());
      for (let [i, file] of files.entries()) {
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
      msg("Envoi en cours…");
      batch.set(ref, {
        uid,
        author: user.displayName || "Étudiant",
        title: f.get("title"),
        category: f.get("category"),
        description: f.get("description"),
        credits: f.get("credits"),
        challenge,
        cover,
        media,
        status: admin ? "published" : "pending",
        created: firebase.firestore.FieldValue.serverTimestamp(),
      });
      await batch.commit();
      closePop();
      toast(admin ? "Projet publié." : "Projet envoyé pour validation.");
    } catch (err) {
      error(err);
    } finally {
      b.disabled = false;
    }
  };
}
const proj = () => db.collection("projects");
async function mine() {
  try {
    let r = await proj().where("uid", "==", user.uid).get();
    popup(
      "<h2>Mes projets</h2>" +
        (r.docs
          .map(
            (d) =>
              "<p>" +
              esc(d.data().title) +
              " · " +
              {
                pending: "En attente",
                published: "Publié",
                rejected: "Refusé",
              }[d.data().status] +
              "</p>",
          )
          .join("") || "Aucun projet."),
    );
  } catch (e) {
    error(e);
  }
}
async function removeProject(i) {
  if (confirm("Retirer ce projet du catalogue public ?"))
    try {
      let ref = proj().doc(projects[i].id),
        batch = db.batch();
      projects[i].media.forEach((m, k) => {
        for (let j = 0; j < Math.min(m?.parts || 0, 10); j++)
          batch.delete(ref.collection("parts").doc(k + "-" + j));
      });
      batch.delete(ref);
      await batch.commit();
      closePop();
    } catch (e) {
      error(e);
    }
}
let waiting = [],
  members = [];
async function dashboard() {
  if (!admin) return;
  try {
    const [students, queue] = await Promise.all([
      db.collection("members").get(),
      proj().where("status", "==", "pending").get(),
    ]);
    const people = students.docs.filter((d) => d.id !== user.uid);
    const online = projects.filter((p) => p.uid !== "demo");
    popup(
      "<h2>Tableau de bord</h2><p>" +
        online.length +
        " projets publiés · " +
        people.filter((d) => d.data().approved).length +
        " étudiants autorisés</p><p>" +
        queue.size +
        " projets et " +
        people.filter((d) => !d.data().approved).length +
        ' comptes à examiner</p><button class="blue" onclick="review()">Modération</button><h3 style="margin:24px 0 10px">Projet à la une</h3><select id="featuredChoice" aria-label="Projet à la une"><option value="">Dernière publication</option>' +
        online
          .map(
            (p) =>
              '<option value="' +
              esc(p.id) +
              '" ' +
              (p.id === featured ? "selected" : "") +
              ">" +
              esc(p.title) +
              " · " +
              esc(p.author) +
              "</option>",
          )
          .join("") +
        '</select><button class="soft" onclick="pin(this.previousElementSibling.value)">Enregistrer</button>',
    );
  } catch (e) {
    error(e);
  }
}
async function review() {
  try {
    members = (
      await db.collection("members").where("approved", "==", false).get()
    ).docs.filter((d) => d.id !== user.uid);
    waiting = (await proj().where("status", "==", "pending").get()).docs;
    popup(
      "<h2>Modération</h2><h3>Accès en attente</h3>" +
        members
          .map(
            (d, i) =>
              "<p>" +
              esc(d.data().name) +
              " · " +
              esc(d.data().email) +
              '<button onclick="approve(' +
              i +
              ')">Autoriser</button></p>',
          )
          .join("") +
        "<h3>Projets en attente</h3>" +
        waiting
          .map((d, i) => {
            let p = { ...d.data(), id: d.id };
            return (
              "<p>" +
              esc(p.title) +
              " · " +
              esc(p.author) +
              badge(p.uid) +
              "</p><p>" +
              esc(p.description) +
              " " +
              esc(p.credits) +
              '</p><img src="' +
              esc(p.cover) +
              '">' +
              mediaHTML(p) +
              '<button class="blue" onclick="decide(' +
              i +
              ',true)">Publier</button><button onclick="decide(' +
              i +
              ',false)">Refuser</button>'
            );
          })
          .join(""),
    );
  } catch (e) {
    error(e);
  }
}
function approve(i) {
  members[i].ref.update({ approved: true }).then(review).catch(error);
}
function decide(i, yes) {
  waiting[i].ref
    .update({ status: yes ? "published" : "rejected" })
    .then(review)
    .catch(error);
}
function deep() {
  let i = projects.findIndex((p) => p.id === location.hash.slice(1));
  if (i >= 0 && !$("modal").open) detail(i);
}
render();
deep();
if (window.firebaseConfig?.projectId) {
  let script = document.createElement("script");
  script.src = "assets/firebase-web.js";
  script.onload = () => {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    firebase.auth().onAuthStateChanged(async (u) => {
      user = u;
      stop();
      admin = approved = false;
      document.querySelector(".avatar").innerHTML =
        icon("user-round") + badge(u?.uid);
      icons();
      if (!u) return;
      try {
        const access = await db.collection("admins").doc(u.uid).get();
        if (user?.uid !== u.uid) return;
        admin = access.exists;
        approved = admin;
        if (admin) {
          const ref = db.collection("members").doc(u.uid);
          const record = await ref.get();
          if (record.exists && !record.data().approved)
            await ref.update({ approved: true });
        }
        stop = db
          .collection("members")
          .doc(u.uid)
          .onSnapshot((s) => {
            approved = admin || s.data()?.approved === true;
          }, error);
        if (!admin && u.displayName) await requestAccess(u);
      } catch (e) {
        error(e);
      }
    });
    db.doc("studio/home").onSnapshot((doc) => {
      featured = doc.data()?.featured || "";
      selectHero();
      if (page === 0) feature();
    }, error);
    proj()
      .where("status", "==", "published")
      .onSnapshot((r) => {
        projects = r.empty
          ? samples
          : r.docs
              .map((d) => ({ ...d.data(), id: d.id }))
              .sort((a, b) => b.created?.seconds - a.created?.seconds);
        selectHero();
        render();
        deep();
      }, error);
  };
  document.head.append(script);
}
