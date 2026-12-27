if (self !== top) { document.documentElement.innerHTML = ''; throw new Error('Ramay does not run inside other pages'); }
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/ramay/sw.js').catch(() => {}));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
