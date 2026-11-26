import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

async function main() {
    const url = process.argv[2] ?? "http://localhost:5173/";
    const reference = process.argv[3];
    const screenshotDir = join(tmpdir(), "opencode");
    mkdirSync(screenshotDir, { recursive: true });
    const screenshotPath = join(screenshotDir, "page.png");

    const browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-gpu"],
    });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const logs = [];
    page.on("console", (message) => logs.push(`${message.type()}: ${message.text()}`));
    page.on("pageerror", (error) => logs.push(`pageerror: ${error.message}`));

    await page.goto(url, { waitUntil: "load" });
    await page.waitForTimeout(2000);

    if (reference) {
        await page.locator("#reference").fill(reference);
        await page.locator('#search-form button[type="submit"]').click();
        await page.waitForTimeout(1500);
    }

    const report = await page.evaluate(() => {
        const inspect = (selector) => {
            const element = document.querySelector(selector);
            if (!element) {
                return null;
            }
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return {
                display: style.display,
                flex: style.flex,
                borderRadius: style.borderRadius,
                rect: [rect.x, rect.y, rect.width, rect.height].map(Math.round),
            };
        };

        return {
            title: document.title,
            theme: document.documentElement.dataset.theme,
            status: document.querySelector("#status")?.textContent,
            summary: document.querySelector("#summary")?.textContent,
            alert: document.querySelector("#search-alert")?.textContent,
            form: inspect("#search-form"),
            label: inspect('label[for="reference"]'),
            controls: inspect(".search-controls"),
            input: inspect("#reference"),
            searchButton: inspect('#search-form button[type="submit"]'),
            shareButton: inspect("#share"),
            cards: document.querySelectorAll("app-card").length,
            emptyCards: document.querySelectorAll("app-card[empty]").length,
            firstCardLabel: document.querySelector("app-card")?.getAttribute("aria-label"),
        };
    });

    console.log(JSON.stringify(report, null, 2));
    console.log("--- console ---");
    console.log(logs.join("\n") || "(none)");
    await page.screenshot({ path: screenshotPath });
    console.log(`screenshot: ${screenshotPath}`);
    await browser.close();
}

await main();
