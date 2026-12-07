import { useEffect } from "react";

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title
      ? `${title} | AVENOUR`
      : "AVENOUR | Your Life. Your Body. Your Digital Twin.";
  }, [title]);
}
