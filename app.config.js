/** Settings live in app.json. This only adds the web address path when building for GitHub Pages. */
module.exports = ({ config }) => (process.env.WEB_PATH ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEB_PATH } } : config);
