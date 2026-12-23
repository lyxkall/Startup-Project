const FONTS = {
  sans: 'system-ui,"Segoe UI",Roboto,sans-serif', serif: 'Georgia,"Times New Roman",serif',
  mono: '"Courier New",ui-monospace,monospace', rounded: '"Nunito","Trebuchet MS",system-ui,sans-serif',
  condensed: '"Arial Narrow","Roboto Condensed",system-ui,sans-serif',
};

/** Applies one overlay's style (theme plus overrides) to an element. */
export function applyStyle(el, style) {
  for (const c of [...el.classList]) if (c.startsWith('t-')) el.classList.remove(c);
  el.classList.add(`t-${style.theme}`);
  const vars = {
    '--accent': style.accent, '--text': style.text, '--panel': style.panel, '--font': FONTS[style.font],
    '--size': `${style.fontSize}px`, '--opacity': `${style.opacity}%`,
    '--radius': style.radius < 0 ? '' : `${style.radius}px`,
  };
  for (const [k, v] of Object.entries(vars)) {
    if (v) el.style.setProperty(k, v); else el.style.removeProperty(k);
  }
  el.classList.toggle('noborder', !style.border);
}

export function connect(id, onMessage) {
  let delay = 1000;
  const open = () => {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?id=${encodeURIComponent(id)}`);
    ws.onopen = () => { delay = 1000; };
    ws.onmessage = (e) => onMessage(JSON.parse(e.data));
    ws.onclose = (e) => {
      if (e.code === 4004) return;
      setTimeout(open, delay);
      delay = Math.min(delay * 2, 15000);
    };
  };
  open();
}

/** Element builder. Text always goes through textContent, never innerHTML. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k in el && k !== 'list') el[k] = v; else el.setAttribute(k, v);
  }
  el.append(...kids.filter((k) => k !== null && k !== false && k !== undefined));
  return el;
}
