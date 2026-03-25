import { useEffect } from "react";

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} | ACM Applications`
      : "ACM Applications";
    return () => {
      document.title = "ACM Applications";
    };
  }, [title]);
}
