'use strict';

// Injected in the page on each button click, so it must stay safe to run twice.
// Page content is untrusted: only ever write it back through textContent.
(() => {
  const PALETTE = [
    '#000', '#A00', '#0A0', '#A50', '#00A', '#A0A', '#0AA', '#AAA',
    '#555', '#F55', '#5F5', '#FF5', '#55F', '#F5F', '#5FF', '#FFF'
  ];

  // https://en.wikipedia.org/wiki/ANSI_escape_code#8-bit
  function color256(n) {
    if (n < 16) return PALETTE[n];
    if (n > 231) {
      const gray = (n - 232) * 10 + 8;
      return `rgb(${gray}, ${gray}, ${gray})`;
    }
    const level = v => (v ? v * 40 + 55 : 0);
    n -= 16;
    return `rgb(${level(Math.floor(n / 36))}, ${level(Math.floor(n / 6) % 6)}, ${level(n % 6)})`;
  }

  // Apply the codes of one "ESC [ ... m" sequence to the current state.
  function applyCodes(state, params) {
    const codes = params.split(';').map(Number);
    while (codes.length) {
      const code = codes.shift();
      if (code === 0) state = {};
      else if (code === 1) state.bold = true;
      else if (code === 3) state.italic = true;
      else if (code === 4) state.underline = true;
      else if (code === 8) state.hidden = true;
      else if (code === 9) state.strike = true;
      else if (code === 22) state.bold = false;
      else if (code === 23) state.italic = false;
      else if (code === 24) state.underline = false;
      else if (code === 28) state.hidden = false;
      else if (code === 29) state.strike = false;
      else if (code === 53) state.overline = true;
      else if (code === 55) state.overline = false;
      else if (code >= 30 && code <= 37) state.color = PALETTE[code - 30];
      else if (code >= 90 && code <= 97) state.color = PALETTE[code - 82];
      else if (code >= 40 && code <= 47) state.background = PALETTE[code - 40];
      else if (code >= 100 && code <= 107) state.background = PALETTE[code - 92];
      else if (code === 39) state.color = '';
      else if (code === 49) state.background = '';
      else if (code === 38 || code === 48) {
        const mode = codes.shift();
        const key = code === 38 ? 'color' : 'background';
        if (mode === 5 && codes.length >= 1) state[key] = color256(codes.shift());
        else if (mode === 2 && codes.length >= 3) state[key] = `rgb(${codes.splice(0, 3).join(', ')})`;
      }
    }
    return state;
  }

  function render(text, state) {
    const span = document.createElement('span');
    span.textContent = text;
    // The CSSOM ignores invalid values and, unlike style attributes, is not blocked by a page's CSP.
    span.style.color = state.color || '';
    span.style.backgroundColor = state.background || '';
    span.style.fontWeight = state.bold ? 'bold' : '';
    span.style.fontStyle = state.italic ? 'italic' : '';
    span.style.display = state.hidden ? 'none' : '';
    span.style.textDecoration = [
      state.underline && 'underline',
      state.strike && 'line-through',
      state.overline && 'overline'
    ].filter(Boolean).join(' ');
    return span;
  }

  const input = document.body.textContent;
  // Nothing to convert, or already converted by a previous click.
  if (!input.includes('\x1b')) return;

  const pre = document.createElement('pre');
  // Control sequences (group 1: parameters, group 2: final byte), OSC such as
  // window titles and links, other escapes, and backspaces.
  const escapes = /\x1b(?:\[([0-?]*)[ -/]*([@-~])|\][^\x07\x1b]*(?:\x07|\x1b\\)|[ -/]*[0-~])?|\x08/g;
  let state = {};
  let last = 0;
  for (const match of input.matchAll(escapes)) {
    if (match.index > last) pre.append(render(input.slice(last, match.index), state));
    if (match[2] === 'm') state = applyCodes(state, match[1]);
    last = match.index + match[0].length;
  }
  if (last < input.length) pre.append(render(input.slice(last), state));
  document.body.replaceChildren(pre);
})();
