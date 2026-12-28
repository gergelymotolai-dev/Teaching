/* Chromium for the test suites. The tutorial opens by itself in a browser that has never run the app, and to the app
 * every test is one, so it is skipped with its own button as soon as the page is ready. Pass { tour: true } to
 * newContext or newPage for a real first start (e2e_tutorial.js).
 * Don't write to localStorage from an init script instead: that early, a reloaded page can get the storage as it was
 * before the last edits, and tests that reopen a design fail now and then. */
const { chromium } = require('playwright');
const skip = () => addEventListener('DOMContentLoaded', () => { const b = document.querySelector('[data-tour="skip"]'); if (b) b.click(); });
async function launch(options) {
  const b = await chromium.launch(options), context = b.newContext.bind(b);
  b.newContext = async ({ tour, ...o } = {}) => { const ctx = await context(o); if (!tour) await ctx.addInitScript(skip); return ctx; };
  b.newPage = async (o) => (await b.newContext(o)).newPage();
  return b;
}
module.exports = { chromium: { launch } };
