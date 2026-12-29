(() => {
  if (window.__vcOk) return;
  window.__vcOk = true;

  // Installed at document_start. Performance entries retain resource timing for
  // the document lifetime, including hydration requests that happen before the
  // user starts a capture. This is observation, not a bypass of CORS/DRM.
  const networkRecords = new Map();
  const networkFailures = [];
  function resourceType(url, initiator = '') {
    const value = `${url} ${initiator}`.toLowerCase();
    if (/\.(woff2?|ttf|otf)(\?|$)/.test(value)) return 'font';
    if (/\.(m3u8|mpd|mp4|webm|mov|m4s|ts)(\?|$)/.test(value) || /video|audio/.test(value)) return 'media';
    if (/\.(css)(\?|$)/.test(value) || initiator === 'link') return 'css';
    if (/\.(js|mjs|wasm)(\?|$)/.test(value) || /script|worker/.test(initiator)) return 'script';
    if (/\.(png|jpe?g|webp|avif|gif|svg)(\?|$)/.test(value) || /img|image/.test(initiator)) return 'image';
    return initiator || 'other';
  }
  function rememberResource(entry) {
    if (!entry?.name || entry.name.startsWith('chrome-extension:')) return;
    const previous = networkRecords.get(entry.name);
    networkRecords.set(entry.name, {
      id: previous?.id || `res_${networkRecords.size + 1}`,
      url: entry.name, method: 'GET', type: resourceType(entry.name, entry.initiatorType),
      status: null, contentType: null, headers: null,
      size: entry.transferSize || entry.encodedBodySize || 0,
      sha256: null, startedAt: Math.round(entry.startTime), finishedAt: Math.round(entry.responseEnd),
      fromCache: entry.transferSize === 0 && entry.encodedBodySize > 0,
      initiator: entry.initiatorType || 'performance', localPath: null,
      captureStatus: 'observed', reason: 'response_body_not_available_from_performance_api',
    });
  }
  function installDocumentStartRecorders() {
    performance.getEntriesByType('resource').forEach(rememberResource);
    try {
      const observer = new PerformanceObserver(list => list.getEntries().forEach(rememberResource));
      observer.observe({ type: 'resource', buffered: true });
    } catch (error) {
      networkFailures.push({ captureStatus: 'failed', reason: 'browser_security_limit', detail: error.message });
    }
  }

  installDocumentStartRecorders();

  // ─── Utilities ────────────────────────────────────────────────────────────

  function absUrl(url, base) {
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) return url;
    try { return new URL(url, base || location.href).href; } catch { return url; }
  }

  function getSelector(el) {
    if (!el || !el.tagName) return null;
    if (el.id) return '#' + el.id;
    const cls = [...(el.classList || [])].slice(0, 3).join('.');
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '');
  }

  // ─── Framework detection ──────────────────────────────────────────────────

  function detectFrameworks() {
    const fw = {
      gsap: false,
      scrollTrigger: false,
      framerMotion: false,
      lottie: false,
      threeJs: false,
      animejs: false,
      motionOne: false,
      lenis: false,
      locomotiveScroll: false,
      react: false,
      nextjs: false,
      vue: false,
      svelte: false,
      tailwind: false,
      styledComponents: false,
      emotion: false,
    };

    if (window.gsap) fw.gsap = window.gsap.version || true;
    if (window.ScrollTrigger || window.gsap?.ScrollTrigger) fw.scrollTrigger = true;
    if (
      document.querySelector('[data-framer-component-type]') ||
      document.querySelector('[class*="framer-"]') ||
      document.querySelector('[data-projection-id]') ||
      window.FramerMotion
    ) fw.framerMotion = true;
    if (window.lottie || window.LottiePlayer) fw.lottie = true;
    if (window.THREE) fw.threeJs = window.THREE.REVISION || true;
    if (window.anime) fw.animejs = true;
    if (window.Motion) fw.motionOne = true;

    // Lenis smooth scroll
    if (window.Lenis || document.documentElement.dataset.lenis !== undefined ||
        document.querySelector('[data-lenis-prevent]')) fw.lenis = true;

    // Locomotive Scroll
    if (window.LocomotiveScroll || document.querySelector('[data-scroll-container]') ||
        document.querySelector('[data-scroll]')) fw.locomotiveScroll = true;

    // React
    if (window.__REACT_DEVTOOLS_GLOBAL_HOOK__ || window.React ||
        document.querySelector('[data-reactroot]') ||
        document.querySelector('[data-reactid]') || [document.body, ...document.body.children].some(e => Object.keys(e).some(k => /^__react(Container|Fiber)/.test(k)))) fw.react = true;

    // Next.js
    if (window.__NEXT_DATA__ || window.__next_f || document.querySelector('script[src*="/_next/"]') || document.getElementById('__NEXT_DATA__') ||
        document.querySelector('#__next')) fw.nextjs = true;

    // Vue
    if (window.Vue || window.__VUE__ || document.querySelector('[data-v-app]') || window.__NUXT__) fw.vue = true;

    // Svelte
    if (document.querySelector('[class^="svelte-"]')) fw.svelte = true;

    // Tailwind — check for typical utility classes
    const temVar = (pre) => [...document.styleSheets].some(f => { try { return [...f.cssRules].slice(0, 400).some(r => r.cssText.includes(pre)); } catch { return false; } });
    const hasTailwind = temVar('--tw-');
    if (temVar('--bs-')) fw.bootstrap = true;
    if (hasTailwind) fw.tailwind = true;

    // Styled Components
    if (document.querySelector('[class*="sc-"]') ||
        document.querySelector('style[data-styled]')) fw.styledComponents = true;

    // Emotion
    if (document.querySelector('[class*="css-"]') ||
        document.querySelector('style[data-emotion]')) fw.emotion = true;

    return fw;
  }

  // ─── CSS capture ──────────────────────────────────────────────────────────

  function captureCSS() {
    const keyframes = [];
    const customProperties = {};
    const allRules = [];
    const mediaQueries = [];
    const fontFaces = [];

    // CSS custom properties from :root
    try {
      const rootStyle = getComputedStyle(document.documentElement);
      for (const prop of rootStyle) {
        if (prop.startsWith('--')) {
          customProperties[prop] = rootStyle.getPropertyValue(prop).trim();
        }
      }
    } catch {}

    // Extract breakpoints from media queries
    const breakpoints = new Set();

    const processSheet = (sheet) => {
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (!rules) return;
        for (const rule of rules) {
          if (rule instanceof CSSKeyframesRule || rule.type === 9) {
            const frames = [];
            for (const kf of rule.cssRules) {
              frames.push({ keyText: kf.keyText, css: kf.cssText });
            }
            keyframes.push({ name: rule.name, frames });
          } else if (rule instanceof CSSMediaRule) {
            const cond = rule.conditionText || '';
            // Extract pixel values for breakpoints
            const bpMatch = cond.match(/\d+px/g);
            if (bpMatch) bpMatch.forEach(bp => breakpoints.add(bp));
            mediaQueries.push({
              condition: cond,
              cssText: rule.cssText,
            });
            processSheet({ cssRules: rule.cssRules });
          } else if (rule instanceof CSSFontFaceRule) {
            fontFaces.push({ cssText: rule.cssText });
            allRules.push({ type: 'font-face', cssText: rule.cssText });
          } else if (rule.selectorText) {
            allRules.push({
              type: 'rule',
              selector: rule.selectorText,
              cssText: rule.cssText,
            });
          } else if (rule.cssRules) {
            // @supports, @container, @layer and nested grouping rules.
            processSheet({ cssRules: rule.cssRules });
          }
        }
      } catch {}
    };

    for (const sheet of document.styleSheets) {
      processSheet(sheet);
    }

    return {
      keyframes,
      customProperties,
      allRules,
      mediaQueries,
      fontFaces,
      breakpoints: [...breakpoints].sort((a, b) => parseInt(a) - parseInt(b)),
    };
  }

  // ─── Pseudo-element capture ───────────────────────────────────────────────

  function capturePseudoElements() {
    const results = [];
    const pseudos = ['::before', '::after'];

    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules || []) {
          if (!rule.selectorText) continue;
          for (const pseudo of pseudos) {
            if (rule.selectorText.includes(pseudo)) {
              const content = rule.style?.content;
              results.push({
                selector: rule.selectorText,
                pseudo,
                content: content || '',
                cssText: rule.cssText,
              });
            }
          }
        }
      } catch {}
    }
    return results;
  }

  // ─── Color palette extraction ─────────────────────────────────────────────

  function extractColorPalette() {
    const colorMap = {};
    const colorProps = ['color', 'backgroundColor', 'borderColor', 'fill', 'stroke'];

    document.querySelectorAll('*').forEach(el => {
      const cs = getComputedStyle(el);
      for (const prop of colorProps) {
        const val = cs[prop];
        if (val && val !== 'rgba(0, 0, 0, 0)' && val !== 'transparent' && val !== 'none') {
          colorMap[val] = (colorMap[val] || 0) + 1;
        }
      }
    });

    // Return top 30 most-used colors
    return Object.entries(colorMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([color, count]) => ({ color, count }));
  }

  // ─── GSAP capture ─────────────────────────────────────────────────────────

  const GSAP_SAFE_VARS = ['x','y','xPercent','yPercent','scale','scaleX','scaleY','rotation',
    'opacity','duration','delay','ease','stagger','repeat','yoyo','transformOrigin',
    'width','height','backgroundColor','color','autoAlpha','left','top','right','bottom',
    'marginTop','marginLeft','padding','borderRadius','skewX','skewY'];

  function sanitizeGSAPVars(vars) {
    if (!vars) return {};
    const safe = {};
    for (const key of GSAP_SAFE_VARS) {
      if (vars[key] !== undefined && typeof vars[key] !== 'function') safe[key] = vars[key];
    }
    return safe;
  }

  function extractGSAPTargets(tween) {
    try {
      return (tween.targets?.() || []).slice(0, 5).map(el => {
        if (!el || !el.tagName) return String(el);
        return el.id
          ? '#' + el.id
          : el.tagName.toLowerCase() + ([...el.classList].slice(0, 3).map(c => '.' + c).join(''));
      });
    } catch { return []; }
  }

  function captureGSAP() {
    if (!window.gsap) return null;
    const result = { version: window.gsap.version, defaults: {}, timelines: [], scrollTriggers: [] };

    try { result.defaults = window.gsap.defaults?.() || {}; } catch {}

    try {
      const ST = window.ScrollTrigger || window.gsap?.ScrollTrigger;
      if (ST?.getAll) {
        result.scrollTriggers = ST.getAll().map(t => ({
          trigger: getSelector(t.trigger),
          start: t.vars?.start || t.start,
          end: t.vars?.end || t.end,
          scrub: t.vars?.scrub,
          pin: !!t.vars?.pin,
          markers: !!t.vars?.markers,
          animation: t.animation ? {
            targets: extractGSAPTargets(t.animation),
            duration: t.animation.duration?.(),
            vars: sanitizeGSAPVars(t.animation.vars),
          } : null,
        }));
      }
    } catch {}

    try {
      const gt = window.gsap.globalTimeline;
      if (gt) {
        result.timelines.push({
          type: 'global',
          duration: gt.duration?.(),
          children: gt.getChildren?.(false, true, false)?.slice(0, 50).map(t => ({
            targets: extractGSAPTargets(t),
            duration: t.duration?.(),
            delay: t.delay?.(),
            vars: sanitizeGSAPVars(t.vars),
          })) || [],
        });
      }
    } catch {}

    return result;
  }

  // ─── Framer Motion capture ────────────────────────────────────────────────

  function captureFramerMotion() {
    const results = [];
    const nodes = document.querySelectorAll(
      '[data-framer-component-type],[class*="framer-"],[data-projection-id],[data-motion-id]'
    );

    nodes.forEach(el => {
      const data = { selector: getSelector(el), tag: el.tagName.toLowerCase() };

      const framerAttrs = {};
      for (const attr of el.attributes) {
        if (attr.name.startsWith('data-framer-') || attr.name.startsWith('data-projection')) {
          framerAttrs[attr.name] = attr.value;
        }
      }
      if (Object.keys(framerAttrs).length) data.framerAttributes = framerAttrs;

      // Extract from React Fiber
      const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber') || k.startsWith('__reactInternals'));
      if (fiberKey) {
        try {
          let node = el[fiberKey];
          let depth = 0;
          while (node && depth < 25) {
            const props = node.memoizedProps || node.pendingProps;
            if (props) {
              for (const key of ['initial','animate','exit','transition','whileHover','whileTap','whileInView','viewport','variants','style']) {
                if (props[key] !== undefined) data[key] = props[key];
              }
              if (data.animate !== undefined) break;
            }
            node = node.return;
            depth++;
          }
        } catch {}
      }

      if (Object.keys(data).length > 2) results.push(data);
    });

    return results;
  }

  // ─── Lottie capture ───────────────────────────────────────────────────────

  function captureLottie() {
    const results = [];

    if (window.lottie?._instances) {
      try {
        window.lottie._instances.forEach((inst, i) => {
          results.push({
            index: i,
            loop: inst.loop,
            autoplay: inst.autoplay,
            currentFrame: inst.currentFrame,
            totalFrames: inst.totalFrames,
            animationData: inst.animationData ? JSON.stringify(inst.animationData) : null,
            container: inst.wrapper ? getSelector(inst.wrapper) : null,
          });
        });
      } catch {}
    }

    document.querySelectorAll('lottie-player, dotlottie-player, [data-lottie]').forEach((el, i) => {
      results.push({
        index: i,
        src: el.getAttribute('src'),
        loop: el.hasAttribute('loop'),
        autoplay: el.hasAttribute('autoplay'),
        speed: el.getAttribute('speed') || 1,
        tag: el.tagName.toLowerCase(),
      });
    });

    return results;
  }

  // ─── Three.js capture ─────────────────────────────────────────────────────

  function captureThreeJS() {
    if (!window.THREE) return null;
    const scenes = [];
    document.querySelectorAll('canvas').forEach((canvas, i) => {
      const gl = canvas.getContext('webgl') || canvas.getContext('webgl2');
      if (gl) {
        let snapshot = null;
        try { snapshot = canvas.toDataURL('image/jpeg', 0.6); } catch {}
        scenes.push({
          canvasIndex: i,
          width: canvas.width,
          height: canvas.height,
          hasWebGL: true,
          snapshot,
        });
      }
    });
    return { version: window.THREE.REVISION, scenes };
  }

  // ─── Lenis / Locomotive Scroll capture ───────────────────────────────────

  function captureScrollLibraries() {
    const result = { lenis: null, locomotiveScroll: null };

    if (window.Lenis) {
      try {
        const lenisInstance = window.__lenis || window.lenis;
        if (lenisInstance) {
          result.lenis = {
            duration: lenisInstance.options?.duration,
            easing: lenisInstance.options?.easing?.toString().substring(0, 100),
            smooth: lenisInstance.options?.smooth,
            direction: lenisInstance.options?.direction,
            gestureDirection: lenisInstance.options?.gestureDirection,
          };
        } else {
          result.lenis = { detected: true };
        }
      } catch { result.lenis = { detected: true }; }
    }

    if (window.LocomotiveScroll) {
      try {
        result.locomotiveScroll = {
          detected: true,
          containers: document.querySelectorAll('[data-scroll-container]').length,
        };
      } catch {}
    }

    return result;
  }

  // ─── DOM deep capture ─────────────────────────────────────────────────────

  const CRITICAL_STYLES = [
    'display','position','flexDirection','flexWrap','alignItems','justifyContent',
    'gridTemplateColumns','gridTemplateRows','gridColumn','gridRow','gap','columnGap','rowGap',
    'width','height','minWidth','maxWidth','minHeight','maxHeight',
    'margin','marginTop','marginRight','marginBottom','marginLeft',
    'padding','paddingTop','paddingRight','paddingBottom','paddingLeft',
    'fontSize','fontFamily','fontWeight','lineHeight','letterSpacing','textAlign',
    'color','textTransform','textDecoration','whiteSpace',
    'backgroundColor','backgroundImage','backgroundSize','backgroundPosition',
    'backgroundRepeat','backgroundAttachment','backgroundClip',
    'borderRadius','border','borderTop','borderRight','borderBottom','borderLeft',
    'boxShadow','outline','outlineOffset',
    'opacity','transform','transformOrigin','transition','animation','animationName',
    'overflow','overflowX','overflowY','zIndex','top','left','right','bottom',
    'objectFit','objectPosition','cursor','pointerEvents','userSelect',
    'backdropFilter','filter','mixBlendMode','isolation',
    'aspectRatio','content','visibility','clipPath','mask',
  ];

  const SKIP_TAGS = new Set(['script','noscript','style','head','meta','link','base','title']);

  function captureElement(el, budget) {
    if (performance.now() > budget.deadline || budget.nodes >= budget.maxNodes || budget.bytes >= budget.maxBytes) {
      budget.omitted++;
      return { omitted: true, reason: 'budget_exceeded', nodeCountSkipped: 1 };
    }
    if (el.nodeType === Node.TEXT_NODE) {
      const text = el.textContent || '';
      budget.bytes += text.length;
      return { nodeType: 'text', text };
    }
    if (el.nodeType === Node.COMMENT_NODE) return { nodeType: 'comment', text: el.textContent || '' };
    if (el.nodeType !== Node.ELEMENT_NODE) return null;
    budget.nodes++;
    const tag = el.tagName.toLowerCase();
    if (SKIP_TAGS.has(tag)) return null;

    const computed = getComputedStyle(el);
    const rect = el.getBoundingClientRect();

    const node = {
      tag,
      id: el.id || null,
      classes: [...el.classList].join(' ') || null,
      attrs: {},
      styles: {},
      rect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y + window.scrollY),
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      },
      children: [],
    };

    // Preserve every attribute. URL-bearing attributes are resolved so the
    // asset graph can map them to local paths later.
    for (const attr of el.attributes) {
      const isUrl = /^(src|href|poster|action|formaction|data-src|data-bg)$/i.test(attr.name);
      node.attrs[attr.name] = isUrl ? absUrl(attr.value) : attr.value;
      budget.bytes += attr.name.length + attr.value.length;
    }

    // Computed styles (skip default values to reduce noise)
    const SKIP_VALUES = new Set(['none','normal','auto','0px','rgba(0, 0, 0, 0)','transparent','visible','static','inline','start','nowrap','separate','scroll','clip','flat','ease','1','0']);
    for (const prop of CRITICAL_STYLES) {
      const val = computed[prop];
      if (val && !SKIP_VALUES.has(val)) node.styles[prop] = val;
    }

    // Special element types
    if (tag === 'img') {
      node.imageUrl = node.attrs.src || null;
      node.imageAlt = node.attrs.alt || '';
      node.srcset = node.attrs.srcset || null;
      node.loading = node.attrs.loading || null;
      node.aspectRatio = rect.width && rect.height
        ? +(rect.width / rect.height).toFixed(3) : null;
      node.isVisible = rect.width > 0 && rect.height > 0;
    }

    if (tag === 'video') {
      node.src = absUrl(el.src || el.currentSrc);
      node.poster = el.poster ? absUrl(el.poster) : null;
      node.autoplay = el.autoplay;
      node.loop = el.loop;
      node.muted = el.muted;
    }

    if (['input', 'textarea', 'select', 'option'].includes(tag)) {
      node.formState = {
        value: el.type === 'password' ? '[REDACTED]' : el.value,
        checked: !!el.checked,
        selectedIndex: tag === 'select' ? el.selectedIndex : undefined,
        disabled: !!el.disabled,
      };
    }
    if (el.scrollTop || el.scrollLeft) node.scroll = { top: el.scrollTop, left: el.scrollLeft };
    if (document.activeElement === el) node.focused = true;

    if (tag === 'svg') {
      node.svgContent = el.outerHTML;
      node.viewBox = el.getAttribute('viewBox');
    }

    if (tag === 'canvas') {
      node.isCanvas = true;
      let snapshot = null;
      try { snapshot = el.toDataURL('image/jpeg', 0.6); } catch {}
      node.snapshot = snapshot;
    }

    if (el.hasAttribute('data-lottie') || tag === 'lottie-player') {
      node.isLottie = true;
      node.lottieSrc = el.getAttribute('src');
    }

    // Shadow DOM
    if (el.shadowRoot) {
      node.shadowDOM = {
        mode: el.shadowRoot.mode,
        adoptedStyleSheets: [...(el.shadowRoot.adoptedStyleSheets || [])].map(sheet => {
          try { return [...sheet.cssRules].map(rule => rule.cssText).join('\n'); }
          catch { return null; }
        }),
        children: [...el.shadowRoot.childNodes].map(child => captureElement(child, budget)).filter(Boolean),
      };
    }
    if (tag === 'slot') {
      node.assignedNodes = el.assignedNodes({ flatten: true }).map(assigned =>
        assigned.nodeType === Node.TEXT_NODE ? { nodeType: 'text', text: assigned.textContent || '' } :
          { selector: getSelector(assigned), tag: assigned.tagName?.toLowerCase() || null }
      );
    }

    // Preserve mixed text/element ordering instead of leaf text only.
    for (const child of el.childNodes) {
      const childNode = captureElement(child, budget);
      if (childNode) node.children.push(childNode);
    }

    budget.bytes += tag.length + JSON.stringify(node.styles).length;

    return node;
  }

  // ─── Assets capture ───────────────────────────────────────────────────────

  function captureAssets() {
    const assets = { fonts: [], images: [], svgs: [], videos: [], canvases: [] };
    const imageUrls = new Set();

    // Fonts from FontFace API
    try {
      if (document.fonts) {
        document.fonts.forEach(font => {
          assets.fonts.push({
            family: font.family,
            weight: font.weight,
            style: font.style,
            status: font.status,
            source: 'FontFaceSet',
          });
        });
      }
    } catch {}

    // Fonts from @font-face rules
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules || []) {
          if (rule instanceof CSSFontFaceRule) {
            const src = rule.style.getPropertyValue('src');
            const urls = (src.match(/url\(['"]?([^'")\s]+)['"]?\)/g) || []).map(u => {
              const m = u.match(/url\(['"]?([^'")\s]+)['"]?\)/);
              return m ? absUrl(m[1]) : null;
            }).filter(Boolean);
            assets.fonts.push({
              family: rule.style.getPropertyValue('font-family').replace(/['"]/g, ''),
              weight: rule.style.getPropertyValue('font-weight'),
              style: rule.style.getPropertyValue('font-style'),
              display: rule.style.getPropertyValue('font-display'),
              urls,
              source: 'font-face',
            });
          }
        }
      } catch {}
    }

    // Google Fonts / Adobe Fonts links
    document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
      const href = link.href || '';
      if (href.includes('fonts.googleapis.com') || href.includes('fonts.adobe.com') ||
          href.includes('use.typekit.net')) {
        assets.fonts.push({ type: 'external-link', url: href });
      }
    });

    // <img> elements (including srcset + picture/source)
    document.querySelectorAll('img').forEach(img => {
      const url = absUrl(img.src || img.dataset.src || img.dataset.bg || '');
      if (!url || imageUrls.has(url)) return;
      imageUrls.add(url);
      const rect = img.getBoundingClientRect();
      assets.images.push({
        url,
        alt: img.alt || '',
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        srcset: img.srcset || null,
        loading: img.loading || null,
        type: 'img',
      });
    });

    // <picture><source> elements
    document.querySelectorAll('picture source').forEach(src => {
      const srcset = src.srcset;
      if (srcset) {
        srcset.split(',').forEach(part => {
          const url = absUrl(part.trim().split(/\s+/)[0]);
          if (url && !imageUrls.has(url)) {
            imageUrls.add(url);
            assets.images.push({ url, type: 'picture-source', media: src.media || null });
          }
        });
      }
    });

    // Background images (only from elements that actually have one)
    document.querySelectorAll('[style*="background"]').forEach(el => {
      const bg = getComputedStyle(el).backgroundImage;
      if (bg && bg !== 'none') {
        const m = bg.match(/url\(['"]?([^'")\s]+)['"]?\)/);
        if (m && !m[1].startsWith('data:')) {
          const url = absUrl(m[1]);
          if (!imageUrls.has(url)) {
            imageUrls.add(url);
            assets.images.push({ url, type: 'background', element: getSelector(el) });
          }
        }
      }
    });

    // Also scan CSS rules for background-image
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules || []) {
          const bg = rule.style?.backgroundImage || rule.style?.getPropertyValue?.('background-image') || '';
          if (bg && bg !== 'none') {
            const m = bg.match(/url\(['"]?([^'")\s]+)['"]?\)/g) || [];
            m.forEach(u => {
              const match = u.match(/url\(['"]?([^'")\s]+)['"]?\)/);
              if (match && !match[1].startsWith('data:')) {
                const url = absUrl(match[1]);
                if (!imageUrls.has(url)) {
                  imageUrls.add(url);
                  assets.images.push({ url, type: 'css-background', selector: rule.selectorText });
                }
              }
            });
          }
        }
      } catch {}
    }

    // Inline SVGs
    document.querySelectorAll('svg').forEach((svg, i) => {
      const rect = svg.getBoundingClientRect();
      assets.svgs.push({
        index: i,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        content: svg.outerHTML,
        viewBox: svg.getAttribute('viewBox'),
        id: svg.id || null,
        classes: [...svg.classList].join(' ') || null,
      });
    });

    // Videos
    document.querySelectorAll('video, video source').forEach(v => {
      const src = absUrl(v.src || v.currentSrc || v.getAttribute('src') || '');
      if (src) {
        assets.videos.push({
          src,
          type: v.getAttribute('type') || null,
          poster: v.poster ? absUrl(v.poster) : null,
          autoplay: v.autoplay,
          loop: v.loop,
          muted: v.muted,
          tag: v.tagName.toLowerCase(),
        });
      }
    });

    // Canvas snapshots
    document.querySelectorAll('canvas').forEach((c, i) => {
      const rect = c.getBoundingClientRect();
      let snapshot = null;
      try { snapshot = c.toDataURL('image/jpeg', 0.7); } catch {}
      assets.canvases.push({
        index: i,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        snapshot,
      });
    });

    return assets;
  }

  // ─── Layout capture ───────────────────────────────────────────────────────

  function captureLayout() {
    const body = document.body;
    const html = document.documentElement;
    const bodyCS = getComputedStyle(body);
    const htmlCS = getComputedStyle(html);

    // Detect max-width container
    let maxContainer = null;
    const divs = document.querySelectorAll('div, section, main, article');
    for (const el of divs) {
      const cs = getComputedStyle(el);
      if (cs.maxWidth && cs.maxWidth !== 'none' && cs.maxWidth !== '100%') {
        maxContainer = { selector: getSelector(el), maxWidth: cs.maxWidth };
        break;
      }
    }

    return {
      url: location.href,
      title: document.title,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      pageSize: {
        width: Math.max(body.scrollWidth, html.scrollWidth),
        height: Math.max(body.scrollHeight, html.scrollHeight),
      },
      scrollY: window.scrollY,
      devicePixelRatio: window.devicePixelRatio,
      bodyBg: bodyCS.backgroundColor,
      htmlBg: htmlCS.backgroundColor,
      bodyFont: bodyCS.fontFamily,
      maxContainer,
      metaDescription: document.querySelector('meta[name="description"]')?.content || '',
      metaViewport: document.querySelector('meta[name="viewport"]')?.content || '',
      ogImage: document.querySelector('meta[property="og:image"]')?.content || '',
      lang: html.lang || 'en',
      favicon: document.querySelector('link[rel="icon"],link[rel="shortcut icon"]')?.href || '',
      charset: document.characterSet || 'UTF-8',
    };
  }

  // ─── Typography analysis ──────────────────────────────────────────────────

  function captureTypography() {
    const families = {};
    const headings = {};

    // Heading styles
    for (const tag of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
      const el = document.querySelector(tag);
      if (el) {
        const cs = getComputedStyle(el);
        headings[tag] = {
          fontSize: cs.fontSize,
          fontWeight: cs.fontWeight,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          fontFamily: cs.fontFamily,
          color: cs.color,
        };
      }
    }

    // Body text
    const bodyEl = document.querySelector('p, [class*="body"], [class*="text"]');
    const bodyCS = bodyEl ? getComputedStyle(bodyEl) : getComputedStyle(document.body);
    const bodyType = {
      fontSize: bodyCS.fontSize,
      fontWeight: bodyCS.fontWeight,
      lineHeight: bodyCS.lineHeight,
      fontFamily: bodyCS.fontFamily,
      color: bodyCS.color,
    };

    // Count font families
    document.querySelectorAll('*').forEach(el => {
      const ff = getComputedStyle(el).fontFamily;
      if (ff) families[ff] = (families[ff] || 0) + 1;
    });

    const topFamilies = Object.entries(families)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([family]) => family);

    return { headings, body: bodyType, topFamilies };
  }

  // ─── Grid / spacing analysis ──────────────────────────────────────────────

  function captureGridSystem() {
    const grids = [];
    const flexContainers = [];

    document.querySelectorAll('*').forEach(el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'grid' && cs.gridTemplateColumns !== 'none') {
        const rect = el.getBoundingClientRect();
        if (rect.width > 100) {
          grids.push({
            selector: getSelector(el),
            gridTemplateColumns: cs.gridTemplateColumns,
            gridTemplateRows: cs.gridTemplateRows,
            gap: cs.gap,
            width: Math.round(rect.width),
          });
        }
      }
      if (cs.display === 'flex' && el.children.length > 1) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 200) {
          flexContainers.push({
            selector: getSelector(el),
            flexDirection: cs.flexDirection,
            flexWrap: cs.flexWrap,
            alignItems: cs.alignItems,
            justifyContent: cs.justifyContent,
            gap: cs.gap,
          });
        }
      }
    });

    return {
      grids: grids.slice(0, 20),
      flexContainers: flexContainers.slice(0, 30),
    };
  }

  // ─── Reconstruction plan ──────────────────────────────────────────────────

  function buildReconstructionPlan(layout, frameworks, typography, gridSystem, colorPalette, css) {
    // Detect named sections
    const sectionSelectors = [
      'section', 'header', 'footer', 'nav', 'main',
      '[class*="hero"]','[class*="feature"]','[class*="pricing"]',
      '[class*="testimonial"]','[class*="cta"]','[class*="faq"]',
      '[class*="banner"]','[class*="about"]','[class*="contact"]',
    ];

    const sections = [];
    for (const sel of sectionSelectors) {
      document.querySelectorAll(sel).forEach((el, i) => {
        const rect = el.getBoundingClientRect();
        if (rect.height < 20) return;
        sections.push({
          type: el.tagName.toLowerCase(),
          selector: getSelector(el),
          classes: [...el.classList].join(' ') || null,
          rect: {
            x: Math.round(rect.x),
            y: Math.round(rect.y + window.scrollY),
            w: Math.round(rect.width),
            h: Math.round(rect.height),
          },
          hasAnimation: !!el.style.animation || !!el.style.transition ||
            el.dataset.gsap !== undefined || el.dataset.motionId !== undefined,
        });
      });
    }

    // Deduplicate sections by rect
    const unique = [];
    const seen = new Set();
    for (const s of sections) {
      const key = `${s.rect.y}-${s.rect.h}`;
      if (!seen.has(key)) { seen.add(key); unique.push(s); }
    }

    const stack = {
      base: frameworks.nextjs ? 'Next.js' : frameworks.react ? 'React' : frameworks.vue ? 'Vue' : frameworks.svelte ? 'Svelte' : 'HTML',
      styling: frameworks.tailwind ? 'Tailwind CSS' : frameworks.styledComponents ? 'Styled Components' : frameworks.emotion ? 'Emotion' : frameworks.bootstrap ? 'Bootstrap' : 'CSS',
      animations: Object.entries(frameworks)
        .filter(([k, v]) => v && ['gsap','scrollTrigger','framerMotion','lottie','threeJs','motionOne','lenis','locomotiveScroll'].includes(k))
        .map(([k]) => k),
    };

    return {
      suggestedStack: stack,
      pageStructure: unique.slice(0, 30),
      typography,
      colorPalette,
      gridSystem,
      breakpoints: css.breakpoints,
      responsive: css.breakpoints.length > 0,
      totalSections: unique.length,
      viewportOriginal: layout.viewport,
      pageSizeOriginal: layout.pageSize,
      bodyBackground: layout.bodyBg,
      maxContainer: layout.maxContainer,
      dependencies: {
        required: [
          ...(frameworks.gsap ? ['gsap'] : []),
          ...(frameworks.scrollTrigger ? ['gsap/ScrollTrigger'] : []),
          ...(frameworks.framerMotion ? ['framer-motion'] : []),
          ...(frameworks.lottie ? ['lottie-react'] : []),
          ...(frameworks.threeJs ? ['three'] : []),
          ...(frameworks.lenis ? ['@studio-freight/lenis'] : []),
          ...(stack.styling === 'Styled Components' ? ['styled-components'] : []),
          ...(stack.styling === 'Emotion' ? ['@emotion/react'] : []),
        ],
      },
    };
  }

  // ─── Entry point ──────────────────────────────────────────────────────────

  function mergeFrameworks(local, runtime) {
    if (!runtime?.frameworks) return local;
    return { ...local, ...Object.fromEntries(Object.entries(runtime.frameworks).filter(([, v]) => !!v)) };
  }

  function mergeAnimations(local, runtime) {
    if (!runtime?.animations) return local;
    const ra = runtime.animations;
    return {
      gsap: ra.gsap || local.gsap,
      framerMotion: local.framerMotion,
      lottie: ra.lottie?.length ? ra.lottie : local.lottie,
      threeJs: ra.threeJs || local.threeJs,
      scrollLibraries: local.scrollLibraries,
    };
  }

  function runCapture(pageRuntime, sessionId = null, checkpoint = null) {
    const layout = captureLayout();
    const localFW = detectFrameworks();
    const frameworks = mergeFrameworks(localFW, pageRuntime);
    const css = captureCSS();
    const colorPalette = extractColorPalette();
    const pseudoElements = capturePseudoElements();
    const typography = captureTypography();
    const gridSystem = captureGridSystem();
    const localAnimations = {
      gsap: captureGSAP(),
      framerMotion: captureFramerMotion(),
      lottie: captureLottie(),
      threeJs: captureThreeJS(),
      scrollLibraries: captureScrollLibraries(),
    };
    const animations = mergeAnimations(localAnimations, pageRuntime);
    const assets = captureAssets();
    const domBudget = { maxNodes: 12_000, maxBytes: 9 * 1024 * 1024, deadline: performance.now() + 15_000, nodes: 0, bytes: 0, omitted: 0 };
    const dom = captureElement(document.body, domBudget);
    const reconstructionPlan = buildReconstructionPlan(layout, frameworks, typography, gridSystem, colorPalette, css);

    return {
      meta: {
        capturedAt: new Date().toISOString(),
        url: layout.url,
        title: layout.title,
        tool: 'VibeCloner',
      },
      layout,
      frameworks,
      css,
      colorPalette,
      pseudoElements,
      typography,
      gridSystem,
      animations,
      assets,
      dom,
      domBudget: { maxNodes: domBudget.maxNodes, maxBytes: domBudget.maxBytes, capturedNodes: domBudget.nodes, capturedBytes: domBudget.bytes, omittedNodes: domBudget.omitted },
      network: {
        sessionId,
        requests: [...networkRecords.values()],
        failures: [...networkFailures],
      },
      checkpoint,
      reconstructionPlan,
    };
  }

  window.__vc = { ler: runCapture, links(origin) {
      const navLinks = new Set();
      const bodyLinks = new Set();
      const SKIP_EXT = /\.(pdf|zip|rar|7z|tar|gz|jpg|jpeg|png|gif|svg|webp|avif|ico|mp4|mp3|wav|ogg|doc|docx|xls|xlsx|ppt|pptx|exe|dmg|iso|css|js|mjs|woff2?|ttf|otf|eot|map|json|xml|rss|atom)$/i;

      document.querySelectorAll('a[href]').forEach(a => {
        try {
          const href = a.href;
          if (!href || /^(mailto:|tel:|javascript:|data:|blob:|#)/i.test(href)) return;
          const u = new URL(href, location.href);
          if (u.origin !== origin) return;
          if (SKIP_EXT.test(u.pathname)) return;
          u.hash = '';
          const url = u.href;
          const inNav = !!a.closest('nav, header, footer, [role="navigation"], [role="banner"], [role="contentinfo"]');
          if (inNav) navLinks.add(url); else bodyLinks.add(url);
        } catch {}
      });

      const nav = [...navLinks];
      const body = [...bodyLinks].filter(u => !navLinks.has(u));
      nav.sort((a, b) => new URL(a).pathname.split('/').length - new URL(b).pathname.split('/').length);
      body.sort((a, b) => new URL(a).pathname.split('/').length - new URL(b).pathname.split('/').length);
      return [...nav, ...body];
  } };
})();
