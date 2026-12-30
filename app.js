const STORAGE_KEY = 'shopping-list-v1';
const MAX_QTY = 99;
const SWIPE_START = 10;       // px antes de decidir si el gesto es horizontal
const SWIPE_COMMIT = 0.3;     // fracción del ancho que confirma la acción

const $ = (id) => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Datos ----------

// list:  [{ id, name, qty, checked }]  checked = comprado
// saved: [{ id, name, qty, checked }]  checked = elegido para la próxima lista
const state = load();
let view = 'home'; // 'home' | 'list' | 'saved'

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(data?.list) && Array.isArray(data?.saved)) return data;
  } catch { /* datos ilegibles: empezar vacío */ }
  return { list: [], saved: [] };
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast('No se pudo guardar en el teléfono');
  }
}

function newItem(name, qty) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return { id, name, qty, checked: false };
}

const clampQty = (qty) => Math.min(MAX_QTY, Math.max(1, qty));
const sameName = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'accent' }) === 0;
const isSaved = (name) => state.saved.some((item) => sameName(item.name, name));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function cleanName(text) {
  const name = text.trim().replace(/\s+/g, ' ');
  return name.charAt(0).toLocaleUpperCase('es') + name.slice(1);
}

// ---------- Pantallas ----------

function show(next) {
  view = next;
  hideToast();
  resetComposer();
  $('view-home').hidden = view !== 'home';
  $('view-items').hidden = view === 'home';
  $('view-items').classList.toggle('has-footer', view === 'saved');
  render();
  $('scroller').scrollTop = 0;
}

function render() {
  if (view === 'home') renderHome();
  else renderItems();
}

function renderHome() {
  const pending = state.list.filter((item) => !item.checked).length;
  $('open-current').hidden = state.list.length === 0;
  $('current-count').textContent = pending;
  $('current-label').textContent = pending === 1 ? 'producto por comprar' : 'productos por comprar';
  $('saved-note').textContent = state.saved.length
    ? plural(state.saved.length, 'producto', 'productos')
    : 'Los que compras siempre';
}

function renderItems() {
  const isList = view === 'list';
  const items = state[view];
  const selected = items.filter((item) => item.checked).length;

  // Un solo arreglo para pendientes y comprados: al destildar, el producto
  // vuelve a la posición que tenía.
  const pending = isList ? items.filter((item) => !item.checked) : items;
  const done = isList ? items.filter((item) => item.checked) : [];

  const focused = document.activeElement?.closest?.('.item');
  const focusKey = focused && [focused.dataset.id, document.activeElement.dataset.action];

  $('items-title').textContent = isList ? 'Lista de compras' : 'Productos guardados';
  $('pending').replaceChildren(...pending.map(createRow));
  $('done').replaceChildren(...done.map(createRow));

  $('empty').hidden = items.length > 0;
  $('empty').textContent = isList
    ? 'La lista está vacía. Escribe un producto y toca +.'
    : 'Agrega aquí lo que compras siempre y arma tus listas en segundos.';
  $('hint').hidden = items.length === 0;
  $('hint').textContent = isList ? '← Desliza: eliminar  ·  guardar →' : '← Desliza para eliminar';

  $('saved-footer').hidden = isList;
  $('create-list').disabled = selected === 0;
  $('create-list').textContent = selected ? `Crear lista (${selected})` : 'Crear lista';

  if (focusKey) {
    document.querySelector(`[data-id="${focusKey[0]}"] [data-action="${focusKey[1]}"]`)
      ?.focus({ preventScroll: true });
  }
}

function createRow(item) {
  const li = document.createElement('li');
  li.className = 'item';
  li.dataset.id = item.id;
  li.innerHTML = `
    <div class="behind delete" aria-hidden="true">Eliminar</div>
    <div class="behind save" aria-hidden="true">Guardar</div>
    <div class="item-row">
      <button class="check" role="checkbox" data-action="check">
        <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      </button>
      <span class="name"></span>
      <div class="stepper">
        <button data-action="less" aria-label="Menos cantidad">−</button>
        <output aria-label="Cantidad"></output>
        <button data-action="more" aria-label="Más cantidad">+</button>
      </div>
    </div>`;
  li.querySelector('.name').textContent = item.name;
  li.querySelector('output').textContent = item.qty;
  const check = li.querySelector('.check');
  check.setAttribute('aria-checked', item.checked);
  check.setAttribute('aria-label', item.name);
  return li;
}

// Redibuja y anima cada fila desde donde estaba hasta su nuevo lugar.
function renderWithMotion() {
  const rows = () => document.querySelectorAll('.item');
  const before = new Map([...rows()].map((el) => [el.dataset.id, el.getBoundingClientRect().top]));
  render();
  if (reducedMotion.matches) return;
  for (const el of rows()) {
    const from = before.get(el.dataset.id);
    const delta = from === undefined ? 0 : from - el.getBoundingClientRect().top;
    if (delta) {
      el.animate(
        [{ transform: `translateY(${delta}px)` }, { transform: 'none' }],
        { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
    }
  }
}

// ---------- Acciones ----------

function removeItem(id) {
  const key = view;
  const index = state[key].findIndex((item) => item.id === id);
  if (index < 0) return;
  const [item] = state[key].splice(index, 1);
  persist();
  renderWithMotion();
  showToast(`${item.name} eliminado`, () => {
    state[key].splice(index, 0, item);
    persist();
    renderWithMotion();
  });
}

function saveItem(id) {
  const item = state.list.find((entry) => entry.id === id);
  if (!item) return;
  if (isSaved(item.name)) {
    showToast(`${item.name} ya estaba guardado`);
    return;
  }
  state.saved.push(newItem(item.name, item.qty));
  persist();
  showToast(`${item.name} guardado`);
}

async function startList(items) {
  if (state.list.length > 0 && !(await confirmReplace())) return;
  state.list = items;
  for (const item of state.saved) item.checked = false;
  persist();
  show('list');
}

function confirmReplace() {
  const dialog = $('confirm');
  $('confirm-text').textContent =
    `Se ${state.list.length === 1 ? 'borrará' : 'borrarán'} ${plural(state.list.length, 'producto', 'productos')} de la lista. Los productos guardados no cambian.`;
  dialog.returnValue = 'cancel';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
  });
}

