// social.js — habillage des images réseaux sociaux MboaGeek (style distinct du blog)
// Usage : node social.js <image-source> "<message>" [sortie.png]
//   - l'image reste entière (aucun voile), une bande navy est ajoutée en dessous
//   - logo sur pastille blanche en haut à gauche
//   - message en Montserrat Black blanc, dernier mot en or
//   - www.mboageek.com en bas à droite de la bande

import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
GlobalFonts.registerFromPath("C:/Windows/Fonts/Montserrat-Black.ttf", "MontBlack");
GlobalFonts.registerFromPath(path.join(__dirname, "assets/fonts/Mulish-Bold.woff2"), "MulishUrl");

const NAVY = "#093D67", GOLD = "#C59A42", WHITE = "#FFFFFF";

const [src, message, outArg] = process.argv.slice(2);
if (!src || !message) {
  console.error('Usage : node social.js <image> "<message>" [sortie.png]');
  process.exit(1);
}
const out = outArg || path.join(__dirname, "output-social", path.basename(src).replace(/\.\w+$/, "") + "-social.png");
fs.mkdirSync(path.dirname(out), { recursive: true });

const img = await loadImage(src);
const W = img.width;
const scale = W / 1920;                 // tout est calé sur une largeur de 1920
const bandH = Math.round(240 * scale);
const H = img.height + bandH;

const c = createCanvas(W, H);
const ctx = c.getContext("2d");

// 1. image entière
ctx.drawImage(img, 0, 0);

// 2. bande navy + filet or
ctx.fillStyle = NAVY;
ctx.fillRect(0, img.height, W, bandH);
ctx.fillStyle = GOLD;
ctx.fillRect(0, img.height, W, Math.round(10 * scale));

// 3. message : texte blanc, dernier mot en or, ponctuation finale en or
const text = message.toUpperCase().replace(/\s*([?!])$/, "\u202F$1");
const words = text.split(" ");
const last = words.pop();
const first = words.join(" ") + " ";
let size = Math.round(130 * scale);
const maxW = W * 0.62;
const setFont = () => (ctx.font = `${size}px MontBlack`);
setFont();
while (ctx.measureText(first + last).width > maxW && size > 40) { size -= 2; setFont(); }
ctx.textBaseline = "middle";
const ty = img.height + bandH / 2 + Math.round(6 * scale);
const tx = Math.round(70 * scale);
ctx.fillStyle = WHITE;
ctx.fillText(first, tx, ty);
ctx.fillStyle = GOLD;
ctx.fillText(last, tx + ctx.measureText(first).width, ty);

// 4. url
ctx.font = `${Math.round(40 * scale)}px MulishUrl`;
ctx.fillStyle = GOLD;
ctx.textAlign = "right";
ctx.fillText("www.mboageek.com", W - Math.round(70 * scale), ty);
ctx.textAlign = "left";

// 5. logo sur pastille blanche
const logo = await loadImage(path.join(__dirname, "assets/logo.png"));
const lh = Math.round(90 * scale), lw = (logo.width / logo.height) * lh;
const pad = Math.round(26 * scale), px = Math.round(40 * scale), py = Math.round(40 * scale);
ctx.shadowColor = "rgba(0,0,0,0.25)";
ctx.shadowBlur = 18 * scale;
ctx.fillStyle = WHITE;
ctx.beginPath();
ctx.roundRect(px, py, lw + pad * 2, lh + pad * 2, (lh + pad * 2) / 2);
ctx.fill();
ctx.shadowBlur = 0;
ctx.drawImage(logo, px + pad, py + pad, lw, lh);

fs.writeFileSync(out, c.toBuffer("image/png"));
console.log(`OK → ${out} (${W}x${H})`);
