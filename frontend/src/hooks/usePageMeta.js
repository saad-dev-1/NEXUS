import { useEffect } from "react";
import { siteConfig } from "../data/siteConfig";

const DEFAULT_TITLE = `${siteConfig.brandName} - ${siteConfig.tagline} in Pakistan`;

function setMeta(selector, attr, value) {
  if (!value) return;
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

// Sets the browser tab title and description for the current page.
export default function usePageMeta(title, description) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${siteConfig.brandName}` : DEFAULT_TITLE;
    document.title = fullTitle;
    setMeta('meta[property="og:title"]', "content", fullTitle);

    if (description) {
      const short = description.length > 160 ? `${description.slice(0, 157)}...` : description;
      setMeta('meta[name="description"]', "content", short);
      setMeta('meta[property="og:description"]', "content", short);
    }
  }, [title, description]);
}
