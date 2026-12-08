// The shared localization module is loaded before the app by index.html.
export const applyLanguage = (language='de') => window.SetwrightI18n.applyLanguage(language);
export const currentLocale = () => window.SetwrightI18n.currentLocale();

