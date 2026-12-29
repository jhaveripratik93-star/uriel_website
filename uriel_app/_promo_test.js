const puppeteer = require("puppeteer-core");
const BASE = "http://127.0.0.1:5100";
const OUT = process.env.TEMP;
(async () => {
  const browser = await puppeteer.launch({ executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.evaluateOnNewDocument(() => localStorage.setItem("uriel-updates", JSON.stringify({ joined: true })));
  for (const [name, w, h] of [["desktop", 1440, 900], ["laptop", 1280, 720], ["phone", 390, 844]]) {
    await page.setViewport({ width: w, height: h });
    await page.goto(BASE + "/#promotion", { waitUntil: "networkidle0" });
    const box = await page.$eval("#promotion section", (s) => { const r = s.getBoundingClientRect(); const i = s.querySelector("img"); return { h: Math.round(r.height), img: i ? `${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}` : "none" }; });
    console.log(`${name} ${w}x${h}: banner ${box.h}px tall (screen ${h}px), photo ${box.img}`);
    await page.evaluate(() => document.querySelector("#promotion").scrollIntoView());
    await new Promise((r) => setTimeout(r, 500));
    await page.screenshot({ path: `${OUT}\\promo-${name}.png` });
  }
  // Dashboard preview uses the same layout
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE + "/admin", { waitUntil: "networkidle0" });
  await page.type("[data-login-form] [name=password]", "dev-password");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("[data-login-form] [type=submit]")]);
  await page.click('[data-tab="promo"]');
  await new Promise((r) => setTimeout(r, 300));
  console.log("preview uses new layout:", await page.$eval("[data-promo-preview] section", (s) => s.className === "promo-section" && !!s.querySelector(".promo-photo")));
  console.log(errors.length ? "JS errors: " + errors.join("; ") : "no JS errors");
  await browser.close();
})();
