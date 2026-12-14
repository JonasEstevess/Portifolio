import { useEffect } from "react";
import { SITE_URL } from "@/data/contact";

const BASE_TITLE = "Jonas Esteves";

const setMeta = (selector: string, attribute: "content" | "href", value: string) => {
  const element = document.head.querySelector(selector);
  if (!element) return null;
  const previous = element.getAttribute(attribute);
  element.setAttribute(attribute, value);
  return () => {
    if (previous !== null) element.setAttribute(attribute, previous);
  };
};

/**
 * Per-route title, description and canonical URL, restored on unmount.
 * Without it every route declared the hub as its canonical page, which tells
 * search engines that /landing, /3d and /2d are duplicates of the hub.
 */
export const usePageTitle = (title?: string, description?: string) => {
  useEffect(() => {
    const previous = document.title;
    if (title) document.title = `${title} · ${BASE_TITLE}`;
    const url = `${SITE_URL}${window.location.pathname === "/" ? "/" : window.location.pathname}`;
    const restore = [
      setMeta('link[rel="canonical"]', "href", url),
      setMeta('meta[property="og:url"]', "content", url),
      ...(description
        ? [
            setMeta('meta[name="description"]', "content", description),
            setMeta('meta[property="og:description"]', "content", description),
            setMeta('meta[name="twitter:description"]', "content", description),
          ]
        : []),
    ];
    return () => {
      document.title = previous;
      restore.forEach((undo) => undo?.());
    };
  }, [title, description]);
};