// ---------- Carga de productos ----------

const nameInput = $('new-name');
let newQty = 1;

function setNewQty(qty) {
  newQty = clampQty(qty);
  $('new-qty').textContent = newQty;
}

function resetComposer() {
  nameInput.value = '';
  setNewQty(1);
}

$('new-stepper').addEventListener('click', (event) => {
  const step = event.target.closest('button')?.dataset.step;
  if (step) setNewQty(newQty + Number(step));
});

$('composer').addEventListener('submit', (event) => {
  event.preventDefault();
  // Al perder el foco, iOS cierra la corrección pendiente antes de leer el texto.
  nameInput.blur();
  const name = cleanName(nameInput.value);
  nameInput.focus();
  if (!name) return;
  if (view === 'saved' && isSaved(name)) {
    showToast(`${name} ya está guardado`);
    return;
  }
  const item = newItem(name, newQty);
  state[view].push(item);
  persist();
  resetComposer();
  renderWithMotion();
  document.querySelector(`[data-id="${item.id}"]`)?.scrollIntoView({ block: 'nearest' });
});

// ---------- Toques y deslizamientos ----------

const scroller = $('scroller');
let swipe = null;
let swallowClick = false;

scroller.addEventListener('click', (event) => {
  if (swallowClick) return;
  const action = event.target.closest('[data-action]')?.dataset.action;
  const id = event.target.closest('.item')?.dataset.id;
  const item = action && state[view].find((entry) => entry.id === id);
  if (!item) return;
  if (action === 'check') item.checked = !item.checked;
  if (action === 'less') item.qty = clampQty(item.qty - 1);
  if (action === 'more') item.qty = clampQty(item.qty + 1);
  persist();
  if (action === 'check') renderWithMotion();
  else render();
});

scroller.addEventListener('pointerdown', (event) => {
  swallowClick = false;
  if (swipe || !event.isPrimary || event.button !== 0) return;
  const row = event.target.closest('.item-row');
  if (!row) return;
  swipe = { row, li: row.parentElement, pointer: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, active: false };
});

scroller.addEventListener('pointermove', (event) => {
  if (!swipe || event.pointerId !== swipe.pointer) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  if (!swipe.active) {
    if (Math.hypot(dx, dy) < SWIPE_START) return;
    if (Math.abs(dx) <= Math.abs(dy)) { swipe = null; return; }
    swipe.active = true;
    swipe.row.setPointerCapture(event.pointerId);
    swipe.row.classList.remove('settling');
  }
  // Los productos guardados solo se deslizan hacia la izquierda.
  swipe.dx = view === 'saved' ? Math.min(0, dx) : dx;
  swipe.li.dataset.swipe = swipe.dx < 0 ? 'left' : 'right';
  swipe.row.style.transform = `translateX(${swipe.dx}px)`;
});

function endSwipe(event) {
  if (!swipe || event.pointerId !== swipe.pointer) return;
  const { row, li, dx, active } = swipe;
  swipe = null;
  if (!active) return;
  swallowClick = true;
  const committed = event.type === 'pointerup' && Math.abs(dx) > row.offsetWidth * SWIPE_COMMIT;
  row.classList.add('settling');
  if (committed && dx < 0) {
    row.style.transform = 'translateX(-100%)';
    setTimeout(() => removeItem(li.dataset.id), reducedMotion.matches ? 0 : 180);
    return;
  }
  row.style.transform = '';
  if (committed) saveItem(li.dataset.id);
}
scroller.addEventListener('pointerup', endSwipe);
scroller.addEventListener('pointercancel', endSwipe);

// ---------- Avisos ----------

let toastTimer;
let undoAction = null;

function showToast(text, undo = null) {
  clearTimeout(toastTimer);
  undoAction = undo;
  $('toast-text').textContent = text;
  $('toast-undo').hidden = !undo;
  $('toast').hidden = false;
  toastTimer = setTimeout(hideToast, undo ? 5000 : 2200);
}

function hideToast() {
  clearTimeout(toastTimer);
  undoAction = null;
  $('toast').hidden = true;
}

$('toast-undo').addEventListener('click', () => {
  const undo = undoAction;
  hideToast();
  undo?.();
});

// ---------- Inicio ----------

$('open-current').addEventListener('click', () => show('list'));
$('open-new').addEventListener('click', () => startList([]));
$('open-saved').addEventListener('click', () => show('saved'));
$('back').addEventListener('click', () => show('home'));
$('create-list').addEventListener('click', () => {
  startList(state.saved.filter((item) => item.checked).map((item) => newItem(item.name, item.qty)));
});

show('home');
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js').catch((error) => console.warn('Sin modo offline:', error));
