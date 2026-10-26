
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Language = "ar" | "en";
export type Direction = "rtl" | "ltr";

interface I18nContextValue {
  language: Language;
  direction: Direction;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: (arabic: string, english: string) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  if (typeof window === "undefined") {
    return "ar";
  }

  return window.localStorage.getItem("basma-language") === "en"
    ? "en"
    : "ar";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(getInitialLanguage);

  const direction: Direction = language === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    // تحديث اللغة العامة للتطبيق
    document.documentElement.lang = language;
    document.documentElement.dir = direction;

    // حفظ اختيار اللغة
    window.localStorage.setItem("basma-language", language);
  }, [language, direction]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      direction,
      setLanguage,

      toggleLanguage: () => {
        setLanguage((current) => (current === "ar" ? "en" : "ar"));
      },

      t: (arabic: string, english: string) =>
        language === "ar" ? arabic : english,
    }),
    [language, direction]
  );

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);

  if (context === undefined) {
    throw new Error("useI18n must be used inside I18nProvider");
  }

  return context;
}
