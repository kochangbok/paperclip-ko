import { useEffect, type ReactNode } from "react";
import { installDomKoreanTranslator } from "./domTranslator";

export function KoreanUiProvider({ children }: { children: ReactNode }) {
  useEffect(() => installDomKoreanTranslator(), []);
  return <>{children}</>;
}
