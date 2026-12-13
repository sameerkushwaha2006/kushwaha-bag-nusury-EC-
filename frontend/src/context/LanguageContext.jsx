import { createContext, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem('kbn_language') === 'en' ? 'en' : 'hi');

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('kbn_language', language);
  }, [language]);

  return (
    <LanguageContext.Provider value={{
      language, setLanguage, text: (hindi, english) => language === 'en' ? english : hindi
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
