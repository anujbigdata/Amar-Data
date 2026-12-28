let renderSeq = 0;
let renderQueue: Promise<void> = Promise.resolve();
let latestGeneration = 0;

const MAX_MERMAID_SOURCE_LENGTH = 50000;
const MAX_ERROR_LENGTH = 1000;

const FORBIDDEN_SVG_TAGS = [
  'foreignObject',
  'script',
  'iframe',
  'object',
  'embed',
  'a',
  'image',
  'feImage',
  'use',
  'animate',
  'set',
  'animateMotion',
  'animateTransform',
];

const FORBIDDEN_SVG_ATTRS = [
  'onclick',
  'onerror',
  'onload',
  'onmouseover',
  'onfocus',
  'href',
  'xlink:href',
];

function renderMermaidError(el: HTMLElement, message: string): void {
  const pre = document.createElement('pre');
  pre.className = 'text-xs text-rose-500 whitespace-pre-wrap';
  pre.textContent = `Mermaid diagram error:\n${message.slice(0, MAX_ERROR_LENGTH)}`;
  el.replaceChildren(pre);
}

function sanitizeCssUrls(cssText: string): string {
  // Strip CSS @import rules and disallow non-fragment url(...) references inside SVG styles
  return cssText
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/url\(\s*(['"]?)(?!#)[^)]*\1\s*\)/gi, 'none');
}

function sanitizeRenderedSvg(
  DOMPurify: typeof import('dompurify').default,
  svg: string
): DocumentFragment {
  const fragment = DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    RETURN_DOM_FRAGMENT: true,
    FORBID_TAGS: FORBIDDEN_SVG_TAGS,
    FORBID_ATTR: FORBIDDEN_SVG_ATTRS,
  }) as unknown as DocumentFragment;

  fragment.querySelectorAll('style').forEach((styleEl) => {
    if (styleEl.textContent) {
      styleEl.textContent = sanitizeCssUrls(styleEl.textContent);
    }
  });
  fragment.querySelectorAll<HTMLElement | SVGElement>('[style]').forEach((node) => {
    const inlineStyle = node.getAttribute('style');
    if (inlineStyle && /url\(|@import/i.test(inlineStyle)) {
      node.setAttribute('style', sanitizeCssUrls(inlineStyle));
    }
  });

  return fragment;
}

async function runMermaidRender(
  root: HTMLElement | Document,
  generation: number
): Promise<void> {
  if (typeof window === 'undefined' || generation !== latestGeneration) return;

  const isDark = document.documentElement.classList.contains('dark');
  const [{ default: mermaid }, { default: DOMPurify }] = await Promise.all([
    import('mermaid'),
    import('dompurify'),
  ]);

  if (generation !== latestGeneration) return;

  mermaid.initialize({
    startOnLoad: false,
    theme: isDark ? 'dark' : 'default',
    securityLevel: 'stricter',
    imageLabels: false,
    linkSchemes: [],
    fontFamily: 'Plus Jakarta Sans Variable, Plus Jakarta Sans, sans-serif',
    maxTextSize: MAX_MERMAID_SOURCE_LENGTH,
    maxEdges: 500,
    limits: {
      maxSourceLength: MAX_MERMAID_SOURCE_LENGTH,
      maxEdges: 500,
      maxNodes: 500,
      maxDepth: 25,
    },
    suppressErrorRendering: true,
    flowchart: { useMaxWidth: true },
    sequence: { useMaxWidth: true },
    gantt: { useMaxWidth: true },
  });

  // 1. Convert Astro/Shiki fenced ```mermaid code blocks into mermaid containers
  const codeBlocks = root.querySelectorAll<HTMLElement>(
    'pre[data-language="mermaid"], pre:has(> code.language-mermaid)'
  );

  codeBlocks.forEach((pre) => {
    const code = pre.textContent ?? '';
    const wrapper = document.createElement('div');
    wrapper.className = 'mermaid-rendered my-6';
    wrapper.setAttribute('data-mermaid-source', code);
    pre.replaceWith(wrapper);
  });

  // 2. Render any unrendered or theme-stale .mermaid-rendered containers
  const containers = root.querySelectorAll<HTMLElement>('.mermaid-rendered[data-mermaid-source]');
  for (const el of containers) {
    if (generation !== latestGeneration) return;

    const source = el.getAttribute('data-mermaid-source');
    if (!source) continue;
    if (source.length > MAX_MERMAID_SOURCE_LENGTH) {
      renderMermaidError(el, 'Diagram source is too large.');
      continue;
    }

    const id = `mermaid-svg-${++renderSeq}`;
    try {
      const { svg } = await mermaid.render(id, source);
      if (generation !== latestGeneration) return;

      const cleanFragment = sanitizeRenderedSvg(DOMPurify, svg);
      if (cleanFragment.childNodes.length === 0) {
        throw new Error('Diagram could not be rendered safely.');
      }
      el.replaceChildren(cleanFragment);
    } catch (err) {
      if (generation === latestGeneration) {
        renderMermaidError(el, err instanceof Error ? err.message : String(err));
      }
    } finally {
      document.getElementById(`d${id}`)?.remove();
    }
  }
}

export function renderMermaidDiagrams(root: HTMLElement | Document = document): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const generation = ++latestGeneration;
  renderQueue = renderQueue
    .catch(() => {})
    .then(() => runMermaidRender(root, generation));
  return renderQueue;
}
