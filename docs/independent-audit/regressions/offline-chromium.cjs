const { chromium } = require('playwright');
const launch = chromium.launch.bind(chromium);
chromium.launch = async (options) => {
  const browser = await launch({ executablePath: process.env.HOMYA_CHROMIUM || '/usr/bin/chromium', ...options });
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await newContext({ ...options, serviceWorkers: 'block' });
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      return ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ? route.continue() : route.abort();
    });
    await context.routeWebSocket('**/*', (route) => route.close());
    return context;
  };
  return browser;
};
