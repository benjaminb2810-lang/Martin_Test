let config = { produkt: {}, firma: {}, formularZiel: "" };
const $ = (s) => document.querySelector(s);
const euro = (n) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });

function zeigeSeite() {
  const id = location.hash.slice(1);
  const seite = document.getElementById(id)?.classList.contains("view") ? id : "start";
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("aktiv", v.id === seite));
  document.querySelectorAll("nav a").forEach((a) =>
    a.hash === "#" + seite ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  window.scrollTo(0, 0);
}

function summeBerechnen() {
  const preis = config.produkt.preis;
  $("#summe").textContent = preis ? euro(preis * Number($("#anzahl").value)) : "auf Anfrage";
}

const video = $("#video");
function zeigeVideo() {
  video.hidden = false;
  $("#videoHinweis").hidden = true;
}
video.addEventListener("loadedmetadata", zeigeVideo);
if (video.readyState > 0) zeigeVideo();

async function ladeDaten() {
  try {
    config = await (await fetch("daten.json")).json();
  } catch {
    console.warn("daten.json nicht geladen. Bitte über einen Webserver öffnen.");
    return;
  }
  const { produkt, firma } = config;
  document.querySelectorAll("[data-name]").forEach((e) => (e.textContent = produkt.name));
  if (produkt.preis) $("#preis").textContent = euro(produkt.preis);
  for (const [k, v] of Object.entries(produkt.technischeDaten)) {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k; dd.textContent = v;
    $("#daten").append(dt, dd);
  }
  $("#anschrift").innerText = firma.anschrift.join("\n");
  for (const k of ["telefon", "email", "register"]) $("#" + k).textContent = firma[k];
  if (produkt.video && video.getAttribute("src") !== produkt.video) video.src = produkt.video;
  summeBerechnen();
}

document.querySelectorAll("form").forEach((form) =>
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = form.querySelector(".status");
    const daten = Object.fromEntries(new FormData(form));
    const betreff = form.dataset.betreff;
    if (config.formularZiel) {
      try {
        const antwort = await fetch(config.formularZiel, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ betreff, ...daten }),
        });
        if (!antwort.ok) throw new Error();
        form.reset(); summeBerechnen();
        status.textContent = "Gesendet. Wir melden uns per E-Mail.";
      } catch {
        status.textContent = "Senden fehlgeschlagen. Bitte versuchen Sie es erneut.";
      }
    } else if (config.firma.email?.includes("@")) {
      const text = Object.entries(daten).map(([k, v]) => `${k}: ${v}`).join("\n");
      location.href = `mailto:${config.firma.email}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
      status.textContent = "Bitte senden Sie die geöffnete E-Mail ab.";
    } else {
      status.textContent = "Noch nicht gesendet: Es ist kein Empfänger eingerichtet.";
    }
  }));

$("#anzahl").addEventListener("input", summeBerechnen);
window.addEventListener("hashchange", zeigeSeite);
zeigeSeite();
ladeDaten();
