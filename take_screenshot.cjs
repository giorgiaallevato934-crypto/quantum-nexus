const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'screenshot_home.png', fullPage: false });

  // Click game mode button (游戏模式)
  const gameBtn = await page.locator('button:has-text("游戏模式")');
  if (await gameBtn.count() > 0) {
    await gameBtn.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'screenshot_game.png', fullPage: false });
  }

  await browser.close();
})();
