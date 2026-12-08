import { useEffect } from "react";

/** Sets the browser tab title:  useDocumentTitle("Cart")  ->  "Cart · Pickify" */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Pickify` : "Pickify";
  }, [title]);
}
