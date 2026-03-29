import { translateKoreanUiText } from "./ko";

const TEXT_SKIP_SELECTOR = [
  "script",
  "style",
  "textarea",
  "pre",
  "code",
  "kbd",
  "samp",
  "[contenteditable='true']",
  ".cm-editor",
  ".cm-content",
  ".paperclip-mdxeditor-content",
  ".mermaid",
  "[data-no-translate='true']",
].join(", ");

const ATTRIBUTE_NAMES = ["placeholder", "title", "aria-label"] as const;

function shouldSkipTextNode(node: Text): boolean {
  const parent = node.parentElement;
  if (!parent) return true;
  if (parent.closest(TEXT_SKIP_SELECTOR)) return true;
  if (parent instanceof HTMLInputElement || parent instanceof HTMLTextAreaElement) return true;
  return false;
}

function translateTextNode(node: Text) {
  if (shouldSkipTextNode(node)) return;
  const original = node.textContent ?? "";
  const translated = translateKoreanUiText(original);
  if (translated !== original) {
    node.textContent = translated;
  }
}

function shouldTranslateAttribute(el: Element, attr: string): boolean {
  if (el.closest(TEXT_SKIP_SELECTOR)) return false;
  if (attr === "placeholder" && !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
    return false;
  }
  return true;
}

function translateElementAttributes(el: Element) {
  for (const attr of ATTRIBUTE_NAMES) {
    if (!shouldTranslateAttribute(el, attr)) continue;
    const value = el.getAttribute(attr);
    if (!value) continue;
    const translated = translateKoreanUiText(value);
    if (translated !== value) {
      el.setAttribute(attr, translated);
    }
  }
}

function translateSubtree(root: ParentNode) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    translateTextNode(current as Text);
    current = walker.nextNode();
  }

  if (root instanceof Element) {
    translateElementAttributes(root);
  }
  const elements = root.querySelectorAll?.("*") ?? [];
  for (const el of elements) {
    translateElementAttributes(el);
  }

  if (document.title) {
    document.title = translateKoreanUiText(document.title);
  }
}

export function installDomKoreanTranslator() {
  document.documentElement.lang = "ko";
  translateSubtree(document.body);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "characterData") {
        translateTextNode(mutation.target as Text);
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          translateTextNode(node as Text);
          continue;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          translateSubtree(node as Element);
        }
      }
      if (mutation.type === "attributes" && mutation.target instanceof Element) {
        translateElementAttributes(mutation.target);
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRIBUTE_NAMES],
  });

  return () => observer.disconnect();
}
