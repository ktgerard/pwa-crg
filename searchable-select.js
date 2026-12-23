/* FIS searchable selectors: the original select remains the source of truth. */
(() => {
  'use strict';
  const controls = new Map();
  let openControl = null;
  // Ten existing 44px touch rows (including the All choice); longer labels
  // may wrap and show fewer. Keep the list scrollable on smaller viewports.
  const MAX_VISIBLE_OPTIONS = 10;
  const OPTION_MIN_HEIGHT = 44;
  const MAX_LIST_HEIGHT = MAX_VISIBLE_OPTIONS * OPTION_MIN_HEIGHT;
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  function enhance(id) {
    const select = document.getElementById(id);
    if (!select || controls.has(id)) return;
    const label = select.closest('label');
    const name = label ? label.textContent.trim() : id;
    const trigger = make('button', 'fis-select-trigger');
    trigger.type = 'button';
    trigger.id = id + 'Trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-controls', id + 'Popup');
    const valueText = make('span', 'fis-select-value');
    trigger.append(valueText, make('span', 'fis-select-caret'));
    select.before(trigger);
    // Keep the existing select ID, options and change handlers intact.
    select.hidden = true;
    if (label) {
      label.htmlFor = trigger.id;
      label.after(select);
    }
    const popup = make('div', 'fis-select-popup');
    popup.id = id + 'Popup';
    popup.hidden = true;
    const bar = make('div', 'fis-select-searchbar');
    const input = make('input', 'fis-select-search');
    input.type = 'search';
    input.placeholder = 'Search ' + name.toLowerCase() + '…';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'none');
    input.setAttribute('aria-label', 'Search ' + name);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', id + 'List');
    const clear = make('button', 'fis-select-clear', '×');
    clear.type = 'button';
    clear.tabIndex = -1;
    clear.setAttribute('aria-label', 'Clear search');
    bar.append(input, clear);
    const list = make('div', 'fis-select-list');
    list.id = id + 'List';
    list.style.maxHeight = MAX_LIST_HEIGHT + 'px';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', name + ' options');
    const empty = make('div', 'fis-select-empty', 'No matching options');
    empty.setAttribute('role', 'status');
    popup.append(bar, list, empty);
    document.body.append(popup);
    let items = [], active = -1;
    // Only the popup search text is filtered; selection changes on commit.
    function sync() {
      const selected = select.selectedOptions[0];
      valueText.textContent = selected ? selected.textContent : 'All';
      trigger.title = valueText.textContent;
      trigger.setAttribute('aria-label', name + ': ' + valueText.textContent);
      trigger.disabled = select.disabled || !select.options.length;
      if (openControl === control) draw();
    }
    function position() {
      if (popup.hidden) return;
      const r = trigger.getBoundingClientRect();
      const vv = window.visualViewport;
      const left = vv ? vv.offsetLeft : 0, top = vv ? vv.offsetTop : 0;
      const width = vv ? vv.width : window.innerWidth, height = vv ? vv.height : window.innerHeight;
      const w = Math.min(Math.max(r.width, 270), width - 16);
      const bottom = top + height;
      const below = bottom - r.bottom - 12, above = r.top - top - 12;
      popup.style.width = w + 'px';
      popup.style.left = Math.max(left + 8, Math.min(r.left, left + width - w - 8)) + 'px';
      // Existing popup chrome: 8px padding + 1px border per side, 4px gap,
      // plus the search bar, and (only when visible) the empty-results notice.
      const desiredHeight = 22 + (bar.offsetHeight || 44)
        + Math.min(MAX_LIST_HEIGHT, list.scrollHeight)
        + (empty.hidden ? 0 : 4 + empty.offsetHeight);
      // Prefer below when the list fits; otherwise use the roomier side.
      // Keep the search row usable with the iPad keyboard open, and never
      // extend beyond the visual viewport (allow overlap in tight spaces).
      const useAbove = below < desiredHeight && above > below;
      const room = Math.max(112, useAbove ? above : below);
      popup.style.maxHeight = Math.max(0, Math.min(room, height - 16)) + 'px';
      popup.style.top = Math.max(top + 8, Math.min(useAbove ? r.top - popup.offsetHeight - 4 : r.bottom + 4, bottom - popup.offsetHeight - 8)) + 'px';
    }
    function setActive(index, scroll = true) {
      active = index;
      items.forEach((item, i) => item.el.classList.toggle('is-active', i === index));
      if (items[index]) {
        input.setAttribute('aria-activedescendant', items[index].el.id);
        if (scroll) {
          const item = items[index].el;
          const box = list.getBoundingClientRect(), rect = item.getBoundingClientRect();
          if (rect.top < box.top) list.scrollTop -= box.top - rect.top;
          else if (rect.bottom > box.bottom) list.scrollTop += rect.bottom - box.bottom;
        }
      } else input.removeAttribute('aria-activedescendant');
    }
    function draw() {
      const q = input.value.trim().toLowerCase();
      const options = Array.from(select.options);
      items = [];
      list.replaceChildren();
      let matches = 0;
      for (const option of options) {
        const labelText = option.textContent;
        const isAll = option.value === '' || option.value === '__ALL__';
        const match = labelText.toLowerCase().indexOf(q);
        if (!isAll && (option.disabled || (q && match < 0))) continue;
        if (!isAll) matches++;
        const el = make('div', 'fis-select-option');
        el.id = id + 'Option' + items.length;
        el.setAttribute('role', 'option');
        el.setAttribute('aria-selected', String(option.selected));
        el.classList.toggle('is-selected', option.selected);
        // Highlight only the matched substring, using text nodes (no HTML injection).
        if (q && !isAll) {
          el.append(document.createTextNode(labelText.slice(0, match)), make('mark', '', labelText.slice(match, match + q.length)), document.createTextNode(labelText.slice(match + q.length)));
        } else el.textContent = labelText;
        el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') e.preventDefault(); });
        el.addEventListener('click', () => commit(option.value));
        list.append(el);
        items.push({el, value: option.value, isAll});
      }
      empty.hidden = matches > 0;
      clear.disabled = !input.value;
      list.scrollTop = 0;
      const first = q ? items.findIndex(item => !item.isAll) : items.findIndex(item => item.value === select.value);
      setActive(first >= 0 ? first : (!q && items.length ? 0 : -1), false);
      position();
      if (!q && first >= 0) setActive(first);
    }
    function close(focus = false) {
      if (openControl !== control) return;
      popup.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      openControl = null;
      if (focus) trigger.focus({preventScroll:true});
    }
    function open() {
      if (openControl === control) return close(true);
      if (openControl) openControl.close();
      openControl = control;
      input.value = '';
      popup.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      input.setAttribute('aria-expanded', 'true');
      draw();
      input.focus({preventScroll:true});
      position();
    }
    function commit(value) {
      const old = select.value;
      select.value = value;
      close(true);
      sync();
      if (old !== select.value) select.dispatchEvent(new Event('change', {bubbles:true}));
    }
    const control = {sync, close, position, popup, trigger};
    controls.set(id, control);
    trigger.addEventListener('click', open);
    trigger.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {e.preventDefault(); open();}
    });
    input.addEventListener('input', draw);
    clear.addEventListener('click', () => {input.value = ''; draw(); input.focus();});
    input.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length) setActive(Math.max(0, Math.min(items.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1))));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (items[active]) commit(items[active].value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      } else if (e.key === 'Tab') {
        // The popup lives in a portal; restore focus to the original tab position.
        close(true);
      }
    });
    sync();
  }
  document.addEventListener('pointerdown', e => {
    if (openControl && !openControl.popup.contains(e.target) && !openControl.trigger.contains(e.target)) openControl.close();
  });
  document.addEventListener('focusin', e => {
    if (openControl && !openControl.popup.contains(e.target) && !openControl.trigger.contains(e.target)) openControl.close();
  });
  window.addEventListener('resize', () => openControl?.position());
  window.addEventListener('scroll', () => openControl?.position(), {passive:true});
  window.visualViewport?.addEventListener('resize', () => openControl?.position());
  window.visualViewport?.addEventListener('scroll', () => openControl?.position());
  window.FISSearchSelect = {
    enhance(ids) {ids.forEach(enhance);},
    refresh() {controls.forEach(control => control.sync());}
  };
})();
