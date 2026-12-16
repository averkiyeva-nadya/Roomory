'use strict';

// Geometry is in metres. The plan converts it to percentages without pixel-based data.
const bedroom = {
  id: 'bedroom', name: 'Спальня', width: 5, depth: 4,
  furniture: [
    { id: 'wardrobe', name: 'Шкаф', type: 'wardrobe', x: .18, y: .12, width: 1.8, depth: .65, rotation: 0,
      sections: [{ name: 'Верхняя полка', items: [{ id: 'blanket', name: 'Плед', icon: '▤', quantity: 1 }, { id: 'scarf', name: 'Зимний шарф', icon: '≋', quantity: 2 }] }, { name: 'Основное отделение', items: [{ id: 'sweater', name: 'Свитер', icon: '♧', quantity: 3 }, { id: 'jacket', name: 'Куртка', icon: '♧', quantity: 1 }] }] },
    { id: 'bed', name: 'Кровать', type: 'bed', x: 2.55, y: .24, width: 1.6, depth: 2, rotation: 0,
      sections: [{ name: 'Ящик под кроватью', items: [{ id: 'linen', name: 'Постельное бельё', icon: '▤', quantity: 2 }] }] },
    { id: 'nightstand', name: 'Тумба', type: 'nightstand', x: 4.3, y: .35, width: .52, depth: .55, rotation: 0,
      sections: [{ name: 'Ящик', items: [{ id: 'charger', name: 'Зарядка для телефона', icon: 'ϟ', quantity: 1 }, { id: 'book', name: 'Книга', icon: '▥', quantity: 1 }] }] },
    { id: 'shelf', name: 'Стеллаж', type: 'shelf', x: .18, y: 1.35, width: .55, depth: 1.65, rotation: 90,
      sections: [{ name: 'Средняя полка', items: [{ id: 'notebooks', name: 'Тетради', icon: '▥', quantity: 5 }, { id: 'album', name: 'Фотоальбом', icon: '▧', quantity: 1 }] }] },
    { id: 'dresser', name: 'Комод', type: 'dresser', x: 1.65, y: 3.16, width: 1.3, depth: .65, rotation: 0,
      sections: [{ name: 'Верхний ящик', items: [{ id: 'passport', name: 'Паспорт', icon: '▣', quantity: 1 }, { id: 'documents', name: 'Документы', icon: '▤', quantity: 1 }] }] },
    { id: 'desk', name: 'Стол', type: 'desk', x: 3.45, y: 3.05, width: 1.3, depth: .75, rotation: 0,
      sections: [{ name: 'Ящик стола', items: [{ id: 'headphones', name: 'Наушники', icon: 'Ω', quantity: 1 }, { id: 'pens', name: 'Ручки', icon: '╱', quantity: 4 }] }] },
  ],
};

const rooms = [bedroom, {
  id: 'office', name: 'Кабинет', width: 4, depth: 3,
  furniture: [
    { id: 'office-desk', name: 'Рабочий стол', type: 'desk', x: 1.3, y: .15, width: 1.8, depth: .75, rotation: 0,
      sections: [{ name: 'Правый ящик', items: [{ id: 'usb', name: 'Флешка', icon: '▣', quantity: 2 }, { id: 'office-headphones', name: 'Наушники', icon: 'Ω', quantity: 1 }] }] },
    { id: 'office-shelf', name: 'Стеллаж', type: 'shelf', x: .15, y: .2, width: .6, depth: 1.5, rotation: 90,
      sections: [{ name: 'Верхняя полка', items: [{ id: 'office-books', name: 'Книги по информатике', icon: '▥', quantity: 4 }] }] },
    { id: 'office-cabinet', name: 'Комод', type: 'dresser', x: 2.5, y: 2.15, width: 1.2, depth: .65, rotation: 0, sections: [] },
  ],
}, { id: 'living', name: 'Гостиная', width: 5, depth: 3.5, furniture: [] }];
// Two independent shelves at one floor-plan footprint demonstrate vertical storage.
rooms[1].furniture.push(
  { id: 'demo-shelf-lower', name: 'Нижняя полка', type: 'shelf', x: 1.3, y: 0, width: 1.4, depth: .25, rotation: 0, wall: 'north', height: .08, elevation: 1.2, sections: [{ name: 'На полке', items: [{ id: 'demo-shelf-camera', name: 'Фотоаппарат', quantity: 1, note: 'Нижняя полка', icon: '▣' }] }] },
  { id: 'demo-shelf-upper', name: 'Верхняя полка', type: 'shelf', x: 1.3, y: 0, width: 1.4, depth: .25, rotation: 0, wall: 'north', height: .08, elevation: 1.8, sections: [{ name: 'На полке', items: [{ id: 'demo-shelf-box', name: 'Архивные документы', quantity: 1, note: 'В серой коробке', icon: '▤' }] }] }
);
const estateDefaults = RoomoryEstate.defaults();
let plot = estateDefaults.plot;
const trees=estateDefaults.trees;
const buildings = estateDefaults.buildings;
let quickItems = [];
let activeBuildingId = 'main-house';
let activeFloor = 1;
let plotOpen = false;
let estateMovingId = null;
rooms.forEach(r => { r.buildingId = 'main-house'; r.floor = 1; });
function floorRooms(floor = activeFloor) { return rooms.filter(r => r.buildingId === activeBuildingId && r.floor === floor); }
function activeBuilding() { return buildings.find(b => b.id === activeBuildingId) || buildings[0]; }
function buildingName(r) { return buildings.find(b => b.id === r.buildingId)?.name || 'Мой дом'; }
function floorLabel(floor) { return `${floor}-й этаж`; }
function roomPath(r) { return [buildingName(r), floorLabel(r.floor), r.name].join(' → '); }
function setActiveRoom(next) {
  room = next;
  activeBuildingId = room.buildingId;
  activeFloor = room.floor;
}
let room = bedroom;
let viewMode = 'top';
let activeWall = 'north';
let homeOpen = false;
let movingId = null;
let lastRouteKey = null;
let lastSpaceKey = null;
let lastDetailId = null;
const WG = RoomoryWallGeometry;
const RG = RoomoryRoomGeometry;
const limits = RoomoryData.limits;

const isCozyDemo=new URLSearchParams(location.search).get('demo')==='cozy';
const STORAGE_KEY = isCozyDemo?'roomory.demo.cozy.v3':'roomory.project.v1';
let selectedId = 'wardrobe';
let foundItemId = null;
let storageReadFailed = false;
let hasSavedProject = false;
try {
  const raw = localStorage.getItem(STORAGE_KEY)??(isCozyDemo?JSON.stringify(RoomoryDemo):null);
  if (raw !== null) {
    hasSavedProject = true;
    const saved = RoomoryData.parse(raw);
    trees.splice(0,trees.length,...saved.trees); plot = saved.plot; buildings.splice(0, buildings.length, ...saved.buildings); activeBuildingId = saved.activeBuildingId;
    activeFloor = saved.activeFloor;
    quickItems = saved.quickItems ?? [];
    rooms.splice(0, rooms.length, ...saved.rooms);
    room = rooms.find(candidate => candidate.id === saved.roomId) || emptyProjectRoom();
    selectedId = saved.selectedId; homeOpen = !room.id;
  } else {
    rooms.splice(0);
    room = emptyProjectRoom();
    selectedId = null;
    homeOpen = true;
  }
} catch { storageReadFailed = true; showStorageNotice(); }
function emptyProjectRoom() { return { id: null, buildingId: activeBuildingId, floor: activeFloor, name: 'Нет комнат', width: 5, depth: 4, furniture: [] }; }

function showStorageNotice() {
  const status = document.querySelector('#storage-status');
  status.hidden = false;
  status.textContent = storageReadFailed ? 'Сохранённый проект повреждён: показан демонстрационный пример. Исходная запись не перезаписывается. Для восстановления импортируйте проверенную копию JSON.' : 'Браузер не смог сохранить изменения. Пока они доступны только в этой вкладке. Скачайте резервную копию JSON перед закрытием.';
}
function saveSelection() {
  if (storageReadFailed) { showStorageNotice(); return false; }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(projectSnapshot())); hasSavedProject = true; document.querySelector('#storage-status').hidden = true; return true; }
  catch { showStorageNotice(); return false; }
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function itemWord(n) {
  if (n % 100 >= 11 && n % 100 <= 14) return 'вещей';
  return n % 10 === 1 ? 'вещь' : n % 10 >= 2 && n % 10 <= 4 ? 'вещи' : 'вещей';
}
function itemsOf(furniture) { return furniture.sections.flatMap(section => section.items); }
function ensureSections(furniture) {
  furniture.sections.forEach(section => { if (!section.id) section.id = `section-${crypto.randomUUID()}`; });
  if (!furniture.sections.some(section => section.system === true)) furniture.sections.push({ id: `section-${crypto.randomUUID()}`, name: 'Без отдельной полки', system: true, items: [] });
}
function preferredSection(furniture) {
  return furniture.sections.find(section => section.id === furniture.lastSectionId)
    ?? furniture.sections.find(section => section.system);
}
function renderPlan() {
  const plan = document.querySelector('#floor-plan');
  plan.style.clipPath=room.cut?RG.clip(room):'';
  plan.dataset.cut=room.cut?.corner||'';
  plan.querySelector('.room-door')?.remove();appendDoor(plan,room,RG.doorOf(room));
  plan.querySelector('.room-cut-outline')?.remove();
  if(room.cut){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),poly=document.createElementNS(ns,'polygon');svg.setAttribute('class','room-cut-outline');svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');poly.setAttribute('points',RG.polygon(room).map(([x,y])=>`${x*100},${y*100}`).join(' '));svg.append(poly);plan.append(svg);}
  plan.style.aspectRatio = `${room.width} / ${room.depth}`;
  plan.style.width = `min(100%, ${520 * room.width / room.depth}px)`;
  plan.style.marginInline = 'auto';
  plan.style.backgroundSize = `${.5 / room.width * 100}% ${.5 / room.depth * 100}%`;
  plan.setAttribute('aria-label', `План комнаты ${room.name}. Выберите мебель`);
  document.querySelector('#empty-room').hidden = room.furniture.length > 0;
  document.querySelector('#empty-room h3').textContent = room.id ? 'Нет мебели' : 'Нет комнат';
  plan.classList.toggle('is-empty', !room.furniture.length);
  plan.querySelectorAll('.furniture').forEach(node => node.remove());
  room.furniture.forEach(furniture => {
    const button = element('button', `furniture ${furniture.type}${['shelf','wall-shelf'].includes(furniture.type) && WG.heightOf(furniture) < .3 ? ' is-floating' : ''}`);
    button.type = 'button';
    button.dataset.id = furniture.id;button.dataset.rotation=String(furniture.rotation);
    if(furniture.type==='bed')button.append(bedPlanArtwork(furniture.rotation));
    button.style.left = `${furniture.x / room.width * 100}%`;
    button.style.top = `${furniture.y / room.depth * 100}%`;
    button.style.width = `${furniture.width / room.width * 100}%`;
    button.style.height = `${furniture.depth / room.depth * 100}%`;
    button.setAttribute('aria-label', `${furniture.name}, посмотреть содержимое`);
    button.title = furniture.name;
    button.append(element('span', 'furniture-name', furniture.name));
    const count = itemsOf(furniture).length;
    button.append(element('span', 'furniture-items', `${count} ${itemWord(count)}`));
    const levels = room.furniture.filter(other => Math.abs(other.x - furniture.x) < .01 && Math.abs(other.y - furniture.y) < .01 && Math.abs(other.width - furniture.width) < .01 && Math.abs(other.depth - furniture.depth) < .01);
    if (levels.length > 1) { button.classList.add('is-stacked'); button.dataset.levels = String(levels.length); }
    if (levels.length > 1) button.append(element('span', 'level-badge', `${levels.length} уровня`));
    button.addEventListener('click', () => { if (!button.suppressClick) selectFurniture(furniture.id); });
    attachMovement(button, furniture);
    plan.append(button);
  });
}
function selectFurniture(id, itemId = null) {
  if (selectedId !== id) movingId = null;
  selectedId = id;
  foundItemId = itemId;
  saveSelection();
  renderDetails();
  renderWallView();
}
function renderDetails() {
  const furniture = room.furniture.find(f => f.id === selectedId);
  document.querySelectorAll('.furniture, .wall-object, .mini-object').forEach(button => {
    const selected = button.dataset.id === selectedId;
    button.classList.toggle('is-selected', selected);
    button.classList.toggle('is-match', selected && foundItemId !== null);
    button.setAttribute('aria-pressed', String(selected));
    const unlocked = movingId === button.dataset.id;
    button.classList.toggle('is-movable', unlocked);
    if (button.matches('.furniture, .wall-object')) button.style.touchAction = unlocked ? 'none' : 'auto';
    if (button.matches('.furniture.is-stacked')) { const f = room.furniture.find(item => item.id === button.dataset.id); button.querySelector('.furniture-name').textContent = selected ? f.name : `Полки: ${button.dataset.levels}`; }
  });
  const detailsPanel = document.querySelector('.details-card');
  detailsPanel.removeAttribute('aria-labelledby');
  detailsPanel.setAttribute('aria-label', furniture ? `Содержимое: ${furniture.name}` : 'Содержимое мебели');
  detailsPanel.classList.toggle('has-no-selection', !furniture);
  document.querySelector('#empty-details').hidden = Boolean(furniture);
  if (!furniture) { lastDetailId = null; return; }
  const moving = movingId === furniture.id;
  document.querySelector('#toggle-move').textContent = moving ? 'Закрепить' : 'Переместить на плане';
  document.querySelector('#toggle-move').setAttribute('aria-pressed', String(moving));
  document.querySelector('#move-hint').hidden = !moving;
  document.querySelector('.move-controls').hidden = !moving;
  document.querySelectorAll('[data-move]').forEach(button => { button.disabled = !moving; });
  document.querySelector('#rotate-furniture').hidden = !moving;
  document.querySelector('#rotate-furniture').disabled = !moving;
  document.querySelector('#object-position').textContent = `${furniture.wall ? WG.labels[furniture.wall] + ' · ' : ''}${furniture.elevation > 0 ? `Нижний край: ${format(furniture.elevation)} м от пола` : 'Стоит на полу'} · высота: ${format(WG.heightOf(furniture))} м`;
  document.querySelector('#show-object-wall').hidden = !furniture.wall;
  const stacked = document.querySelector('#stacked-items'); stacked.replaceChildren();
  const neighbours = room.furniture.filter(f => f.x < furniture.x + furniture.width && f.x + f.width > furniture.x && f.y < furniture.y + furniture.depth && f.y + f.depth > furniture.y && f.wall && f.wall === furniture.wall);
  stacked.hidden = neighbours.length < 2;
  if (neighbours.length > 1) {
    stacked.append(element('p', '', 'На этом участке стены'));
    neighbours.sort((a,b) => (a.elevation || 0) - (b.elevation || 0)).forEach(f => { const b = element('button', '', `${f.name} · ${format(f.elevation || 0)} м`); b.type='button'; b.setAttribute('aria-pressed', String(f.id === selectedId)); b.addEventListener('click', () => { viewMode='wall'; activeWall=f.wall; selectFurniture(f.id); }); stacked.append(b); });
  }
  document.querySelector('#furniture-name').textContent = furniture.name;
  const count = itemsOf(furniture).length;
  document.querySelector('#item-count').textContent = `${count} ${itemWord(count)}`;
  document.querySelector('#furniture-meta').textContent = `${room.name} · длина ${format(furniture.width)} м · ширина ${format(furniture.depth)} м`;
  ensureSections(furniture);
  const contents = document.querySelector('#contents');
  contents.replaceChildren();
  if (!count && !furniture.sections.some(section => !section.system)) {
    const empty = element('div', 'empty-contents');
    empty.append(element('h3', '', 'Пока нет вещей'));
    contents.append(empty);
  }
  furniture.sections.forEach(section => {
    if (section.system && !section.items.length) return;
    const group = element('section', 'storage-group');
    const heading = element('div', 'section-heading');
    heading.append(element('h3', '', section.name));
    if (!section.system) {
      const edit = element('button', 'section-edit', 'Изменить');
      edit.type = 'button';
      edit.setAttribute('aria-label', `Изменить место «${section.name}»`);
      edit.addEventListener('click', () => openContent('section', section));
      heading.append(edit);
    }
    group.append(heading);
    if (!section.items.length) group.append(element('p', 'section-empty', 'Пока пусто'));
    section.items.forEach(item => {
      const row = element('button', `item${item.id === foundItemId ? ' is-found' : ''}`);
      row.type = 'button';
      row.dataset.itemId = item.id;
      row.setAttribute('aria-label', `Редактировать вещь «${item.name}», ${item.quantity} шт.`);
      const icon = element('span', 'item-icon', item.icon || '▣');
      if (item.photo) showItemPhoto(icon, item.photo);
      icon.setAttribute('aria-hidden', 'true');
      const label = element('span', 'item-label');
      label.append(element('span', 'item-name', item.name));
      if (item.note) label.append(element('span', 'item-note', item.note));
      row.append(icon, label, element('small', '', `${item.quantity} шт.`));
      row.addEventListener('click', () => openContent('item', item, section));
      group.append(row);
    });
    contents.append(group);
  });
  if (lastDetailId !== furniture.id) {
    lastDetailId = furniture.id;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const node of [contents, document.querySelector('.details-title')]) { node.getAnimations().forEach(a => a.cancel()); node.animate([{ opacity: .6, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 190, easing: 'ease-out' }); }
    }
  }
}
const search = document.querySelector('#search');
const results = document.querySelector('#search-results');
const matchesList = document.querySelector('#inventory-matches');
const inventoryToggle = document.querySelector('#inventory-toggle');
const inventoryStatus = document.querySelector('#search-status');
const inventoryObjectFilter = document.querySelector('#inventory-object-filter');
const inventoryTagFilter = document.querySelector('#inventory-tag-filter');
const inventorySort = document.querySelector('#inventory-sort');
const inventoryMore = document.querySelector('#inventory-more');
const inventoryCollator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
let listPinned = false;
let visibleInventoryRows = 50;
let cachedInventoryRows = null;

function allInventoryRows() {
  const rows = quickItems.map(item => ({
    item, object: item.object, place: [item.object, item.place].filter(Boolean).join(' → '),
  }));
  for (const matchRoom of rooms) {
    for (const furniture of matchRoom.furniture) {
      for (const section of furniture.sections) {
        const wallInfo = furniture.wall ? ` · ${WG.labels[furniture.wall]}, ${format(furniture.elevation ?? 0)} м от пола` : '';
        const genericShelf = furniture.type === 'shelf' && section.name === 'На полке';
        const shelf = section.system || genericShelf ? '' : section.name;
        const place = [roomPath(matchRoom), furniture.name, shelf].filter(Boolean).join(' → ') + wallInfo;
        for (const item of section.items) rows.push({ item, object: furniture.name, place, matchRoom, furniture, shelf });
      }
    }
  }
  return rows;
}
function inventoryChoices(values) {
  const choices = new Map();
  for (const value of values) {
    if (value) choices.set(RoomoryData.searchKey(value), value);
  }
  return [...choices.entries()].sort((a, b) => inventoryCollator.compare(a[1], b[1]));
}
function fillInventoryFilter(select, label, values) {
  const selected = select.value;
  const choices = inventoryChoices(values);
  const options = document.createDocumentFragment();
  options.append(new Option(label, ''));
  for (const [key, value] of choices) options.append(new Option(value, key));
  select.replaceChildren(options);
  if (choices.some(([key]) => key === selected)) select.value = selected;
}
const allItemsButton = document.querySelector('#all-items');
const favoriteItemsButton = document.querySelector('#favorite-items');
const filterToggle = document.querySelector('#filter-toggle');
const inventoryFilters = document.querySelector('#inventory-filters');

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', 'assets/icons.svg#' + name);
  svg.classList.add('ui-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

const itemSymbols = [
  [/аптеч|лекарств/, 'Archive', 'rose'],
  [/альбом|книг|атлас|тетрад|журнал/, 'BookOpen', 'sage'],
  [/фото|камер|объектив|бинокл/, 'Camera', 'blue'],
  [/ключ/, 'KeyRound', 'gold'],
  [/одежд|шарф|рубаш|пальто|перчат|куртк/, 'Shirt', 'rose'],
  [/документ|паспорт|бумаг/, 'FileText', 'blue'],
  [/семена|растени|ваз[аы]|цвет/, 'Flower2', 'rose'],
  [/кабель|флеш|заряд|удлин|переходник|фонар|гирлянд/, 'Plug', 'blue'],
  [/насос|инструмент|секатор|дрель|молот|отверт/, 'Wrench', 'sage'],
  [/чай|чашк|кофе|термос/, 'CupSoda', 'gold'],
  [/плед|подуш|белье/, 'Armchair', 'gold'],
  [/зимн|елочн/, 'Snowflake', 'blue'],
  [/чемодан|сумк|сапог|кроссов/, 'ShoppingBag', 'rose'],
];

// Tiles run left-to-right in each 4×4 contact sheet. Used when the item has no personal photo.
const catalogPictures = [
  ['objects', ['альбом путешествий', 'аптечка', 'атлас', 'ваза', 'гирлянда', 'документы', 'елочные игрушки', 'зарядка',
    'плед', 'ключи', 'фотоаппарат', 'книга', 'совок', 'спортивная сумка', 'инструменты', 'чашка']],
  ['objects-two', ['зимние вещи', 'зимний шарф', 'кабель', 'карандаш', 'конструктор', 'крепеж', 'кроссовки', 'куртка',
    'маска для сна', 'мяч', 'насос', 'настольные игры', 'объектив', 'пальто', 'перчатки', 'подушка']],
  ['objects-three', ['постельное белье', 'рубашка', 'салфетка', 'сапоги', 'свечи', 'секатор', 'семена лаванды',
    'семена ромашки', 'спички', 'тетрадь', 'удлинитель', 'флешка', 'фломастеры', 'фонарик', 'чай с жасмином', 'чемодан']],
];
function showItemPhoto(container, photo) {
  const img = element('img');
  img.alt = '';
  img.loading = 'lazy';
  img.src = photo;
  container.classList.add('user-photo');
  container.replaceChildren(img);
}

function itemThumbnail(name, photo) {
  const image = element('span', 'item-symbol');
  image.setAttribute('aria-hidden', 'true');
  if (photo) { showItemPhoto(image, photo); return image; }
  for (const [sheet, names] of catalogPictures) {
    const index = names.indexOf(name);
    if (index < 0) continue;
    image.classList.add('pictured');
    image.style.backgroundImage = 'url(assets/' + sheet + '.jpg)';
    // A small inset prevents a hairline from the neighbouring tile at fractional pixels.
    const at = n => ((n * 1.02 + .01) / 3.08 * 100) + '%';
    image.style.backgroundPosition = at(index % 4) + ' ' + at(Math.floor(index / 4));
    return image;
  }
  const [, symbol, tone] = itemSymbols.find(([pattern]) => pattern.test(name)) ?? [null, 'Package', 'sage'];
  image.classList.add(tone);
  image.append(icon(symbol));
  return image;
}

const galleryButton = document.querySelector('#gallery-view');
const listButton = document.querySelector('#list-view');
function setCatalogLayout(gallery) {
  results.classList.toggle('gallery', gallery);
  galleryButton.setAttribute('aria-pressed', String(gallery));
  listButton.setAttribute('aria-pressed', String(!gallery));
}
let preferGallery = isCozyDemo;
try {
  const layout = localStorage.getItem('roomory.layout');
  if (layout) preferGallery = layout === 'gallery';
} catch { /* The view can still be changed for this session. */ }
for (const button of [galleryButton, listButton]) {
  button.addEventListener('click', () => {
    preferGallery = button === galleryButton;
    setCatalogLayout(preferGallery);
    try { localStorage.setItem('roomory.layout', preferGallery ? 'gallery' : 'list'); } catch { /* Session only. */ }
  });
}

function inventoryRow(row) {
  const { item, place, furniture, matchRoom } = row;
  const wrapper = element('div', 'inventory-row');
  const button = element('button', 'search-result');
  button.type = 'button';
  const name = RoomoryData.searchKey(item.name);
  const image = itemThumbnail(name, item.photo);
  const info = element('span', 'inventory-info');
  info.append(element('strong', '', item.name));
  if (item.note) info.append(element('small', 'inventory-description', item.note));
  if (item.tags?.length) {
    const tags = element('span', 'inventory-tags');
    for (const tag of item.tags) tags.append(element('span', '', tag));
    info.append(tags);
  }
  const address = element('span', 'inventory-address');
  const location = furniture ? [furniture.name, row.shelf] : [item.object, item.place];
  address.append(element('span', '', location.filter(Boolean).join(' · ') || 'Место не указано'));
  if (matchRoom) {
    address.append(element('small', '', [buildingName(matchRoom), floorLabel(matchRoom.floor), matchRoom.name].join(' · ')));
  }
  button.title = place;
  button.append(image, info, address, element('span', 'inventory-amount', item.quantity + ' шт.'), icon('ChevronRight'));
  button.addEventListener('click', () => furniture ? openPlannedItem(row) : openQuickItem(item));

  const favorite = element('button', 'item-favorite');
  favorite.type = 'button';
  favorite.setAttribute('aria-pressed', String(Boolean(item.favorite)));
  favorite.title = item.favorite ? 'Убрать из избранного' : 'Добавить в избранное';
  favorite.setAttribute('aria-label', favorite.title + ' — ' + item.name);
  favorite.append(icon('Star'));
  favorite.addEventListener('click', () => {
    const position = [...matchesList.children].indexOf(wrapper);
    if (item.favorite) delete item.favorite;
    else item.favorite = true;
    const saved = saveSelection();
    renderSearch();
    if (!saved) inventoryStatus.textContent = 'Изменения только в этой вкладке. Скачайте экспорт JSON.';
    const next = matchesList.children[position] ?? matchesList.lastElementChild;
    (next?.querySelector('.item-favorite') ?? favoriteItemsButton).focus({ preventScroll: true });
  });
  wrapper.append(button, favorite);
  return wrapper;
}

function setInventoryTab(favorites) {
  favoriteItemsButton.setAttribute('aria-pressed', String(favorites));
  allItemsButton.setAttribute('aria-pressed', String(!favorites));
}
function setFiltersVisible(visible) {
  filterToggle.setAttribute('aria-expanded', String(visible));
  inventoryFilters.hidden = !visible;
}
filterToggle.addEventListener('click', () => setFiltersVisible(inventoryFilters.hidden));
document.querySelector('#reset-filters').addEventListener('click', () => {
  inventoryObjectFilter.value = inventoryTagFilter.value = '';
  refreshInventory();
});
for (const tab of [allItemsButton, favoriteItemsButton]) {
  tab.addEventListener('click', () => {
    setInventoryTab(tab === favoriteItemsButton);
    refreshInventory();
  });
}

function renderInventoryEmpty(empty, favorites) {
  const panel = element('div', 'inventory-empty-state');
  if (empty) {
    panel.append(icon('Archive'), element('h2', '', 'С чего начнём?'),
      element('p', '', 'Запишите, куда убрали зимние шины или запасные ключи. Позже вы найдёте их по названию или месту.'));
    const start = element('button', '', 'Добавить первую вещь');
    start.type = 'button';
    start.prepend(icon('Plus'));
    start.addEventListener('click', () => openQuickItem());
    panel.append(start);
  } else {
    panel.append(icon(favorites ? 'Star' : 'Search'),
      element('h2', '', favorites ? 'Пока нет избранных вещей' : 'Ничего не нашлось'),
      element('p', '', favorites ? 'Нажмите звёздочку рядом с вещью, чтобы она появилась здесь.' : 'Попробуйте другое название или место хранения.'));
    const term = search.value.trim();
    if (term && !favorites && term.length <= quickDialogFields.name.maxLength) {
      const add = element('button', '', 'Добавить «' + term + '»');
      add.type = 'button';
      add.prepend(icon('Plus'));
      add.addEventListener('click', () => openQuickItem(null, term));
      panel.append(add);
    }
    const reset = element('button', '', 'Показать все вещи');
    reset.type = 'button';
    reset.addEventListener('click', () => {
      inventoryToggle.click();
      search.focus();
    });
    panel.append(reset);
  }
  matchesList.append(panel);
}

function toggleInventory(open) {
  results.hidden = !open;
  inventoryToggle.setAttribute('aria-expanded', String(open));
}
function closeInventory(clearFilters = false) {
  listPinned = false;
  visibleInventoryRows = 50;
  search.value = '';
  toggleInventory(false);
  inventoryStatus.textContent = '';
  setInventoryTab(false);
  setFiltersVisible(false);
  if (clearFilters) {
    inventoryObjectFilter.value = inventoryTagFilter.value = '';
    inventorySort.value = 'name-asc';
  }
}
function openPlannedItem({ matchRoom, furniture, item, place }) {
  setInventoryTab(false);
  setFiltersVisible(false);
  inventoryObjectFilter.value = inventoryTagFilter.value = '';
  movingId = null; setActiveRoom(matchRoom); plotOpen = false; homeOpen = false;
  viewMode = furniture.wall ? 'wall' : 'top';
  if (furniture.wall) activeWall = furniture.wall;
  renderRoom();
  selectFurniture(furniture.id, item.id);
  listPinned = false;
  toggleInventory(false);
  inventoryStatus.textContent = `${item.name} · ${place}`;
  focusFurniture();
  document.querySelector('.item.is-found')?.scrollIntoView({ behavior: 'instant', block: 'center' });
}
function renderSearch() {
  const query = RoomoryData.searchKey(search.value);
  const words = query.split(/\s+/).filter(Boolean);
  results.classList.toggle('has-query', Boolean(query));
  if (!cachedInventoryRows) {
    cachedInventoryRows = allInventoryRows();
    fillInventoryFilter(inventoryObjectFilter, 'Все места', cachedInventoryRows.map(row => row.object));
    fillInventoryFilter(inventoryTagFilter, 'Все теги', cachedInventoryRows.flatMap(row => row.item.tags ?? []));
  }
  const rows = cachedInventoryRows;
  results.querySelector('.inventory-tools').hidden = !rows.length;
  const favorites = favoriteItemsButton.getAttribute('aria-pressed') === 'true';
  const matches = rows.filter(({ item, object, place }) => {
    if (favorites && !item.favorite) return false;
    if (inventoryObjectFilter.value && RoomoryData.searchKey(object) !== inventoryObjectFilter.value) return false;
    const tags = item.tags ?? [];
    if (inventoryTagFilter.value && !tags.some(tag => RoomoryData.searchKey(tag) === inventoryTagFilter.value)) return false;
    const text = RoomoryData.searchKey([item.name, item.note, place, ...tags].join(' '));
    return words.every(word => text.includes(word));
  });
  const sortBy = inventorySort.value;
  matches.sort((a, b) => {
    const byName = inventoryCollator.compare(a.item.name, b.item.name);
    if (sortBy === 'place') return inventoryCollator.compare(a.place, b.place) || byName;
    return (sortBy === 'name-desc' ? -byName : byName) || inventoryCollator.compare(a.place, b.place);
  });
  toggleInventory(true);
  const filters = [inventoryObjectFilter.value, inventoryTagFilter.value].filter(Boolean).length;
  const badge = filterToggle.querySelector('b');
  badge.hidden = filters === 0;
  badge.textContent = String(filters);
  document.querySelector('#sort-title').textContent = inventorySort.selectedOptions[0].textContent;
  document.querySelector('#all-count').textContent = rows.length;
  inventoryStatus.textContent = query || filters ? `Найдено: ${matches.length}` : '';
  results.querySelector('.inventory-columns').hidden = !matches.length;
  matchesList.replaceChildren();
  if (!matches.length) renderInventoryEmpty(!rows.length && !query && !favorites, favorites && !rows.some(row => row.item.favorite));
  for (const row of matches.slice(0, visibleInventoryRows)) matchesList.append(inventoryRow(row));
  inventoryMore.hidden = visibleInventoryRows >= matches.length;
}
inventoryToggle.addEventListener('click', () => {
  const filtered = search.value.trim() || inventoryObjectFilter.value || inventoryTagFilter.value
    || favoriteItemsButton.getAttribute('aria-pressed') === 'true' || !welcomeScreen.hidden;
  if (!results.hidden && !filtered) { listPinned = false; toggleInventory(false); inventoryStatus.textContent = ''; return; }
  setInventoryTab(false);
  search.value = inventoryObjectFilter.value = inventoryTagFilter.value = '';
  listPinned = true;
  visibleInventoryRows = 50;
  renderSearch();
});
function refreshInventory() { visibleInventoryRows = 50; renderSearch(); }
for (const control of [inventoryObjectFilter, inventoryTagFilter, inventorySort]) control.addEventListener('change', refreshInventory);
inventoryMore.addEventListener('click', () => {
  const firstNewRow = visibleInventoryRows;
  visibleInventoryRows += 50;
  renderSearch();
  matchesList.children[firstNewRow]?.querySelector('button').focus();
});
search.addEventListener('input', () => {
  if (foundItemId !== null) { foundItemId = null; renderDetails(); }
  if (search.value.trim() || listPinned) refreshInventory();
  else { toggleInventory(false); inventoryStatus.textContent = ''; }
});
search.addEventListener('focus', () => { if (search.value.trim() && results.hidden) refreshInventory(); });
matchesList.addEventListener('keydown', event => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const row = event.target.closest('.inventory-row');
  if (!row) return;
  const sibling = event.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling;
  if (sibling) sibling.querySelector('button').focus();
  else if (event.key === 'ArrowUp') search.focus();
  else if (!inventoryMore.hidden) inventoryMore.focus();
});
search.addEventListener('keydown', event => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (results.hidden) { listPinned = true; refreshInventory(); }
    matchesList.querySelector('button')?.focus();
  }
});
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape' && !welcomeScreen.hidden) {
    event.preventDefault();
    closeInventory(true);
    listPinned = true;
    refreshInventory();
    search.focus();
    return;
  }
  if (event.key === 'Escape' && !results.hidden) {
    listPinned = false;
    toggleInventory(false);
    inventoryStatus.textContent = '';
    if (results.contains(document.activeElement)) inventoryToggle.focus();
  }
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault(); search.focus();
  }
});
document.addEventListener('click', event => {
  if (listPinned || results.hidden || event.target.closest('.search-section, dialog, #demo-search')) return;
  toggleInventory(false);
  inventoryStatus.textContent = '';
});

const quickItemDialog = document.querySelector('#quick-item-dialog');
const quickItemForm = document.querySelector('#quick-item-form');
const quickItemError = document.querySelector('#quick-item-error');
const quickDialogFields = Object.fromEntries(['name', 'object', 'place', 'note', 'tags', 'quantity'].map(key => [key, document.querySelector(`#quick-${key}`)]));
const quickPhoto = RoomoryPhotos.picker(quickItemForm, quickDialogFields.name.closest('label'));
let quickItemTarget = null;
const quickMode = document.querySelector('#quick-mode');
const manualMode = document.querySelector('#manual-mode');
const planMode = document.querySelector('#plan-mode');
const planFields = document.querySelector('#plan-fields');
const quickRoom = document.querySelector('#quick-room');
const quickFurniture = document.querySelector('#quick-furniture');
const quickSection = document.querySelector('#quick-section');

function chooseQuickMode(planned) {
  manualMode.setAttribute('aria-pressed', String(!planned));
  planMode.setAttribute('aria-pressed', String(planned));
  document.querySelector('#manual-fields').hidden = planned;
  planFields.hidden = !planned;
}

function quickStorage() {
  const matchRoom = rooms.find(candidate => candidate.id === quickRoom.value);
  const furniture = matchRoom?.furniture.find(candidate => candidate.id === quickFurniture.value);
  const section = furniture?.sections.find(candidate => candidate.id === quickSection.value);
  return { matchRoom, furniture, section };
}

function fillQuickSections() {
  const { furniture } = quickStorage();
  ensureSections(furniture);
  quickSection.replaceChildren(...furniture.sections.map(section => new Option(section.name, section.id)));
  quickSection.value = preferredSection(furniture).id;
}

function fillQuickFurniture() {
  const { matchRoom } = quickStorage();
  quickFurniture.replaceChildren(...matchRoom.furniture.map(entry => new Option(entry.name, entry.id)));
  if (matchRoom === room && selectedId && matchRoom.furniture.some(entry => entry.id === selectedId)) {
    quickFurniture.value = selectedId;
  }
  fillQuickSections();
}

quickRoom.addEventListener('change', fillQuickFurniture);
quickFurniture.addEventListener('change', fillQuickSections);
manualMode.addEventListener('click', () => chooseQuickMode(false));
planMode.addEventListener('click', () => chooseQuickMode(true));

function prepareBatch(dialog, enabled) {
  dialog.querySelector('.save-another').hidden = !enabled;
  dialog.querySelector('.batch-status').textContent = '';
}

function nextItem(dialog, prefix, picker, name) {
  const field = key => dialog.querySelector('#' + prefix + '-' + key);
  for (const key of ['name', 'note', 'tags']) field(key).value = '';
  field('quantity').value = 1;
  picker.reset();
  dialog.querySelector('.batch-status').textContent = 'Сохранено — «' + name + '».';
  field('name').focus();
  dialog.scrollTop = 0;
}

function openQuickItem(item = null, initialName = '') {
  quickItemForm.reset();
  prepareBatch(quickItemDialog, !item);
  quickPhoto.reset(item?.photo);
  const availableRooms = rooms.filter(candidate => candidate.furniture.length);
  quickMode.hidden = Boolean(item) || !availableRooms.length;
  chooseQuickMode(!quickMode.hidden && welcomeScreen.hidden && !homeOpen && !plotOpen && availableRooms.includes(room));
  if (!quickMode.hidden) {
    quickRoom.replaceChildren(...availableRooms.map(candidate => new Option([candidate.name, floorLabel(candidate.floor), buildingName(candidate)].join(' · '), candidate.id)));
    if (availableRooms.includes(room)) quickRoom.value = room.id;
    fillQuickFurniture();
  }
  quickItemTarget = item;

  document.querySelector('#quick-item-title').textContent = item ? 'Редактировать вещь' : 'Добавить вещь';
  document.querySelector('#delete-quick-item').hidden = !item;
  for (const key of ['name', 'object', 'place', 'note']) quickDialogFields[key].value = item?.[key] ?? '';
  if (!item) quickDialogFields.name.value = initialName;
  quickDialogFields.quantity.value = item?.quantity ?? 1;
  quickDialogFields.tags.value = item?.tags.join(', ') ?? '';
  document.querySelector('#quick-item-more').open = Boolean(item?.note || item?.tags.length || item?.quantity > 1);
  const choices = inventoryChoices(quickItems.map(record => record.object)).slice(0, 200);
  document.querySelector('#quick-object-options').replaceChildren(...choices.map(([, value]) => new Option(value, value)));
  quickItemError.textContent = '';
  quickItemDialog.showModal();
  if (initialName && planFields.hidden) quickDialogFields.object.focus();
  else quickDialogFields.name.focus();
}
function finishQuickItem(message) {
  const saved = saveSelection();
  cachedInventoryRows = null;
  closeInventory();
  inventoryObjectFilter.value = inventoryTagFilter.value = '';
  listPinned = true;
  renderSearch();
  inventoryStatus.textContent = saved ? message : 'Изменения только в этой вкладке. Скачайте экспорт JSON.';
  if (welcomeScreen.hidden) inventoryToggle.focus({ preventScroll: true });
  else search.focus({ preventScroll: true });
}
document.querySelector('#quick-add').addEventListener('click', () => openQuickItem());
for (const id of ['close-quick-item', 'cancel-quick-item']) document.querySelector(`#${id}`).addEventListener('click', () => quickItemDialog.close());
quickItemForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = Object.fromEntries(Object.entries(quickDialogFields).map(([field, input]) => [field, input.value]));
  let item;
  try { item = RoomoryData.quickFields({ ...fields, tags: fields.tags.split(',') }); }
  catch (error) {
    if (!fields.name.trim()) quickDialogFields.name.focus();
    else document.querySelector('#quick-item-more').open = true;
    quickItemError.textContent = error.message; return;
  }
  const quantity = quickDialogFields.quantity.valueAsNumber;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999999) {
    document.querySelector('#quick-item-more').open = true;
    quickDialogFields.quantity.focus();
    quickItemError.textContent = 'Количество должно быть целым числом от 1 до 999999.';
    return;
  }
  const destination = planFields.hidden ? {} : quickStorage();
  if (!planFields.hidden && !destination.section) { quickItemError.textContent = 'Выберите место на плане.'; return; }
  quickItemError.textContent = writeItem(quickItemTarget, { ...item, quantity, photo: quickPhoto.value }, destination);
  if (quickItemError.textContent) return;
  if (destination.section && welcomeScreen.hidden) renderRoom();
  const more = !quickItemTarget && event.submitter?.classList.contains('save-another');
  if (!more) quickItemDialog.close();
  finishQuickItem('Вещь сохранена.');
  if (more) nextItem(quickItemDialog, 'quick', quickPhoto, item.name);
});
document.querySelector('#delete-quick-item').addEventListener('click', () => {
  const item = quickItemTarget;
  if (!item) return;
  quickItemDialog.close();
  askDeletion(`Удалить вещь «${item.name}»?`, 'Запись исчезнет из списка вещей.', () => {
    quickItems.splice(quickItems.indexOf(item), 1);
    finishQuickItem('Вещь удалена.');
  });
});
function selectRoom(id) {
  movingId = null;
  homeOpen = false; plotOpen = false; viewMode = 'top'; estateMovingId = null;
  setActiveRoom(rooms.find(candidate => candidate.id === id));
  selectedId = room.furniture[0]?.id || null;
  foundItemId = null;
  closeInventory();
  saveSelection();
  renderRoom();
}
const welcomeScreen = document.querySelector('#welcome-screen');
const brand = document.querySelector('.brand');
const sidebar = brand.parentElement;
const topbar = document.querySelector('#workspace > .topbar');

function setWelcomeVisible(visible) {
  document.querySelector('#workspace').classList.toggle('welcome-state', visible);
  welcomeScreen.hidden = !visible;
  setCatalogLayout(visible && preferGallery);
  search.placeholder = visible ? 'Поиск вещей' : 'Найти вещь';
  document.querySelector('#welcome-plans').hidden = !visible;
  const brandContainer = visible ? topbar : sidebar;
  if (brand.parentElement !== brandContainer) brandContainer.prepend(brand);
}

function renderRoom() {
  setWelcomeVisible(false);
  document.querySelector('#workspace').classList.toggle('project-is-empty', !room.id);
  document.querySelector('#workspace').classList.toggle('room-has-no-furniture', Boolean(room.id && !room.furniture.length));
  document.querySelector('.empty-details p').textContent = room.id ? 'Выберите мебель на плане.' : 'Сначала добавьте комнату.';
  document.querySelector('#edit-room').disabled = !room.id;
  document.querySelector('#new-furniture').disabled = !room.id;
  document.querySelector('#back-to-bedroom').textContent = room.id ? 'Добавить мебель ＋' : 'Перейти в «Мой дом»';
  const ownRooms = floorRooms();
  document.querySelector('.rooms-heading span').textContent = String(ownRooms.length).padStart(2, '0');
  const navigation = document.querySelector('#room-navigation');
  navigation.replaceChildren();
  ownRooms.forEach(candidate => {
    const button = element('button', 'room-tab');
    button.type = 'button';
    if (candidate.id === room.id && !homeOpen) button.setAttribute('aria-current', 'page');
    const label = element('span', 'room-tab-label');
    const roomName = element('span', 'room-tab-name', candidate.name); roomName.title = candidate.name; label.append(roomName);
    button.append(element('span', 'room-symbol', candidate.id === 'bedroom' ? '▧' : candidate.id === 'office' ? '▤' : '⌂'), label, element('span', 'room-count', candidate.furniture.length));
    button.addEventListener('click', () => selectRoom(candidate.id));
    navigation.append(button);
  });
  document.querySelector('#breadcrumb-room').textContent = room.name;
  document.querySelector('#room-title').textContent = room.name;
  document.querySelector('.card-header p').textContent = `Вид сверху · длина ${format(room.width)} × ширина ${format(room.depth)} м`;
  document.querySelector('#room-area').textContent = `${RG.area(room).toLocaleString('ru')} м²`;
  renderPlan();
  renderDetails();
  renderWallView();
  renderHome();
  renderEstate();
  renderRoomInventory();
  animateNavigation();
}
document.querySelector('#back-to-bedroom').addEventListener('click', () => {
  if (room.id) openEditor('new-furniture');
  else { homeOpen = true; renderRoom(); document.querySelector('#building-floor-overview .primary-button').focus(); }
});

// Rectangle dimensions describe its current footprint. Rotation swaps width/depth.
function fits(f,r){return RG.contains(f,r);}
function format(n) { return n.toLocaleString('ru', { maximumFractionDigits: 2 }); }
function notify(message) { const node = document.querySelector('#editor-status'); node.textContent = message; if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) { node.getAnimations().forEach(a => a.cancel()); node.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 180, easing: 'ease-out' }); } }
function currentFurniture() { return room.furniture.find(f => f.id === selectedId); }
function commit(message) { foundItemId = null; cachedInventoryRows = null; closeInventory(); const saved = saveSelection(); renderRoom(); notify(saved ? message : 'Изменения только в этой вкладке: сохранение недоступно. Скачайте экспорт JSON.'); }
function snapWithin(n, max) { return Math.max(0, Math.min(Math.round(n * 10) / 10, Math.floor((max + 1e-8) * 10) / 10)); }
function moveObject(f,x,y){
  const candidate=WG.pin({...f,x:snapWithin(x,room.width-f.width),y:snapWithin(y,room.depth-f.depth)},room);
  if(WG.valid(candidate,room))Object.assign(f,candidate);
}
function focusFurniture() { document.querySelector(`${viewMode === 'wall' ? '.wall-object' : '.furniture'}[data-id="${selectedId}"]`)?.focus({ preventScroll: true }); }
function attachMovement(button, f) {
  button.style.touchAction = movingId === f.id ? 'none' : 'auto';
  let drag = null;
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    selectFurniture(f.id);
    if (movingId !== f.id) return;
    const plan = document.querySelector('#floor-plan');
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, originalX: f.x, originalY: f.y, width: plan.clientWidth, depth: plan.clientHeight, moved: false };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove', event => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    moveObject(f, drag.originalX + dx / drag.width * room.width, drag.originalY + dy / drag.depth * room.depth);
    button.style.left = `${f.x / room.width * 100}%`;
    button.style.top = `${f.y / room.depth * 100}%`;
    renderDetails();
  });
  function finish(event, cancelled) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const moved = drag.moved;
    if (cancelled) { f.x = drag.originalX; f.y = drag.originalY; }
    drag = null;
    if (moved) { button.suppressClick = true; commit(cancelled ? 'Перемещение отменено.' : `${f.name}: положение сохранено.`); focusFurniture(); }
  }
  button.addEventListener('pointerup', event => finish(event, false));
  button.addEventListener('pointercancel', event => finish(event, true));
  button.addEventListener('keydown', event => {
    const delta = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[event.key];
    if (!delta || movingId !== f.id) return;
    event.preventDefault(); moveObject(f, f.x + delta[0], f.y + delta[1]); commit(`${f.name}: положение сохранено.`); focusFurniture();
  });
}
const dialog = document.querySelector('#editor-dialog');
const form = document.querySelector('#editor-form');
let editorMode = null;
let deletionAction = null;
let automaticRoomDoor = false;
const roomFloor = document.querySelector('#edit-room-floor');
const roomPlacement = document.querySelector('#room-placement');
const roomPlanX = document.querySelector('#room-plan-x');
const roomPlanY = document.querySelector('#room-plan-y');
function setFloorOptions(select, building, current) {
  select.replaceChildren(...building.floors.map(floor => new Option(floorLabel(floor), floor)));
  select.value = String(current);
}
function updateRoomPlacementFields() {
  document.querySelector('#room-plan-coordinates').hidden = roomPlacement.value !== 'manual';
}
function planRoom(dimensions, floor, existing) {
  const building = activeBuilding();
  const occupied = floorRooms(floor).filter(r => r !== existing && r.buildingRect).map(r => r.buildingRect);
  if (roomPlacement.value === 'auto') return RoomoryEstate.placeRoom(dimensions, building, occupied);

  const base = RoomoryEstate.canonical(building);
  const saved = existing?.buildingRect;
  const rect = {
    x: roomPlanX.valueAsNumber / base.width,
    y: roomPlanY.valueAsNumber / base.depth,
    width: saved && dimensions.width === existing.width ? saved.width : dimensions.width / base.width,
    depth: saved && dimensions.depth === existing.depth ? saved.depth : dimensions.depth / base.depth,
  };
  return RoomoryEstate.roomRectValid(rect, building, occupied) ? rect : null;
}
roomPlacement.addEventListener('change', updateRoomPlacementFields);
function openEditor(mode) {
  editorMode = mode;
  deletionAction = null;
  const isRoom = mode.endsWith('room');
  lastPresetName=null;
  const existing = mode.startsWith('edit') ? (isRoom ? room : currentFurniture()) : null;
  if (mode === 'edit-furniture' && !existing) return;
  document.querySelector('#edit-fields').hidden = false;
  document.querySelector('#dialog-title').textContent = ({ 'new-room': 'Новая комната', 'edit-room': 'Параметры комнаты', 'new-furniture': 'Новая мебель', 'edit-furniture': 'Параметры мебели' })[mode];
  document.querySelector('#dialog-description').textContent = isRoom ? `Постройка «${activeBuilding().name}». Размеры от 0,1 до 30 м. При уменьшении вся мебель должна помещаться в новых границах.` : 'Размеры текущего положения на плане. Шаг перемещения — 10 см. Пересечение мебели допускается.';
  document.querySelector('#edit-name').value = existing?.name || '';
  document.querySelector('#edit-width').value = existing?.width || (isRoom ? 5 : 1);
  document.querySelector('#edit-depth').value = existing?.depth || (isRoom ? 4 : .6);
  document.querySelector('#edit-type').value = existing?.type || 'wardrobe';
  document.querySelector('#type-label').hidden = isRoom;
  document.querySelector('#room-door-editor').hidden=!isRoom;
  document.querySelector('#room-layout-editor').hidden = !isRoom;
  if (isRoom) {
    automaticRoomDoor = !existing || !Object.hasOwn(existing, 'door');
    if (!automaticRoomDoor) setRoomDoorFields(existing.door);
    const building = activeBuilding();
    const base = RoomoryEstate.canonical(building);
    const rect = existing?.buildingRect;
    setFloorOptions(roomFloor, building, existing?.floor ?? activeFloor);
    roomPlacement.value = rect ? 'manual' : existing ? 'unplaced' : 'auto';
    roomPlanX.value = Number(((rect?.x ?? 0) * base.width).toFixed(10));
    roomPlanY.value = Number(((rect?.y ?? 0) * base.depth).toFixed(10));
    updateRoomPlacementFields();
    if (!existing) {
      const firstArea = RoomoryEstate.initialRooms(building)[0];
      const width = Number((firstArea.width * base.width).toFixed(6));
      const depth = Number((firstArea.depth * base.depth).toFixed(6));
      const fullRoom = building.id !== 'main-house' && !floorRooms().length;
      document.querySelector('#edit-width').value = fullRoom ? width : Math.min(5, width);
      document.querySelector('#edit-depth').value = fullRoom ? depth : Math.min(4, depth);
    }
  }
  document.querySelector('#room-cut-editor').hidden=!isRoom;
  document.querySelector('#room-cut-corner').value=isRoom?(existing?.cut?.corner||''):'';
  document.querySelector('#room-cut-length').value=existing?.cut?.length??Math.max(.1,Math.min(1,(existing?.width||5)/3));
  document.querySelector('#room-cut-width').value=existing?.cut?.width??Math.max(.1,Math.min(1,(existing?.depth||4)/3));
  document.querySelector('#elevation-label').hidden = isRoom;
  document.querySelector('#wall-field-label').hidden = isRoom;
  document.querySelector('#edit-height').min = isRoom ? '.5' : '.05';
  document.querySelector('#edit-height').value = isRoom ? WG.ceiling(existing || room) : existing ? WG.heightOf(existing) : 1;
  document.querySelector('#edit-elevation').value = existing?.elevation ?? 0;
  document.querySelector('#edit-wall').value = existing?.wall || (!isRoom && viewMode === 'wall' ? activeWall : '');
  document.querySelector('#edit-elevation').disabled = Boolean(existing && !isRoom && movingId !== existing.id);
  document.querySelector('#edit-wall').disabled = Boolean(existing && !isRoom && movingId !== existing.id);
  document.querySelector('#delete-room').hidden = mode !== 'edit-room';
  document.querySelector('#dialog-error').textContent = '';
  document.querySelector('#save-dialog').textContent = existing ? 'Сохранить' : 'Создать';
  document.querySelector('#save-dialog').classList.remove('danger-button');
  if(isRoom)renderRoomCutPreview();
  applyFurniturePreset();
  dialog.showModal();
  document.querySelector('#edit-name').focus();
}
function askDeletion(title, description, action) {
  // Confirmation includes contents so destructive editing is explicit.
  deletionAction = action;
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-description').textContent = description;
  document.querySelector('#edit-fields').hidden = true;
  document.querySelector('#delete-room').hidden = true;
  document.querySelector('#dialog-error').textContent = '';
  document.querySelector('#save-dialog').textContent = 'Удалить';
  document.querySelector('#save-dialog').classList.add('danger-button');
  if (!dialog.open) dialog.showModal();
  document.querySelector('#cancel-dialog').focus();
}
function rotateSelected() {
  const f = currentFurniture(); if (!f || movingId !== f.id) return;
  const candidate = WG.pin({ ...f, width: f.depth, depth: f.width }, room);
  if (!fits(candidate, room)) { notify('Поворот не выполнен: мебель выйдет за контур комнаты. Сдвиньте её от стены или увеличьте комнату.'); return; }
  Object.assign(f, candidate, { rotation: (f.rotation + 90) % 360 });
  commit(`${f.name}: поворот на 90° сохранён.`);
}
for (const id of ['new-room', 'edit-room', 'new-furniture', 'edit-furniture']) document.querySelector(`#${id}`).addEventListener('click', () => openEditor(id));
document.querySelector('#rotate-furniture').addEventListener('click', rotateSelected);
for (const id of ['close-dialog', 'cancel-dialog']) document.querySelector(`#${id}`).addEventListener('click', () => dialog.close());
document.querySelector('#delete-furniture').addEventListener('click', () => {
  const f = currentFurniture(); if (!f) return;
  if (itemsOf(f).length) { notify(`В «${f.name}» есть вещи. Чтобы не потерять содержимое, сначала переместите их в другую мебель или удалите по отдельности.`); return; }
  askDeletion(`Удалить «${f.name}»?`, `Будут удалены мебель, все её отделения и вещи (${itemsOf(f).length} названий). Отменить удаление после подтверждения нельзя.`, () => {
    room.furniture.splice(room.furniture.indexOf(f), 1); selectedId = room.furniture[0]?.id || null; commit('Мебель удалена.');
  });
});
document.querySelector('#delete-room').addEventListener('click', () => {
  const target = room;
  if (room.furniture.flatMap(itemsOf).length) { dialog.close(); notify('В комнате есть вещи. Сначала перенесите их в другую комнату или удалите по отдельности. Удаление комнаты заблокировано.'); return; }
  askDeletion(`Удалить «${room.name}»?`, `Будет удалена комната со всей мебелью (${room.furniture.length}) и вещами (${room.furniture.flatMap(itemsOf).length} названий). Отменить удаление после подтверждения нельзя.`, () => {
    rooms.splice(rooms.indexOf(target), 1); room = floorRooms()[0] || emptyProjectRoom(); selectedId = room.furniture[0]?.id || null; homeOpen = !room.id; commit('Комната удалена.');
  });
});
document.querySelectorAll('[data-move]').forEach(button => button.addEventListener('click', () => {
  const f = currentFurniture(); if (!f || movingId !== f.id) return;
  const [dx, dy] = { left: [-.1, 0], right: [.1, 0], up: [0, -.1], down: [0, .1] }[button.dataset.move];
  if (viewMode === 'wall' && f.wall === activeWall) moveOnWall(f, dx, -dy); else moveObject(f, f.x + dx, f.y + dy); commit(`${f.name}: положение сохранено.`);
}));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (deletionAction) { const action = deletionAction; deletionAction = null; action(); dialog.close(); return; }
  const error = document.querySelector('#dialog-error');
  const name = document.querySelector('#edit-name').value.trim();
  const width = document.querySelector('#edit-width').valueAsNumber;
  const depth = document.querySelector('#edit-depth').valueAsNumber;
  if (!name || name.length > 60) { error.textContent = 'Введите название от 1 до 60 символов.'; return; }
  if (![width, depth].every(n => Number.isFinite(n) && n >= .1 && n <= 30)) { error.textContent = 'Укажите оба размера от 0,1 до 30 метров.'; return; }
  const height = document.querySelector('#edit-height').valueAsNumber;
  const elevation = document.querySelector('#edit-elevation').valueAsNumber;
  const wall = document.querySelector('#edit-wall').value || null;
  const isRoom = editorMode.endsWith('room');
  const cut=isRoom?roomCutFromEditor():null;
  if(isRoom&&!RG.validCut({width,depth,cut})){error.textContent='Вырез должен оставлять не менее 0,1 м по длине и ширине комнаты.';return;}
  const door = isRoom && !automaticRoomDoor ? doorFromEditor() : null;
  if(isRoom&&!RG.validDoor({width,depth,cut},door)){error.textContent='Дверь не помещается на целой части стены. Измените стену, отступ или размер проёма.';return;}
  if (!Number.isFinite(height) || height < (isRoom ? .5 : .05) || height > 10) { error.textContent = isRoom ? 'Высота стен: от 0,5 до 10 м.' : 'Высота предмета: от 0,05 до 10 м.'; return; }
  if (!isRoom && (!Number.isFinite(elevation) || elevation < 0 || elevation + height > WG.ceiling(room) + 1e-8)) { error.textContent = 'Высота предмета и отступ от пола должны помещаться под потолком.'; return; }
  if (isRoom) {
    const existing = editorMode === 'edit-room' ? room : null;
    if (!existing && rooms.length >= limits.rooms) { error.textContent = `В проекте может быть не более ${limits.rooms} комнат.`; return; }
    const floor = Number(roomFloor.value);
    if (!activeBuilding().floors.includes(floor)) { error.textContent = 'Выберите этаж.'; return; }
    const rect = roomPlacement.value === 'unplaced' ? null : planRoom({ width, depth }, floor, existing);
    if (!rect && roomPlacement.value !== 'unplaced') {
      error.textContent = roomPlacement.value === 'auto'
        ? 'На выбранном этаже не нашлось места. Измените размеры, задайте координаты или выберите «Пока без места на плане».'
        : 'Проверьте отступы. Комната должна быть внутри контура и не пересекать другие комнаты этого этажа.';
      return;
    }
    const next = existing ?? { id: `room-${crypto.randomUUID()}`, buildingId: activeBuildingId, furniture: [] };
    const resized = { ...next, width, depth, cut, wallHeight: height };
    const conflicts = next.furniture.filter(f => !WG.valid(WG.pin(f, resized), resized));
    if (conflicts.length) { error.textContent = `За новыми границами: ${conflicts.map(f => f.name).join(', ')}. Переместите мебель или увеличьте комнату.`; return; }
    Object.assign(next, { name, width, depth, floor, wallHeight: height });
    if (rect) next.buildingRect = rect; else delete next.buildingRect;
    if (cut) next.cut = cut; else delete next.cut;
    if (!automaticRoomDoor) next.door = door;
    next.furniture.forEach(f => Object.assign(f, WG.pin(f, next)));
    if (!existing) {
      rooms.push(next);
      movingId = null; selectedId = null; homeOpen = false; viewMode = 'top';
    }
    setActiveRoom(next);
  } else {
    const existing = editorMode === 'edit-furniture' ? currentFurniture() : null;
    if (!existing && room.furniture.length >= limits.furniturePerRoom) {
      error.textContent = `В комнате может быть не более ${limits.furniturePerRoom} предметов мебели.`; return;
    }
    let candidate = WG.pin({ x: existing?.x || 0, y: existing?.y || 0, width, depth, wall, height, elevation }, room);
    if(!existing&&!fits(candidate,room))candidate=RG.place(candidate,room);
    if (!candidate||!fits(candidate, room)) { error.textContent = 'Мебель не помещается в комнате в этом положении. Уменьшите размеры или сначала переместите её.'; return; }
    const type = document.querySelector('#edit-type').value;
    if (existing) Object.assign(existing, candidate, { name, type });
    else { const f = { id: `furniture-${crypto.randomUUID()}`, name, type, ...candidate, rotation: 0, sections: [] }; room.furniture.push(f); selectedId = f.id;movingId=f.id; }
  }
  if (!isRoom && wall) { activeWall = wall; }
  dialog.close(); commit('Изменения сохранены в этом браузере.');
});

const contentDialog = document.querySelector('#content-dialog');
let contentMode = null;
let contentTarget = null;
let contentSection = null;
let contentFurniture = null;
let locationChoices = [];
const contentPhoto = RoomoryPhotos.picker(contentDialog.querySelector('form'), document.querySelector('#content-location').closest('label'));

function writeItem(target, fields, { furniture, section }, source = section) {
  const from = source?.items ?? quickItems;
  const to = section?.items ?? quickItems;
  if (section && (!target || from !== to) && to.length >= limits.itemsPerSection) {
    return `В этом месте уже ${limits.itemsPerSection} записей. Выберите другое место хранения.`;
  }
  if (!target && RoomoryData.summary({ rooms, quickItems }).items >= limits.itemsPerProject) {
    return `В проекте может быть не более ${limits.itemsPerProject} записей вещей.`;
  }
  const index = target ? from.indexOf(target) : -1;
  if (target && index < 0) return 'Запись изменилась. Откройте вещь заново.';
  const previousSection = furniture?.lastSectionId;
  const item = { ...(target ?? { id: 'item-' + crypto.randomUUID() }), ...fields };
  if (!item.photo) delete item.photo;
  if (section && !target) {
    item.icon = '▣';
    furniture.lastSectionId = section.id;
  }
  if (target) from.splice(index, 1);
  const position = target && from === to ? index : to.length;
  to.splice(position, 0, item);

  // Try the real storage quota before closing the editor. Leave room for backup metadata.
  if (!target || item.photo !== target.photo) {
    try {
      const json = JSON.stringify(projectSnapshot());
      if (storageReadFailed || new Blob([json]).size > RoomoryData.MAX_BYTES - 4096) throw new Error();
      localStorage.setItem(STORAGE_KEY, json);
    } catch {
      to.splice(position, 1);
      if (target) from.splice(index, 0, target);
      if (furniture && !target) furniture.lastSectionId = previousSection;
      if (!item.photo) return 'Не удалось сохранить вещь. Проверьте свободное место в браузере.';
      return 'Не удалось сохранить фото. Проверьте свободное место или уберите фото и повторите попытку.';
    }
  }
  return '';
}
function openContent(mode, target = null, section = null) {
  contentMode = mode; contentTarget = target; contentSection = target ? section : null; contentFurniture = currentFurniture();
  if (!contentFurniture) return;
  ensureSections(contentFurniture);
  document.querySelector('#content-title').textContent = mode === 'section' ? (target ? 'Место хранения' : 'Новое место хранения') : (target ? 'Редактировать вещь' : 'Добавить вещь');
  const description = document.querySelector('#content-description');
  description.textContent = mode === 'section'
    ? 'Полка, ящик или отделение. При удалении места вещи останутся в этой мебели без отдельной полки.'
    : target ? 'Чтобы переместить вещь, выберите другое место хранения.' : '';
  description.hidden = !description.textContent;
  document.querySelector('#content-name-label').textContent = mode === 'item' ? 'Название вещи' : 'Название';
  document.querySelector('#content-name').value = target?.name ?? '';
  document.querySelector('#content-name').maxLength = mode === 'section' ? 60 : 80;
  document.querySelector('#item-fields').hidden = mode === 'section';
  prepareBatch(contentDialog, mode === 'item' && !target);
  contentPhoto.reset(target?.photo);
  document.querySelector('#content-quantity').value = target?.quantity || 1;
  document.querySelector('#content-note').value = target?.note || '';
  document.querySelector('#content-tags').value = target?.tags?.join(', ') || '';
  document.querySelector('#remove-content').hidden = !target;
  document.querySelector('#content-error').textContent = '';
  const moveOther = document.querySelector('#content-move-other');
  moveOther.hidden = mode !== 'item' || !target || !rooms.some(r => r.furniture.some(f => f !== contentFurniture));
  moveOther.setAttribute('aria-expanded', 'false');
  moveOther.textContent = 'Перенести в другую мебель';
  if (mode === 'item') fillContentLocations(false, section ?? preferredSection(contentFurniture));
  contentDialog.showModal(); document.querySelector('#content-name').focus();
}
function fillContentLocations(includeOther, initialSection) {
  const select = document.querySelector('#content-location');
  select.replaceChildren();
  locationChoices = [];
  function addLocations(group, candidateRoom, furniture) {
    for (const section of furniture.sections) {
      const label = furniture === contentFurniture ? section.name : `${roomPath(candidateRoom)} → ${furniture.name} → ${section.name}`;
      group.append(new Option(label, String(locationChoices.length)));
      locationChoices.push({ room: candidateRoom, furniture, section });
    }
  }
  addLocations(select, room, contentFurniture);
  if (includeOther) {
    const other = element('optgroup');
    other.label = 'Другая мебель';
    for (const candidateRoom of rooms) {
      for (const furniture of candidateRoom.furniture) {
        if (furniture !== contentFurniture) addLocations(other, candidateRoom, furniture);
      }
    }
    select.append(other);
  }
  select.value = String(locationChoices.findIndex(location => location.section === initialSection));
}
document.querySelector('#content-move-other').addEventListener('click', event => {
  const button = event.currentTarget;
  const select = document.querySelector('#content-location');
  if (button.getAttribute('aria-expanded') === 'false') {
    const selected = locationChoices[select.value]?.section ?? contentSection;
    fillContentLocations(true, selected);
    button.setAttribute('aria-expanded', 'true');
    button.textContent = 'Выбрать новое место';
  }
  select.focus();
});
for (const id of ['close-content', 'cancel-content']) document.querySelector(`#${id}`).addEventListener('click', () => contentDialog.close());
document.querySelector('#add-section').addEventListener('click', () => openContent('section'));
document.querySelector('#add-item').addEventListener('click', () => openContent('item'));
document.querySelector('#content-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = document.querySelector('#content-name').value.trim();
  const error = document.querySelector('#content-error');
  const max = contentMode === 'section' ? 60 : 80;
  if (!name || name.length > max) { error.textContent = `Введите название от 1 до ${max} символов.`; return; }
  if (contentMode === 'section') {
    if (contentFurniture.sections.some(s => s !== contentTarget && s.name.toLocaleLowerCase('ru') === name.toLocaleLowerCase('ru'))) { error.textContent = 'Такое место хранения уже есть в этой мебели.'; return; }
    if (!contentTarget && contentFurniture.sections.filter(s => !s.system).length >= limits.customSectionsPerFurniture) {
      error.textContent = `В одном предмете мебели может быть не более ${limits.customSectionsPerFurniture} пользовательских мест хранения.`; return;
    }
    if (contentTarget) contentTarget.name = name;
    else contentFurniture.sections.splice(contentFurniture.sections.length - 1, 0, { id: `section-${crypto.randomUUID()}`, name, items: [] });
  } else {
    const quantity = document.querySelector('#content-quantity').valueAsNumber;
    const note = document.querySelector('#content-note').value.trim();
    let tags;
    try { tags = RoomoryData.normalizeTags(document.querySelector('#content-tags').value.split(',')); }
    catch (invalid) { error.textContent = invalid.message; return; }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999999) { error.textContent = 'Количество должно быть целым числом от 1 до 999999.'; return; }
    if (note.length > 1000) { error.textContent = 'Заметка должна быть не длиннее 1000 символов.'; return; }
    const location = locationChoices[document.querySelector('#content-location').value];
    if (!location) { error.textContent = 'Выберите место хранения.'; return; }
    error.textContent = writeItem(contentTarget, { name, quantity, note, tags, photo: contentPhoto.value }, location, contentSection);
    if (error.textContent) return;
    if (location.furniture !== contentFurniture) {
      movingId = null;
      setActiveRoom(location.room); plotOpen = false; selectedId = location.furniture.id; homeOpen = false;
      if (location.furniture.wall) { activeWall = location.furniture.wall; viewMode = 'wall'; } else viewMode = 'top';
    }
  }
  const more = contentMode === 'item' && !contentTarget && event.submitter?.classList.contains('save-another');
  if (!more) contentDialog.close();
  commit('Содержимое сохранено в этом браузере.');
  if (more) nextItem(contentDialog, 'content', contentPhoto, name);
});
document.querySelector('#remove-content').addEventListener('click', () => {
  if (!contentTarget) return;
  const target = contentTarget, section = contentSection, f = contentFurniture;
  if (contentMode === 'section') {
    const unassigned = f.sections.find(s => s.system);
    if (unassigned.items.length + target.items.length > limits.itemsPerSection) {
      document.querySelector('#content-error').textContent = 'В группе «Без отдельной полки» не хватит места. Перед удалением перенесите часть вещей в другое место хранения.';
      return;
    }
    contentDialog.close();
    askDeletion(`Убрать место «${target.name}»?`, `Все записи (${target.items.length}) будут перенесены в «Без отдельной полки» внутри этой же мебели. Содержимое не удаляется.`, () => {
      unassigned.items.push(...target.items);
      f.sections.splice(f.sections.indexOf(target), 1);
      if (f.lastSectionId === target.id) delete f.lastSectionId;
      commit('Место хранения удалено. Все вещи сохранены без отдельной полки.');
    });
  } else {
    contentDialog.close();
    askDeletion(`Удалить вещь «${target.name}»?`, `Будет удалена запись и всё указанное количество (${target.quantity} шт.). Мебель и остальные вещи сохранятся.`, () => {
      section.items.splice(section.items.indexOf(target), 1); commit('Вещь удалена.');
    });
  }
});
rooms.forEach(r => r.furniture.forEach(ensureSections));

function projectSnapshot() {
  return { version: 1, plot, trees, buildings, activeBuildingId, activeFloor, rooms, quickItems, roomId: homeOpen ? null : room.id, selectedId: homeOpen ? null : selectedId };
}
function exportProject() {
  try {
    const project = RoomoryData.validate(projectSnapshot());
    const backup = { format: 'roomory-backup', createdAt: new Date().toISOString(), ...project };
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    if (blob.size > RoomoryData.MAX_BYTES) throw new Error('Копия превышает лимит 5 МБ. Сократите объём проекта перед экспортом.');
    const url = URL.createObjectURL(blob);
    const link = element('a'); link.href = url; link.download = `roomory-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Резервная копия JSON подготовлена. Проверьте папку загрузок браузера.');
  } catch (error) { notify(`Не удалось экспортировать проект: ${error.message}`); }
}
const importDialog = document.querySelector('#import-dialog');
const importFile = document.querySelector('#import-file');
let pendingImport = null;
let importGeneration = 0;
function previewProjectReplacement(project, source, title = 'Восстановить резервную копию?') {
  pendingImport = project;
  const count = RoomoryData.summary(project);
  document.querySelector('#import-title').textContent = title;
  document.querySelector('#import-summary').textContent =
    `${source} · Участок ${format(project.plot.width)} × ${format(project.plot.depth)} м · Построек ${project.buildings.length} · Комнат ${count.rooms} · Мебели ${count.furniture} · Вещей ${count.items}`;
  document.querySelector('#import-error').textContent = '';
  importDialog.showModal();
  document.querySelector('#cancel-import').focus();
}
for (const id of ['export-project', 'export-before-import']) document.querySelector(`#${id}`).addEventListener('click', exportProject);
document.querySelector('#import-project').addEventListener('click', () => { importFile.value = ''; importFile.click(); });
importFile.addEventListener('change', async () => {
  const generation = ++importGeneration;
  pendingImport = null;
  const file = importFile.files?.[0]; if (!file) return;
  try {
    if (file.size > RoomoryData.MAX_BYTES) throw new Error('Файл слишком большой. Максимальный размер — 5 МБ.');
    const parsed = RoomoryData.parse(await file.text(), true);
    if (generation !== importGeneration) return;
    previewProjectReplacement(parsed, file.name);
    notify('Файл проверен. Подтвердите замену или отмените импорт.');
  } catch (error) { if (generation === importGeneration) notify(`Импорт отменён: ${error.message} Текущий проект не изменён.`); }
});
document.querySelector('#cancel-import').addEventListener('click', () => importDialog.close());
importDialog.addEventListener('close', () => { const cancelled = pendingImport !== null; pendingImport = null; if (cancelled) notify('Импорт отменён. Текущий проект не изменён.'); });
document.querySelector('#confirm-import').addEventListener('click', () => {
  if (!pendingImport) return;
  const next = pendingImport;
  const returnToInventory = !welcomeScreen.hidden;
  try {
    // Persist first: a quota/storage error leaves the current in-memory project intact.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch { document.querySelector('#import-error').textContent = 'Браузер не смог сохранить копию. Проект не заменён. Освободите место или разрешите локальное хранение.'; return; }
  movingId = null;
  trees.splice(0,trees.length,...next.trees); plot = next.plot; buildings.splice(0, buildings.length, ...next.buildings); activeBuildingId = next.activeBuildingId; plotOpen = false; estateMovingId = null;
  activeFloor = next.activeFloor;
  quickItems = next.quickItems ?? [];
  closeInventory(true);
  rooms.splice(0, rooms.length, ...next.rooms);
  room = rooms.find(candidate => candidate.id === next.roomId) || emptyProjectRoom(); selectedId = next.selectedId; homeOpen = !room.id;
  pendingImport = null; importDialog.close(); storageReadFailed = false; document.querySelector('#storage-status').hidden = true;
  commit('Резервная копия восстановлена. Участок, постройки, комнаты и вещи сохранены.');
  if (returnToInventory) showWelcome();
});

// Both views edit the same furniture records; a wall is a projection, not a copy.
function moveOnWall(f, du, dz) {
  const p = WG.project(f, room);
  const u = snapWithin(p.u + du, WG.length(room, f.wall) - p.span);
  const z = snapWithin(p.z + dz, WG.ceiling(room) - p.height);
  const next=WG.fromWall(f,room,u,z);if(WG.valid(next,room))Object.assign(f,next);
}
function wallButton(wall, className) {
  const button = element('button', className, WG.labels[wall].slice(-1));
  button.type = 'button'; button.dataset.wall = wall;
  button.setAttribute('aria-label', `Проработать: ${WG.labels[wall]}`);
  button.title = WG.labels[wall];
  button.addEventListener('click', () => { activeWall = wall; viewMode = 'wall'; homeOpen = false; renderRoom(); });
  return button;
}
function drawMiniPlan(container, targetRoom, interactive = true) {
  container.replaceChildren();container.style.clipPath=targetRoom.cut?RG.clip(targetRoom):''; container.style.aspectRatio = `${targetRoom.width} / ${targetRoom.depth}`;
  targetRoom.furniture.forEach(f => {
    const node = element(interactive ? 'button' : 'span', `mini-object${f.id === selectedId && targetRoom === room ? ' is-selected' : ''}`);
    node.dataset.id = f.id;
    node.style.left = `${f.x / targetRoom.width * 100}%`; node.style.top = `${f.y / targetRoom.depth * 100}%`;
    node.style.width = `${f.width / targetRoom.width * 100}%`; node.style.height = `${f.depth / targetRoom.depth * 100}%`;
    if (interactive) { node.type = 'button'; node.setAttribute('aria-label', `На плане: ${f.name}`); node.addEventListener('click', () => { if (f.wall) activeWall = f.wall; selectFurniture(f.id); }); }
    container.append(node);
  });
  if (interactive) Object.keys(WG.labels).forEach(wall => container.append(wallButton(wall, `mini-wall side-${wall}${activeWall === wall ? ' active' : ''}`)));
}
function renderWallView() {
  const wallView = viewMode === 'wall' && Boolean(room.id);
  document.querySelector('#view-top').setAttribute('aria-pressed', String(!wallView));
  document.querySelector('#view-wall').setAttribute('aria-pressed', String(wallView));
  document.querySelector('#view-wall').disabled = !room.id;
  document.querySelector('#wall-tools').hidden = !wallView;
  document.querySelector('#wall-workspace').hidden = !wallView;
  document.querySelector('.plan-stage').hidden = wallView;
  document.querySelector('#room-title').textContent = wallView ? WG.labels[activeWall] : 'План сверху';
  document.querySelector('.card-header p').textContent = wallView ? 'Вид из центра комнаты' : `Вид сверху · длина ${format(room.width)} × ширина ${format(room.depth)} м`;
  const plan = document.querySelector('#floor-plan');
  plan.querySelectorAll('.top-wall').forEach(node => node.remove());
  if (room.id) Object.keys(WG.labels).forEach(wall => plan.append(wallButton(wall, `top-wall side-${wall}`)));
  const tabs = document.querySelector('#wall-tabs'); tabs.replaceChildren();
  Object.keys(WG.labels).forEach(wall => {
    const button = wallButton(wall, 'wall-tab'); button.textContent = WG.labels[wall]; button.setAttribute('aria-pressed', String(wall === activeWall)); tabs.append(button);
  });
  if (!wallView) return;
  const elevation = document.querySelector('#wall-elevation'); elevation.replaceChildren();
  const span = WG.length(room, activeWall), ceiling = WG.ceiling(room);
  elevation.style.aspectRatio = `${span} / ${ceiling}`;
  elevation.style.width = `min(100%, ${400 * span / ceiling}px)`;
  elevation.style.backgroundSize = `${.5 / span * 100}% ${.5 / ceiling * 100}%`;
  const blocked=RG.blockedWall(room,activeWall);if(blocked){const gap=element('div','wall-cut-gap','Вырез комнаты');gap.style.left=`${blocked.u/span*100}%`;gap.style.width=`${blocked.span/span*100}%`;elevation.append(gap);}
  const objects = room.furniture.filter(f => f.wall === activeWall);
  document.querySelector('#wall-empty').hidden = objects.length > 0;
  document.querySelector('#wall-dimensions').textContent = `${format(span)} × ${format(ceiling)} м`;
  objects.forEach(f => {
    const p = WG.project(f, room);
    const button = element('button', `wall-object ${f.type}${f.id === selectedId ? ' is-selected' : ''}${f.id === selectedId && foundItemId ? ' is-match' : ''}${p.height < .3 ? ' is-shelf' : ''}`);
    button.type = 'button'; button.dataset.id = f.id;
    button.style.left = `${p.u / span * 100}%`; button.style.bottom = `${p.z / ceiling * 100}%`;
    button.style.width = `${p.span / span * 100}%`; button.style.height = `${p.height / ceiling * 100}%`;
    button.setAttribute('aria-label', `${f.name}, ${WG.labels[activeWall]}, от пола ${format(p.z)} м`);
    button.title = `${f.name} · ${format(p.z)} м от пола`;
    button.classList.toggle('is-movable', movingId === f.id);
    button.setAttribute('aria-pressed', String(f.id === selectedId));
    button.append(element('span', 'wall-object-name', f.name), element('span', 'wall-object-height', `${format(p.z)} м от пола`));
    button.addEventListener('click', () => selectFurniture(f.id));
    attachWallDrag(button, f);
    elevation.append(button);
  });
  drawMiniPlan(document.querySelector('#wall-minimap'), room);
  const directions = { north: 'A — верхняя сторона плана. Слева направо: D → B.', east: 'B — правая сторона плана. Слева направо: A → C.', south: 'C — нижняя сторона плана. Слева направо: B → D.', west: 'D — левая сторона плана. Слева направо: C → A.' };
  document.querySelector('#wall-direction').textContent = directions[activeWall];
  const f = currentFurniture();
  document.querySelector('#attach-selected').disabled = !f || f.wall === activeWall || movingId !== f.id;
  document.querySelector('#attach-selected').textContent = f ? `Привязать «${f.name}» к ${WG.labels[activeWall].slice(-1)}` : 'Выберите мебель на мини-плане';
}
function attachWallDrag(button, f) {
  let start = null; button.style.touchAction = movingId === f.id ? 'none' : 'auto';
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || movingId !== f.id) return;
    const p = WG.project(f, room), bounds = document.querySelector('#wall-elevation').getBoundingClientRect();
    start = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, u: p.u, z: p.z, width: bounds.width, height: bounds.height, moved: false, original: { ...f } };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove', event => {
    if (!start || event.pointerId !== start.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 4) return;
    start.moved = true;
    const p = WG.project(f, room);
    const u = snapWithin(start.u + dx / start.width * WG.length(room, f.wall), WG.length(room, f.wall) - p.span);
    const z = snapWithin(start.z - dy / start.height * WG.ceiling(room), WG.ceiling(room) - p.height);
    const next=WG.fromWall(f,room,u,z);if(!WG.valid(next,room))return;Object.assign(f,next);
    selectedId = f.id;
    button.style.left = `${u / WG.length(room, f.wall) * 100}%`; button.style.bottom = `${z / WG.ceiling(room) * 100}%`;
    button.querySelector('.wall-object-height').textContent = `${format(z)} м от пола`; renderDetails();
  });
  function finish(event, cancel) {
    if (!start || start.pointerId !== event.pointerId) return;
    const moved = start.moved; if (cancel) Object.assign(f, start.original); start = null;
    if (moved) { commit(cancel ? 'Перемещение отменено.' : 'План и стена обновлены.'); focusFurniture(); }
  }
  button.addEventListener('pointerup', e => finish(e, false)); button.addEventListener('pointercancel', e => finish(e, true));
  button.addEventListener('keydown', event => {
    const delta = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[event.key];
    if (!delta || movingId !== f.id) return; event.preventDefault(); selectedId = f.id; moveOnWall(f, ...delta); commit('План и стена обновлены.'); focusFurniture();
  });
}
function openBuilding(id, floor = id === activeBuildingId ? activeFloor : 1) {
  activeBuildingId = id; activeFloor = floor;
  plotOpen = false; homeOpen = true; movingId = null; estateMovingId = null; foundItemId = null;
  room = emptyProjectRoom(); selectedId = null;
  closeInventory();
  saveSelection(); renderRoom();
}
const floorNavigation = document.querySelector('#floor-navigation');
floorNavigation.addEventListener('change', () => openBuilding(activeBuildingId, Number(floorNavigation.value)));

function renderFloorPlan(building, ownRooms) {
  const overview = document.querySelector('#building-floor-overview');
  overview.hidden = !homeOpen || plotOpen;
  if (overview.hidden) return;
  overview.replaceChildren();
  const header = element('div', 'floor-plan-heading');
  const actions = element('div', 'floor-plan-actions');
  actions.append(estateButton('＋ Добавить комнату', () => openEditor('new-room'), 'primary-button add-button'),
    estateButton('＋ Добавить этаж', () => {
      let nextFloor = 2;
      while (building.floors.includes(nextFloor)) nextFloor++;
      building.floors.push(nextFloor);
      building.floors.sort((a, b) => a - b);
      openBuilding(building.id, nextFloor);
      document.querySelector('#floor-navigation').focus({ preventScroll: true });
    }, 'add-button'));
  if (activeFloor !== 1 && !ownRooms.length) {
    actions.append(estateButton('Удалить пустой этаж', () => {
      building.floors.splice(building.floors.indexOf(activeFloor), 1);
      openBuilding(building.id, 1);
      document.querySelector('#floor-navigation').focus({ preventScroll: true });
    }));
  }
  const heading = element('h2', '', floorLabel(activeFloor));
  header.append(heading, actions);
  overview.append(header);

  const placed = ownRooms.filter(candidate => candidate.buildingRect);
  if (!placed.length) {
    if (!ownRooms.length) overview.append(element('p', 'floor-hint', 'Добавьте первую комнату, чтобы расставить мебель и указать, где лежат вещи.'));
    return;
  }
  const plan = element('div', 'floor-preview');
  plan.id = 'floor-preview';
  plan.hidden = true;
  const layout = element('div', 'building-room-plan');
  drawBuildingRooms(layout, building, placed, selectRoom);
  plan.append(layout);
  if (placed.length !== ownRooms.length) {
    plan.append(element('p', 'floor-hint', 'Комнаты без места на плане доступны в списке ниже.'));
  }
  const toggle = estateButton('Показать план', () => {
    plan.hidden = !plan.hidden;
    toggle.textContent = plan.hidden ? 'Показать план' : 'Скрыть план';
    toggle.setAttribute('aria-expanded', String(!plan.hidden));
  });
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', plan.id);
  actions.prepend(toggle);
  overview.append(plan);
}
function renderHome() {
  const ownRooms = floorRooms(), building = activeBuilding();

  const workspace = document.querySelector('#workspace'); workspace.classList.toggle('home-view', homeOpen && !plotOpen);
  document.querySelector('#home-overview').hidden = !homeOpen || plotOpen;
  document.querySelector('#home-illustration').hidden = !homeOpen || plotOpen;
  document.querySelector('#home-illustration h1').textContent = building.name;
  document.querySelector('#home-illustration').classList.toggle('outbuilding-hero', building.id !== 'main-house');
  document.querySelector('#home-overview').setAttribute('aria-label', `${building.name}, ${floorLabel(activeFloor)}, комнаты`);
  document.querySelector('#home-button').setAttribute('aria-pressed', String(!plotOpen && activeBuildingId === 'main-house'));
  document.querySelector('#page-title').textContent = homeOpen ? building.name : room.name;
  document.querySelector('.room-summary>span').textContent = homeOpen ? 'общая площадь комнат' : 'площадь комнаты';
  document.querySelector('#room-area').textContent = homeOpen ? `${format(ownRooms.reduce((sum, r) => sum + RG.area(r), 0))} м²` : `${format(RG.area(room))} м²`;
  document.querySelector('#breadcrumb-building').textContent = plotOpen ? 'Мой участок' : building.name;
  document.querySelector('#breadcrumb-room').textContent = plotOpen ? 'Обзор' : homeOpen ? floorLabel(activeFloor) : `${floorLabel(activeFloor)} / ${room.name}`;
  renderFloorPlan(building, ownRooms);
  const overview = document.querySelector('#home-overview'); overview.replaceChildren();
  ownRooms.forEach(candidate => {
    const card = element('button', 'home-room-card'); card.type = 'button';
    const preview = element('div', 'home-mini-plan'); preview.setAttribute('aria-hidden', 'true'); drawMiniPlan(preview, candidate, false);
    const arrow = element('span', 'home-open', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    const count = candidate.furniture.flatMap(itemsOf).length;
    card.append(preview, element('h2', '', candidate.name), element('p', '', `${format(RG.area(candidate))} м² · ${count} ${itemWord(count)}`), arrow);
    card.addEventListener('click', () => selectRoom(candidate.id)); overview.append(card);
  });
}
document.querySelector('#home-button').addEventListener('click', () => openBuilding('main-house'));
document.querySelector('#view-top').addEventListener('click', () => { viewMode = 'top'; renderRoom(); });
document.querySelector('#view-wall').addEventListener('click', () => { viewMode = 'wall'; const f = currentFurniture(); if (f?.wall) activeWall = f.wall; renderRoom(); });
document.querySelector('#show-object-wall').addEventListener('click', () => { const f = currentFurniture(); if (!f?.wall) return; activeWall = f.wall; viewMode = 'wall'; renderRoom(); });
document.querySelector('#add-wall-shelf').addEventListener('click', () => {
  openEditor('new-furniture');
  document.querySelector('#dialog-title').textContent = 'Настенная полка';
  lastPresetName = 'Полка';
  document.querySelector('#edit-name').value = lastPresetName; document.querySelector('#edit-type').value = 'wall-shelf';
  document.querySelector('#edit-width').value = ['north', 'south'].includes(activeWall) ? 1.2 : .3;
  document.querySelector('#edit-depth').value = ['north', 'south'].includes(activeWall) ? .3 : 1.2;
  document.querySelector('#edit-height').value = .08; document.querySelector('#edit-elevation').value = Math.min(1.4, Math.max(0, WG.ceiling(room) - .08));
});
document.querySelector('#attach-selected').addEventListener('click', () => {
  const f = currentFurniture(); if (!f || movingId !== f.id) return;
  openEditor('edit-furniture');
  document.querySelector('#dialog-title').textContent = 'Разместить на стене';
  document.querySelector('#dialog-description').textContent = 'Укажите высоту нижнего края над полом. 0 м — предмет стоит на полу у стены. Для навесной полки задайте высоту крепления. План сверху обновится после сохранения.';
  document.querySelector('#edit-wall').value = activeWall;
  document.querySelector('#edit-elevation').focus();
});
document.querySelector('#toggle-move').addEventListener('click', () => {
  const f = currentFurniture(); if (!f) return;
  movingId = movingId === f.id ? null : f.id;
  renderDetails(); renderWallView();
});
function animateNavigation() {
  const spaceKey = plotOpen ? 'plot' : homeOpen ? activeBuildingId : room.id;
  const routeKey = plotOpen ? 'plot' : homeOpen ? activeBuildingId : `${room.id}:${viewMode}:${viewMode === 'wall' ? activeWall : ''}`;
  if (routeKey === lastRouteKey) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (lastRouteKey !== null && !reduce) {
    const targets = plotOpen ? ['#plot-illustration','#plot-workspace'] : homeOpen ? ['#home-illustration', '#building-floor-overview', '#home-overview'] : ['.page-heading', '.workspace-grid'];
    targets.forEach((selector, index) => {
      const node = document.querySelector(selector);
      node.getAnimations().forEach(animation => animation.cancel());
      node.animate([{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 260, delay: index * 30, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' });
    });
  }
  if (lastSpaceKey !== null && spaceKey !== lastSpaceKey) window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
  lastRouteKey = routeKey; lastSpaceKey = spaceKey;
}
// Plot editor. Existing room/furniture editors remain scoped to activeBuildingId.
const estateDialog = document.querySelector('#estate-dialog');
let estateEdit = null;
function estateButton(text, action, className = '') {
  const button = element('button', className, text); button.type = 'button'; button.addEventListener('click', action); return button;
}
function footprint(node, b) {
  node.replaceChildren();
  if(RoomoryEstate.isCurved(b)){const part=element('span','building-part');Object.assign(part.style,{inset:'0',clipPath:RoomoryEstate.clip(b)});node.append(part);return;}
  RoomoryEstate.parts({ ...b, x:0, y:0, width:1, depth:1 }).forEach(p => {
    const part = element('span', 'building-part');
    Object.assign(part.style, { left:`${p.x*100}%`, top:`${p.y*100}%`, width:`${p.width*100}%`, height:`${p.depth*100}%` }); node.append(part);
  });
}
function renderEstate() {
  document.querySelector('#workspace').classList.toggle('plot-view', plotOpen);
  document.querySelector('#plot-workspace').hidden = !plotOpen;
  document.querySelector('#plot-illustration').hidden = !plotOpen;
  document.querySelector('#plot-button').setAttribute('aria-pressed', String(plotOpen));
  document.querySelector('#room-navigation').hidden = plotOpen;
  document.querySelector('.rooms-heading').hidden = plotOpen;
  document.querySelector('#new-room').hidden = plotOpen || homeOpen;
  document.querySelector('#floor-navigation-label').hidden = plotOpen;
  setFloorOptions(floorNavigation, activeBuilding(), activeFloor);
  document.querySelector('#new-room').title = `Добавить комнату в «${activeBuilding().name}», ${floorLabel(activeFloor)}`;
  const nav = document.querySelector('#building-navigation'); nav.replaceChildren();nav.hidden=!plotOpen&&activeBuildingId==='main-house';
  buildings.filter(b => b.id !== 'main-house').forEach(b => {
    const button = estateButton('', () => openBuilding(b.id), 'building-nav');
    button.append(element('span', '', b.kind === 'garage' ? '▱' : '⌂'), element('span', '', b.name), element('small', '', rooms.filter(r => r.buildingId === b.id).length));
    button.setAttribute('aria-pressed', String(!plotOpen && activeBuildingId === b.id)); nav.append(button);
  });
  document.querySelector('#plot-dimensions').textContent = `Длина ${format(plot.width)} × ширина ${format(plot.depth)} м`;
  const plan = document.querySelector('#plot-plan'); plan.replaceChildren();
  plan.style.aspectRatio = `${plot.width} / ${plot.depth}`;
  plan.style.width = `min(100%, ${520*plot.width/plot.depth}px)`;
  plan.style.backgroundSize = `${100/plot.width}% ${100/plot.depth}%`;
  renderTrees(plan);
  const list = document.querySelector('#plot-building-list'); list.replaceChildren();
  buildings.forEach(b => {
    const moving = estateMovingId === b.id;
    const button = estateButton('', () => { if (!button.suppressClick && !moving) openBuilding(b.id); }, `plot-building kind-${b.kind}${moving ? ' is-moving' : ''}`);
    button.dataset.buildingId = b.id;
    button.setAttribute('aria-label', `${b.name}, ${format(b.width)} × ${format(b.depth)} м, ${moving ? 'перемещение стрелками' : 'открыть комнаты'}`);
    Object.assign(button.style, { left:`${b.x/plot.width*100}%`, top:`${b.y/plot.depth*100}%`, width:`${b.width/plot.width*100}%`, height:`${b.depth/plot.depth*100}%`, touchAction:moving?'none':'auto' });
    const shape = element('span', 'building-footprint'); footprint(shape,b);
    const label = element('span','building-label'); label.append(element('strong','',b.name), element('small','',`${format(b.width)} × ${format(b.depth)} м`));
    button.append(shape,label); attachBuildingMovement(button,b); plan.append(button);
    const card = element('section', `estate-building-card${moving ? ' is-moving' : ''}`);
    const title = estateButton(b.name, () => openBuilding(b.id), 'estate-building-title');
    const own = rooms.filter(r => r.buildingId === b.id);
    const itemCount = own.reduce((total, r) =>
      total + r.furniture.reduce((count, f) => count + itemsOf(f).length, 0), 0);
    card.append(title, element('p', 'building-storage-count', `Комнат: ${own.length} · Вещей: ${itemCount}`));
    const actions = element('div','estate-actions');
    actions.append(estateButton('Параметры',()=>openEstate(b.id)), estateButton(moving?'Зафиксировать':'Переместить',()=>{estateMovingId=moving?null:b.id;renderEstate(); if(!moving) document.querySelector(`[data-building-id="${b.id}"]`)?.focus({preventScroll:true});}));
    if (moving) {
      const controls = element('div','estate-move-controls');
      [['←',-.5,0],['↑',0,-.5],['↓',0,.5],['→',.5,0]].forEach(([label,dx,dy])=>{const arrow=estateButton(label,()=>moveBuilding(b,dx,dy));arrow.setAttribute('aria-label',`${b.name}: сдвинуть ${label} на 0,5 м`);controls.append(arrow);});
      controls.append(estateButton('↶ Влево',()=>rotateBuilding(b,-90)),estateButton('Вправо ↷',()=>rotateBuilding(b,90)));
      card.append(element('p','estate-move-hint','Перетащите на плане или используйте стрелки. Шаг 0,5 м.'),controls);
    }
    card.append(actions);
    if (b.id !== 'main-house') card.append(estateButton('Удалить постройку', () => deleteBuilding(b), 'danger-link'));
    list.append(card);
  });
}
function deleteBuilding(building, error = null) {
  const ownRooms = rooms.filter(r => r.buildingId === building.id);
  if (ownRooms.some(r => r.furniture.some(f => f.sections.some(section => section.items.length)))) {
    const message = 'В постройке есть вещи. Перенесите их в другое место через карточки вещей или удалите записи и попробуйте снова.';
    if (error) error.textContent = message;
    else notify(message);
    return;
  }
  if (estateDialog.open) estateDialog.close();
  const description = ownRooms.length ? 'Постройка и её комнаты без вещей исчезнут с участка.' : 'Постройка исчезнет с участка и из меню.';
  askDeletion(`Удалить «${building.name}»?`, description, () => {
    buildings.splice(buildings.indexOf(building), 1);
    for (const ownRoom of ownRooms) rooms.splice(rooms.indexOf(ownRoom), 1);
    if (activeBuildingId === building.id) {
      activeBuildingId = 'main-house'; activeFloor = 1;
      room = floorRooms()[0] || emptyProjectRoom(); selectedId = room.furniture[0]?.id || null;
    }
    estateMovingId = null;
    commit('Постройка удалена.');
  });
}
function moveBuilding(b,dx,dy) {
  const candidate={...b,x:Math.round((b.x+dx)*100)/100,y:Math.round((b.y+dy)*100)/100};
  if (!RoomoryEstate.valid(candidate,plot,buildings,trees)) {notify('Постройка должна оставаться внутри участка и не пересекаться с другими.');return;}
  Object.assign(b,candidate);commit('Расположение постройки сохранено.');
}
function attachBuildingMovement(button,b) {
  let drag=null;
  button.addEventListener('pointerdown',event=>{
    if(estateMovingId!==b.id || event.button!==0)return;
    const rect=document.querySelector('#plot-plan').getBoundingClientRect();
    drag={id:event.pointerId,cx:event.clientX,cy:event.clientY,x:b.x,y:b.y,w:rect.width,h:rect.height,moved:false};button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove',event=>{
    if(!drag || event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.cx,dy=event.clientY-drag.cy;if(Math.hypot(dx,dy)<4 && !drag.moved)return;
    drag.moved=true;
    const x=Math.round((drag.x+dx/drag.w*plot.width)*2)/2, y=Math.round((drag.y+dy/drag.h*plot.depth)*2)/2;
    const candidate={...b,x,y};if(!RoomoryEstate.valid(candidate,plot,buildings,trees))return;
    b.x=x;b.y=y;button.style.left=`${x/plot.width*100}%`;button.style.top=`${y/plot.depth*100}%`;
  });
  const finish=event=>{if(!drag||event.pointerId!==drag.id)return;const old=drag;drag=null;if(event.type==='pointercancel'){b.x=old.x;b.y=old.y;}if(old.moved){button.suppressClick=true;commit('Расположение постройки сохранено.');}};
  button.addEventListener('pointerup',finish);button.addEventListener('pointercancel',finish);
  button.addEventListener('keydown',event=>{const d={ArrowLeft:[-.5,0],ArrowRight:[.5,0],ArrowUp:[0,-.5],ArrowDown:[0,.5]}[event.key];if(!d||estateMovingId!==b.id)return;event.preventDefault();moveBuilding(b,...d);document.querySelector(`[data-building-id="${b.id}"]`)?.focus({preventScroll:true});});
}
let estateStage=1;
let estateDraftRotation=0;
let draftRoomSplits=new Map();
let estateNewCandidate=null;
let draftRooms=[];
let draftRoomKey='';
let draftRoomHistory=[];
let draftRoomRedo=[];
let selectedDraftRoom=null;
function drawBuildingRooms(container,b,layout,onSelect,selected=null) {
  container.replaceChildren();container.style.clipPath=b.shape === 'rectangle' ? '' : RoomoryEstate.clip(b);
  container.style.aspectRatio=`${b.width} / ${b.depth}`;container.style.width=`min(100%, ${400*b.width/b.depth}px)`;container.style.marginInline='auto';
  layout.forEach((r,index)=>{
    const rect=RoomoryEstate.rotateRect(r.buildingRect,b.rotation),button=estateButton('',()=>onSelect(r.id),'building-room-tile');
    button.dataset.roomId = r.id;
    if (selected !== null) {
      button.setAttribute('aria-pressed', String(r.id === selected));
      button.append(element('span', 'room-number', String(index + 1).padStart(2, '0')));
    }
    if(r.cut)button.style.clipPath=RG.clip(r,b.rotation);
    Object.assign(button.style,{left:`${rect.x*100}%`,top:`${rect.y*100}%`,width:`${rect.width*100}%`,height:`${rect.depth*100}%`});
    button.append(element('strong','',r.name||'Без названия'),element('small','',`${format(rect.width*b.width)} × ${format(rect.depth*b.depth)} м`));
    button.setAttribute('aria-label',`${r.name||'Без названия'}, ${format(rect.width*b.width)} на ${format(rect.depth*b.depth)} м`);container.append(button);
  });
}
const buildingRoomMode = document.querySelector('#building-room-mode');
const buildingGeometryToggle = document.querySelector('#building-geometry-toggle');
function showEstateStage(stage) {
  estateStage = stage;
  const roomsStage = stage === 2;
  const isNew = estateEdit === 'new';
  const isPlot = estateEdit === 'plot';
  const advanced = !isNew || buildingGeometryToggle.getAttribute('aria-expanded') === 'true';
  document.querySelector('#building-fields').hidden = roomsStage || isPlot;
  document.querySelector('#building-shape-label').hidden = !advanced;
  document.querySelector('#building-room-mode-label').hidden = !isNew;
  buildingGeometryToggle.hidden = !isNew;
  document.querySelector('#shape-designer').hidden = roomsStage || !advanced;
  document.querySelector('#building-position').hidden = roomsStage || isPlot || isNew;
  document.querySelector('#building-rooms-step').hidden = !roomsStage;
  document.querySelector('.room-division-hint').textContent = estateNewCandidate && RoomoryEstate.isCurved(estateNewCandidate)
    ? 'В округлый контур вписана прямоугольная комната. Её можно разделить.'
    : 'Выберите комнату на схеме, чтобы изменить её название или разделить.';
  document.querySelector('#estate-steps').hidden = !isNew || buildingRoomMode.value !== 'split';
  document.querySelector('#back-estate').hidden = !roomsStage;
  document.querySelector('#delete-estate').hidden = isNew || isPlot || estateEdit === 'main-house';
  estateDialog.classList.toggle('is-room-stage', roomsStage);
  estateDialog.classList.toggle('has-shape-designer', !isPlot && (advanced || roomsStage));
  document.querySelectorAll('[data-estate-step]').forEach(node => node.classList.toggle('is-active', Number(node.dataset.estateStep) === stage));
  document.querySelector('#estate-dialog-title').textContent = roomsStage ? 'Комнаты постройки' : isPlot ? 'Размеры участка' : isNew ? 'Новая постройка' : 'Параметры постройки';
  document.querySelector('#save-estate').textContent = roomsStage ? (draftRooms.length ? 'Создать постройку' : 'Создать без комнат') : isNew ? (buildingRoomMode.value === 'split' ? 'Далее: комнаты' : 'Создать постройку') : 'Сохранить';
  document.querySelector('#estate-description').textContent = roomsStage ? 'Дайте комнатам названия. Делить их можно по желанию.' : isPlot ? 'Размеры от 5 до 500 м. Все постройки должны помещаться в новых границах.' : isNew ? '' : 'Длина — по горизонтали, ширина — по вертикали.';
  document.querySelector('#estate-error').textContent = '';
  estateDialog.scrollTop = 0;
}
buildingRoomMode.addEventListener('change', () => showEstateStage(1));
buildingGeometryToggle.addEventListener('click', () => {
  const expanded = buildingGeometryToggle.getAttribute('aria-expanded') === 'true';
  buildingGeometryToggle.setAttribute('aria-expanded', String(!expanded));
  showEstateStage(1);
});
function prepareDraftRooms(candidate) {
  const base=RoomoryEstate.canonical(candidate);
  const key=JSON.stringify([base.width,base.depth,candidate.shape,candidate.shapeParams]);
  estateNewCandidate=candidate;
  if(key!==draftRoomKey){
    draftRoomKey=key;draftRoomHistory=[];draftRoomRedo=[];draftRoomSplits=new Map();
    draftRooms=RoomoryEstate.initialRooms(candidate).map((rect,i)=>({id:`room-${crypto.randomUUID()}`,name:`Комната ${i+1}`,buildingRect:rect}));
    selectedDraftRoom=draftRooms[0]?.id;
  }
  renderDraftRooms();
}
function renderDraftRoomPlan() {
  drawBuildingRooms(document.querySelector('#draft-room-plan'),estateNewCandidate,draftRooms,id=>{
    selectedDraftRoom=id;renderDraftRooms();document.querySelector(`[data-draft-room="${id}"] input`)?.focus({preventScroll:true});
  },selectedDraftRoom);
  const r=draftRooms.find(r=>r.id===selectedDraftRoom);if(!r)return;
  const state=roomSplitState(r),value=Number.parseFloat(state.amount),total=roomSplitLength(r,state);
  if(!Number.isFinite(value)||value<.1-1e-8||total-value<.1-1e-8)return;
  const rect=RoomoryEstate.rotateRect(r.buildingRect,estateNewCandidate.rotation),line=element('div',`room-split-guide axis-${state.axis}`);
  if(state.axis==='x')Object.assign(line.style,{left:`${(rect.x+value/estateNewCandidate.width)*100}%`,top:`${rect.y*100}%`,height:`${rect.depth*100}%`});
  else Object.assign(line.style,{left:`${rect.x*100}%`,top:`${(rect.y+value/estateNewCandidate.depth)*100}%`,width:`${rect.width*100}%`});
  line.append(element('span','',`${format(value)} м`));document.querySelector('#draft-room-plan').append(line);
}
function roomSplitState(r) {
  if(!draftRoomSplits.has(r.id)){
    const rect=RoomoryEstate.rotateRect(r.buildingRect,estateNewCandidate.rotation);
    draftRoomSplits.set(r.id,{axis:'x',amount:String(Number((rect.width*estateNewCandidate.width/2).toFixed(3)))});
  }
  return draftRoomSplits.get(r.id);
}
function roomSplitLength(r,state) {
  const rect=RoomoryEstate.rotateRect(r.buildingRect,estateNewCandidate.rotation);
  return state.axis==='x'?rect.width*estateNewCandidate.width:rect.depth*estateNewCandidate.depth;
}
function renderDraftRooms() {
  renderDraftRoomPlan();document.querySelector('#draft-room-count').textContent=String(draftRooms.length);
  document.querySelector('#undo-room-split').disabled=!draftRoomHistory.length;document.querySelector('#redo-room-split').disabled=!draftRoomRedo.length;
  const fields=document.querySelector('#draft-room-fields');fields.replaceChildren();
  const previous = draftRoomHistory.at(-1);
  const newestSplit = previous && draftRooms.length === previous.length + 1 && draftRooms.find(r => !previous.some(old => old.id === r.id));
  const removable = newestSplit || draftRooms.at(-1);
  if (estateStage === 2) document.querySelector('#save-estate').textContent = draftRooms.length ? 'Создать постройку' : 'Создать без комнат';
  draftRooms.forEach((r,index)=>{
    const card=element('div',`draft-room-card${r.id===selectedDraftRoom?' is-selected':''}`);card.dataset.draftRoom=r.id;
    const label=element('label'),caption=element('span','draft-room-caption'),input=element('input');caption.append(element('b','',String(index+1).padStart(2,'0')),document.createTextNode('Название комнаты'));label.append(caption);input.value=r.name;input.maxLength=60;input.required=true;input.setAttribute('aria-label',`Название комнаты ${index+1}`);
    const selectRoom=()=>{selectedDraftRoom=r.id;fields.querySelectorAll('.draft-room-card').forEach(node=>node.classList.toggle('is-selected',node.dataset.draftRoom===r.id));renderDraftRoomPlan();};
    input.addEventListener('input',()=>{r.name=input.value;document.querySelector('#estate-error').textContent='';renderDraftRoomPlan();});input.addEventListener('focus',selectRoom);
    const rect=RoomoryEstate.rotateRect(r.buildingRect,estateNewCandidate.rotation);
    label.append(input);card.append(label,element('p','',`${format(rect.width*estateNewCandidate.width)} × ${format(rect.depth*estateNewCandidate.depth)} м`));
    if (r === removable) {
      const undo = estateButton('×', () => removeDraftRoom(r, Boolean(newestSplit)), 'draft-room-remove');
      undo.setAttribute('aria-label', newestSplit ? 'Отменить последнее деление комнаты' : `Убрать комнату ${index + 1}`);
      undo.title = undo.getAttribute('aria-label');
      card.prepend(undo);
    }
    const state=roomSplitState(r),controls=element('div','measured-split-fields');
    const axisLabel=element('label','','Направление деления'),axis=element('select');axis.setAttribute('aria-label',`Направление деления комнаты ${index+1}`);
    [['x','По длине ↔'],['y','По ширине ↕']].forEach(([value,text])=>{const option=element('option','',text);option.value=value;axis.append(option);});axis.value=state.axis;axisLabel.append(axis);
    const sizeLabel=element('label','','Первая часть, м'),amount=element('input');amount.type='number';amount.min='.1';amount.step='.1';amount.value=state.amount;amount.setAttribute('aria-label',`Размер первой части комнаты ${index+1}, м`);sizeLabel.append(amount);
    const hint=element('p','split-remainder');
    function updateHint(){const total=roomSplitLength(r,state),value=Number.parseFloat(state.amount);amount.max=String(Number((total-.1).toFixed(6)));hint.textContent=Number.isFinite(value)&&value>=.1-1e-8&&total-value>=.1-1e-8?`От ${state.axis==='x'?'левого':'верхнего'} края: ${format(value)} м. Останется ${format(total-value)} м.`:`Введите от 0,1 до ${format(Math.max(0,total-.1))} м.`;}
    axis.addEventListener('focus',selectRoom);
    axis.addEventListener('change',()=>{state.axis=axis.value;state.amount=String(Number((roomSplitLength(r,state)/2).toFixed(3)));amount.value=state.amount;selectedDraftRoom=r.id;updateHint();renderDraftRoomPlan();});
    amount.addEventListener('input',()=>{state.amount=amount.value;selectedDraftRoom=r.id;document.querySelector('#estate-error').textContent='';updateHint();renderDraftRoomPlan();});amount.addEventListener('focus',selectRoom);
    controls.append(axisLabel,sizeLabel);updateHint();card.append(controls,hint,estateButton('Разделить по размеру',()=>splitDraftRoom(r),'apply-room-split'));fields.append(card);
  });
  renderDraftRoomPlan();
}
function splitDraftRoom(r) {
  const error=document.querySelector('#estate-error');
  if (rooms.length + draftRooms.length >= limits.rooms) { error.textContent = `В проекте может быть не более ${limits.rooms} комнат.`; return; }
  const state=roomSplitState(r),value=Number.parseFloat(state.amount),parts=RoomoryEstate.splitRoomRect(r.buildingRect,estateNewCandidate,state.axis,value);
  if(!parts){error.textContent='Укажите размер первой части так, чтобы обе комнаты были не меньше 0,1 м.';return;}
  draftRoomHistory.push(structuredClone(draftRooms));draftRoomRedo=[];r.buildingRect=parts[0];
  let suffix=draftRooms.length+1;while(draftRooms.some(room=>room.name.trim().toLocaleLowerCase('ru')===`комната ${suffix}`))suffix++;
  const next={id:`room-${crypto.randomUUID()}`,name:`Комната ${suffix}`,buildingRect:parts[1]};draftRoomSplits.delete(r.id);
  draftRooms.splice(draftRooms.indexOf(r)+1,0,next);selectedDraftRoom=next.id;error.textContent='';renderDraftRooms();
}

function restoreDraftRooms(from, to) {
  if (!from.length) return;
  to.push(structuredClone(draftRooms));
  const names = new Map(draftRooms.map(r => [r.id, r.name]));
  draftRooms = from.pop().map(r => ({ ...r, name: names.get(r.id) ?? r.name }));
  selectedDraftRoom = draftRooms.at(-1)?.id;
  draftRoomSplits = new Map();
  document.querySelector('#estate-error').textContent = '';
  renderDraftRooms();
}
function removeDraftRoom(room, undoSplit) {
  if (undoSplit) restoreDraftRooms(draftRoomHistory, draftRoomRedo);
  else {
    draftRoomHistory.push(structuredClone(draftRooms));
    draftRoomRedo = [];
    draftRooms.splice(draftRooms.indexOf(room), 1);
    draftRoomSplits.delete(room.id);
    selectedDraftRoom = draftRooms.at(-1)?.id;
    document.querySelector('#estate-error').textContent = '';
    renderDraftRooms();
  }
  (document.querySelector('.draft-room-remove') || document.querySelector('#save-estate')).focus();
}
function commitNewBuildingRooms(candidate, error, layouts = draftRooms) {
  const base=RoomoryEstate.canonical(candidate),names=new Set();
  if (rooms.length + layouts.length > limits.rooms) { error.textContent = `В проекте должно быть не более ${limits.rooms} комнат. Уменьшите размер постройки или число помещений.`; return false; }
  const created=[];
  for(const draft of layouts){
    const name=draft.name.trim(),key=name.toLocaleLowerCase('ru'),rect=draft.buildingRect;
    if(!name||name.length>60||names.has(key)){error.textContent='Введите разные названия комнат от 1 до 60 символов.';return false;}names.add(key);
    const width=Number((rect.width*base.width).toFixed(6)),depth=Number((rect.depth*base.depth).toFixed(6));
    if(![width,depth].every(n=>n>=.1&&n<=30)||!RoomoryEstate.roomRectValid(rect,candidate,layouts.filter(r=>r!==draft).map(r=>r.buildingRect))){error.textContent='Комнаты должны помещаться в контуре без пересечений, каждая сторона — от 0,1 до 30 м.';return false;}
    created.push({id:draft.id,name,buildingId:candidate.id,floor:1,buildingRect:{...rect},width,depth,wallHeight:2.7,furniture:[]});
  }
  candidate.floors = [1];
  buildings.push(candidate); rooms.push(...created); estateMovingId=null; return true;
}
document.querySelector('#undo-room-split').addEventListener('click', () => restoreDraftRooms(draftRoomHistory, draftRoomRedo));
document.querySelector('#redo-room-split').addEventListener('click', () => restoreDraftRooms(draftRoomRedo, draftRoomHistory));
document.querySelector('#back-estate').addEventListener('click',()=>showEstateStage(1));

function shapeBaseSize(){const x=document.querySelector('#estate-width').valueAsNumber,y=document.querySelector('#estate-depth').valueAsNumber;return estateDraftRotation%180?{width:y,depth:x}:{width:x,depth:y};}
function shapeDraft() {
  const {width,depth}=shapeBaseSize();
  return { id:estateEdit, shape:document.querySelector('#building-shape').value, rotation:0,x:0,y:0,width,depth,shapeParams:{c:document.querySelector('#shape-c').valueAsNumber/width,d:document.querySelector('#shape-d').valueAsNumber/depth,e:document.querySelector('#shape-e').valueAsNumber/width} };
}
function resetShapeDimensions(b=null) {
  const {width,depth}=shapeBaseSize();
  const shape=document.querySelector('#building-shape').value,p=RoomoryEstate.parameters(b||{shape});
  document.querySelector('#shape-c').value=Number((width*p.c).toFixed(2));
  document.querySelector('#shape-d').value=Number((depth*p.d).toFixed(2));
  document.querySelector('#shape-e').value=Number((width*p.e).toFixed(2));
  renderShapePreview();
}
function renderShapePreview() {
  if(estateEdit==='plot')return;
  const b=shapeDraft(),complex=b.shape!=='rectangle'&&!RoomoryEstate.isCurved(b),odd=estateDraftRotation%180!==0;
  document.querySelector('#shape-extra-fields').hidden=!complex;
  document.querySelector('#shape-e-label').hidden=b.shape!=='u';
  document.querySelector('#shape-c-caption').textContent=`C · ${odd?'Ширина':'Длина'} ${b.shape==='t'?'ножки':'левого крыла'} ${odd?'↕':'↔'}, м`;
  document.querySelector('#shape-d-caption').textContent=`D · ${odd?'Длина':'Ширина'} ${b.shape==='t'?'перекладины':'нижнего крыла'} ${odd?'↔':'↕'}, м`;document.querySelector('#shape-e-label span').textContent=`E · ${odd?'Ширина':'Длина'} правого крыла ${odd?'↕':'↔'}, м`;
  const preview=document.querySelector('#shape-preview');preview.replaceChildren();
  if(![b.width,b.depth].every(n=>Number.isFinite(n)&&n>=1&&n<=500)||!RoomoryEstate.validParameters(b)){
    preview.append(element('p','shape-invalid','Укажите внешние размеры от 1 м. Крылья должны быть не меньше 0,1 м; между ними должен оставаться вырез.'));
    return;
  }
  const ns='http://www.w3.org/2000/svg';
  const svgNode=(tag,attrs={},text)=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text!==undefined)n.textContent=text;return n;};
  document.querySelector('#draft-rotation').textContent=`${estateDraftRotation}°`;
  const svg=svgNode('svg',{viewBox:'0 0 400 350',role:'group','aria-label':'Размеры выбранной формы: A — длина, B — ширина, C, D и E — размеры крыльев'});
  const scene=svgNode('g',{transform:`rotate(${estateDraftRotation} 200 175)`});svg.append(scene);
  const viewLength=odd?b.depth:b.width,viewWidth=odd?b.width:b.depth,scale=Math.min(220/viewLength,180/viewWidth),w=b.width*scale,h=b.depth*scale,x=200-w/2,y=175-h/2,vw=viewLength*scale,vh=viewWidth*scale,vx=200-vw/2,vy=175-vh/2;
  if(RoomoryEstate.isCurved(b))scene.append(svgNode('polygon',{points:RoomoryEstate.outline(b).map(([a,z])=>`${x+a*w},${y+z*h}`).join(' '),class:'shape-preview-part'}));
  else RoomoryEstate.parts(b).forEach(p=>scene.append(svgNode('rect',{x:x+p.x*scale,y:y+p.y*scale,width:p.width*scale,height:p.depth*scale,class:'shape-preview-part'})));
  const active=document.activeElement.id;
  function measure(letter,inputId,x1,y1,x2,y2,value,tx,ty,fixed=false){
    const g=svgNode('g',{class:`shape-measure${active===inputId?' is-active':''}`,role:'button',tabindex:'0','aria-label':`${letter}: ${format(value)} м, изменить`});
    g.append(svgNode('line',{x1,y1,x2,y2}),svgNode('circle',{cx:x1,cy:y1,r:3}),svgNode('circle',{cx:x2,cy:y2,r:3}));
    const text=svgNode('text',{x:tx,y:ty,'text-anchor':'middle',transform:`rotate(${fixed?0:-estateDraftRotation} ${tx} ${ty})`},`${letter} · ${format(value)} м`);g.append(text);
    const focus=()=>document.querySelector(`#${inputId}`).focus({preventScroll:true});g.addEventListener('click',focus);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focus();}});(fixed?svg:scene).append(g);
  }
  measure('A','estate-width',vx,45,vx+vw,45,viewLength,200,32,true);
  measure('B','estate-depth',340,vy,340,vy+vh,viewWidth,355,175,true);
  if(complex){
    const {c,d,e}=b.shapeParams;
    const cx=b.shape==='t'?x+w*(1-c)/2:x;
    measure('C','shape-c',cx,y+h+22,cx+w*c,y+h+22,c*b.width,cx+w*c/2,y+h+43);
    const dy=b.shape==='t'?y:y+h*(1-d);
    measure('D','shape-d',x-22,dy,x-22,dy+h*d,d*b.depth,x-35,dy+h*d/2+4);
    if(b.shape==='u')measure('E','shape-e',x+w*(1-e),y+h+22,x+w,y+h+22,e*b.width,x+w*(1-e/2),y+h+64);
  }
  preview.append(svg);
  document.querySelector('#shape-help').textContent=complex?'A и B — внешний контур. '+(b.shape==='u'?'C, D и E':'C и D')+' — размеры крыльев. Выбранный размер подсвечивается на схеме.':'A — длина, B — ширина. Меняйте поля: схема обновляется сразу.';
}
for(const id of ['estate-width','estate-depth','shape-c','shape-d','shape-e']){
  const input=document.querySelector(`#${id}`);input.addEventListener('input',renderShapePreview);input.addEventListener('focus',renderShapePreview);
}
document.querySelector('#building-shape').addEventListener('change',()=>resetShapeDimensions());
for(const [id,delta] of [['rotate-draft-left',-90],['rotate-draft-right',90]])document.querySelector(`#${id}`).addEventListener('click',()=>{const x=document.querySelector('#estate-width'),y=document.querySelector('#estate-depth'),previous=x.value;x.value=y.value;y.value=previous;estateDraftRotation=(estateDraftRotation+delta+360)%360;renderShapePreview();});
function rotateBuilding(b,direction) {
  const candidate={...b,width:b.depth,depth:b.width,rotation:(b.rotation+direction+360)%360};
  if(!RoomoryEstate.valid(candidate,plot,buildings,trees)){notify('Для поворота не хватает места. Сначала передвиньте постройку.');return;}
  Object.assign(b,candidate);commit('Постройка повёрнута.');
}

function openEstate(id) {
  estateEdit=id;const isPlot=id==='plot',b=buildings.find(b=>b.id===id),draft=b||{width:4,depth:3,x:0,y:0};
  estateDraftRotation=b?.rotation||0;
  document.querySelector('#estate-dialog-title').textContent=isPlot?'Размеры участка':b?'Параметры постройки':'Новая постройка';
  document.querySelector('#estate-description').textContent=isPlot?'Размеры от 5 до 500 м. Все постройки должны помещаться в новых границах.':b?'Настройте размеры по схеме. Контур показан до поворота; на участке сохраняется выбранный ракурс.':'Выберите форму и задайте размеры по схеме. Постройка появится в центре участка или в ближайшем свободном месте — её сразу можно двигать и поворачивать.';
  document.querySelector('#building-fields').hidden=isPlot;document.querySelector('#building-position').hidden=isPlot||!b;
  document.querySelector('#shape-designer').hidden=false;
  document.querySelector('.shape-preview-heading').hidden=isPlot;document.querySelector('#shape-preview').hidden=isPlot;document.querySelector('#shape-rotation-controls').hidden=isPlot;document.querySelector('#shape-help').hidden=isPlot;document.querySelector('#shape-extra-fields').hidden=isPlot;
  document.querySelector('#estate-width-caption').textContent=isPlot?'Длина ↔, м':'A · Общая длина ↔, м';
  document.querySelector('#estate-depth-caption').textContent=isPlot?'Ширина ↕, м':'B · Общая ширина ↕, м';
  buildingRoomMode.value = 'none';
  buildingGeometryToggle.setAttribute('aria-expanded', 'false');
  document.querySelector('#building-name').value=b?.name||'';document.querySelector('#building-shape').value=['hexagon','octagon'].includes(b?.shape)?'rectangle':b?.shape||'rectangle';
  document.querySelector('#estate-width').value=isPlot?plot.width:draft.width;document.querySelector('#estate-depth').value=isPlot?plot.depth:draft.depth;
  document.querySelector('#building-x').value=draft.x;document.querySelector('#building-y').value=draft.y;
  document.querySelector('#estate-error').textContent='';
  if(!isPlot)resetShapeDimensions(b);
  draftRoomKey='';draftRooms=[];draftRoomHistory=[];draftRoomRedo=[];estateNewCandidate=null;showEstateStage(1);
  estateDialog.showModal();document.querySelector(isPlot?'#estate-width':'#building-name').focus();
}
function finishNewBuilding(candidate, error, layouts) {
  if (!commitNewBuildingRooms(candidate, error, layouts)) return;
  estateDialog.close();
  commit(layouts.length ? 'Постройка с комнатами создана.' : 'Постройка без комнат создана.');
  document.querySelector(`[data-building-id="${candidate.id}"]`)?.focus({ preventScroll: true });
}
document.querySelector('#estate-form').addEventListener('submit',event=>{
  event.preventDefault();const error=document.querySelector('#estate-error');
  if(estateEdit==='new'&&estateStage===2){
    const candidate=RoomoryEstate.centered(estateNewCandidate,plot,buildings,trees);
    if(!candidate){error.textContent='На участке больше нет свободного места для этой постройки.';return;}
    finishNewBuilding(candidate, error, draftRooms);
    return;
  }
  const width=document.querySelector('#estate-width').valueAsNumber,depth=document.querySelector('#estate-depth').valueAsNumber;
  if(estateEdit==='plot'){
    if(![width,depth].every(n=>Number.isFinite(n)&&n>=5&&n<=500)){error.textContent='Укажите ширину и длину от 5 до 500 м.';return;}
    const next={width,depth};if(buildings.some(b=>!RoomoryEstate.valid(b,next,buildings,trees))||trees.some(t=>!RoomoryEstate.validTree(t,next,buildings))){error.textContent='Участок слишком мал: сначала переместите или уменьшите постройки, выходящие за новые границы.';return;} plot=next;
  }else{
    const name=document.querySelector('#building-name').value.trim();if(!name||name.length>60){error.textContent='Введите название от 1 до 60 символов.';return;}
    const existing=buildings.find(b=>b.id===estateEdit);
    if (!existing && buildings.length >= limits.buildings) { error.textContent = `Можно создать не более ${limits.buildings} построек.`; return; }
    const rotation=estateDraftRotation;
    const draft=shapeDraft();
    if(![width,depth].every(n=>Number.isFinite(n)&&n>=1&&n<=500)||!RoomoryEstate.validParameters(draft)){error.textContent='Проверьте размеры на схеме: внешний контур от 1 м, крылья от 0,1 м, с непустым вырезом.';return;}
    let candidate={id:existing?.id||`building-${crypto.randomUUID()}`,name,kind:existing?.kind || 'other',shape:draft.shape,...(draft.shape!=='rectangle'&&!RoomoryEstate.isCurved(draft)?{shapeParams:draft.shapeParams}:{}),x:document.querySelector('#building-x').valueAsNumber,y:document.querySelector('#building-y').valueAsNumber,width,depth,rotation};
    if(!existing){candidate=RoomoryEstate.centered(candidate,plot,buildings,trees);if(!candidate){error.textContent='На участке нет свободного места для этой формы. Уменьшите размеры или освободите место.';return;}}
    if(buildings.some(b=>b.id!==candidate.id&&b.name.toLocaleLowerCase('ru')===name.toLocaleLowerCase('ru'))){error.textContent='Постройка с таким названием уже есть.';return;}
    if(!RoomoryEstate.valid(candidate,plot,buildings,trees)){error.textContent='Проверьте размеры и положение: минимум 1 м, внутри участка, без пересечения с другими постройками.';return;}
    if (!existing) {
      if (buildingRoomMode.value === 'split') {
        prepareDraftRooms(candidate);
        showEstateStage(2);
        return;
      }
      let layouts = [];
      if (buildingRoomMode.value === 'single') {
        const rect = candidate.shape === 'rectangle'
          ? { x: 0, y: 0, width: 1, depth: 1 }
          : RoomoryEstate.initialRooms(candidate).sort((a, b) => b.width * b.depth - a.width * a.depth)[0];
        layouts = [{ id: `room-${crypto.randomUUID()}`, name: 'Основное помещение', buildingRect: rect }];
      }
      finishNewBuilding(candidate, error, layouts);
      return;
    }
    const updatedRooms=[];
    for(const r of rooms.filter(r=>r.buildingId===existing.id&&r.buildingRect)){
      const base=RoomoryEstate.canonical(candidate),width=Number((r.buildingRect.width*base.width).toFixed(6)),depth=Number((r.buildingRect.depth*base.depth).toFixed(6)),next={...r,width,depth};
      if(!RG.validCut(next)||(Object.hasOwn(next,'door')&&!RG.validDoor(next,next.door))||!RoomoryEstate.roomRectValid(r.buildingRect,candidate)||![width,depth].every(n=>n>=.1&&n<=30)||r.furniture.some(f=>!WG.valid(WG.pin(f,next),next))){error.textContent='Новый контур или размеры конфликтуют с комнатами и мебелью. Сначала измените комнаты или освободите их.';return;}
      updatedRooms.push({r,next});
    }
    delete existing.shapeParams;Object.assign(existing,candidate);
    updatedRooms.forEach(({r,next})=>{r.width=next.width;r.depth=next.depth;r.furniture.forEach(f=>Object.assign(f,WG.pin(f,r)));});
  }
  estateDialog.close();
  commit('Участок и постройки сохранены.');
});
for(const id of ['close-estate','cancel-estate'])document.querySelector(`#${id}`).addEventListener('click',()=>estateDialog.close());
document.querySelector('#delete-estate').addEventListener('click', () => {
  const building = buildings.find(b => b.id === estateEdit && b.id !== 'main-house');
  if (building) deleteBuilding(building, document.querySelector('#estate-error'));
});
document.querySelector('#edit-plot').addEventListener('click',()=>openEstate('plot'));
document.querySelector('#new-building').addEventListener('click',()=>openEstate('new'));
document.querySelector('#plot-button').addEventListener('click',()=>{plotOpen=true;homeOpen=false;movingId=null;estateMovingId=null;closeInventory();renderRoom();});

let lastPresetName=null;
const furnitureTypeSelect=document.querySelector('#edit-type');
furnitureTypeSelect.replaceChildren();
for(const groupName of [...new Set(Object.values(RoomoryFurniture.catalog).map(entry=>entry.group))]){
  const group=element('optgroup');group.label=groupName;
  Object.values(RoomoryFurniture.catalog).filter(entry=>entry.group===groupName).forEach(entry=>{const option=element('option','',entry.label);option.value=entry.id;group.append(option);});furnitureTypeSelect.append(group);
}
function applyFurniturePreset() {
  const name = document.querySelector('#edit-name');
  const customType = editorMode?.endsWith('furniture') && furnitureTypeSelect.value === 'other';
  name.placeholder = customType ? 'Например, ниша под лестницей' : '';
  if(editorMode!=='new-furniture')return;
  const preset=RoomoryFurniture.catalog[furnitureTypeSelect.value];if(!preset)return;
  const presetName = customType ? '' : preset.label;
  if (!name.value.trim() || name.value === lastPresetName) name.value = presetName;
  lastPresetName = presetName;
  const wallShelf=preset.id==='wall-shelf',wall=wallShelf?(document.querySelector('#edit-wall').value||activeWall):document.querySelector('#edit-wall').value;
  const eastWest=wallShelf&&['east','west'].includes(wall);
  document.querySelector('#edit-width').value=Math.min(eastWest?preset.depth:preset.width,room.width);
  document.querySelector('#edit-depth').value=Math.min(eastWest?preset.width:preset.depth,room.depth);
  const height=Math.min(preset.height,WG.ceiling(room));document.querySelector('#edit-height').value=height;
  document.querySelector('#edit-elevation').value=wallShelf?Math.min(1.4,Math.max(0,WG.ceiling(room)-height)):0;
  if(wallShelf)document.querySelector('#edit-wall').value=wall;
}
furnitureTypeSelect.addEventListener('change',applyFurniturePreset);
function renderRoomInventory() {
  const section=document.querySelector('#room-inventory');section.hidden=homeOpen||plotOpen||!room.id;
  if(section.hidden || !section.open)return;
  const rows=[];room.furniture.forEach(f=>f.sections.forEach(s=>s.items.forEach(i=>rows.push({f,s,i}))));
  rows.sort((a,b)=>a.i.name.localeCompare(b.i.name,'ru')||a.f.name.localeCompare(b.f.name,'ru'));
  document.querySelector('#room-inventory-title').textContent=`Все вещи · ${room.name}`;
  document.querySelector('#inventory-count').textContent=`Записей: ${rows.length} · Всего: ${rows.reduce((sum,r)=>sum+r.i.quantity,0)} шт.`;
  const content=document.querySelector('#inventory-content');content.replaceChildren();
  if(!rows.length){content.append(element('p','inventory-empty','В этой комнате пока нет вещей. Добавьте их в мебель — они появятся здесь.'));return;}
  const wrap=element('div','inventory-table-wrap'),table=element('table','inventory-table'),head=element('thead'),header=element('tr');
  ['Вещь','Кол-во','Мебель','Полка / отделение','Заметка','Действия'].forEach(name=>{const th=element('th','',name);th.scope='col';header.append(th);});head.append(header);table.append(head);
  const body=element('tbody');
  rows.forEach(({f,s,i})=>{
    const row=element('tr');
    const name=element('td','inventory-name');name.dataset.label='Вещь';
    const button=estateButton(i.name,()=>{
      movingId=null;selectedId=f.id;viewMode=f.wall?'wall':'top';if(f.wall)activeWall=f.wall;renderRoom();selectFurniture(f.id,i.id);
      document.querySelector('.item.is-found')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
    });button.setAttribute('aria-label',`Найти в комнате: ${i.name}, ${f.name}, ${s.name}`);name.append(button);row.append(name);
    [[`${i.quantity} шт.`,'Количество','inventory-quantity'],[f.name,'Мебель','inventory-furniture'],[s.name,'Место','inventory-place'],[i.note||'—','Заметка','inventory-note']].forEach(([value,label,className])=>{const cell=element('td',className,value);cell.dataset.label=label;row.append(cell);});
    const actions=element('td','inventory-actions');actions.dataset.label='Действия';
    const edit=estateButton('Изменить',()=>{selectFurniture(f.id);openContent('item',i,s);const quantity=document.querySelector('#content-quantity');quantity.focus();quantity.select();},'inventory-edit');
    edit.setAttribute('aria-label',`Изменить количество: ${i.name}, ${f.name}, ${s.name}`);actions.append(edit);row.append(actions);body.append(row);
  });table.append(body);wrap.append(table);content.append(wrap);
}

document.querySelector('#room-inventory').addEventListener('toggle', renderRoomInventory);

const startProjectDialog=document.querySelector('#start-project-dialog');
let isFirstProjectStart=false;
function openProjectStart(first=false){
  isFirstProjectStart=first;
  document.querySelector('#start-project-title').textContent=first?'Ваше пространство начинается здесь':'Создать новый проект?';
  document.querySelector('#start-project-description').textContent=first?'Создайте свои комнаты и участок с нуля или сначала посмотрите готовый пример.':'Текущие комнаты, мебель, вещи и постройки будут заменены пустым проектом. Сохраните резервную копию, если они вам нужны.';
  document.querySelector('#start-project-export').hidden=first;
  document.querySelector('#start-account').hidden = !first;
  document.querySelector('#cancel-start-project').textContent=first?'Посмотреть пример':'Отмена';
  document.querySelector('#start-project-error').textContent='';startProjectDialog.showModal();document.querySelector('#confirm-start-project').focus();
}
document.querySelector('#new-project').addEventListener('click',()=>openProjectStart());
const projectTools = document.querySelector('#project-tools');
document.addEventListener('click', event => {
  if (!projectTools.open) return;
  if (event.target.closest('.project-menu button')) {
    projectTools.open = false;
    if (!document.activeElement.closest('dialog[open]')) projectTools.querySelector('summary').focus();
  } else if (!projectTools.contains(event.target)) projectTools.open = false;
});
projectTools.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !projectTools.open) return;
  projectTools.open = false;
  projectTools.querySelector('summary').focus();
});
document.querySelector('#start-project-export').addEventListener('click',exportProject);
document.querySelector('#cancel-start-project').addEventListener('click', () => {
  startProjectDialog.close();
  if (isFirstProjectStart) location.assign(document.querySelector('#demo-link').href);
});
function createEmptyProject() {
  const empty = RoomoryData.validate({ version: 1, rooms: [] });
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(empty)); }
  catch { throw new Error('Браузер не смог сохранить новый проект. Текущий проект сохранён.'); }
  rooms.splice(0);
  buildings.splice(0, buildings.length, ...empty.buildings);
  trees.splice(0);
  plot = empty.plot;
  activeBuildingId = empty.activeBuildingId;
  quickItems = [];
  cachedInventoryRows = null;
  activeFloor = empty.activeFloor;
  room = emptyProjectRoom();
  selectedId = movingId = foundItemId = estateMovingId = null;
  storageReadFailed = false;
  hasSavedProject = true;
  viewMode = 'top';
  homeOpen = true;
  plotOpen = false;
  closeInventory(true);
  document.querySelector('#storage-status').hidden = true;
  renderRoom();
  showWelcome();
}
function initializeProjectAfterRegistration() {
  if (!hasSavedProject && !storageReadFailed && localStorage.getItem(STORAGE_KEY) === null) createEmptyProject();
}
document.querySelector('#confirm-start-project').addEventListener('click', () => {
  try { createEmptyProject(); }
  catch (error) { document.querySelector('#start-project-error').textContent = error.message; return; }
  startProjectDialog.close();
});

function roomCutFromEditor(){const corner=document.querySelector('#room-cut-corner').value;return corner?{corner,length:document.querySelector('#room-cut-length').valueAsNumber,width:document.querySelector('#room-cut-width').valueAsNumber}:null;}
function setRoomDoorFields(door) {
  document.querySelector('#room-door-wall').value = door?.wall || '';
  document.querySelector('#room-door-offset').value = door?.offset ?? 0;
  document.querySelector('#room-door-width').value = door?.width ?? .8;
}
function renderRoomCutPreview(){
  if(!editorMode?.endsWith('room'))return;
  const cut=roomCutFromEditor(),preview=document.querySelector('#room-cut-preview');document.querySelector('#room-cut-dimensions').hidden=!cut;preview.replaceChildren();
  const candidate={width:document.querySelector('#edit-width').valueAsNumber,depth:document.querySelector('#edit-depth').valueAsNumber,cut};
  const valid = [candidate.width, candidate.depth].every(n => Number.isFinite(n) && n > 0) && RG.validCut(candidate);
  const door = automaticRoomDoor && valid ? RG.doorOf(candidate) : doorFromEditor();
  if (automaticRoomDoor && valid) setRoomDoorFields(door);
  const wall = document.querySelector('#room-door-wall').value;
  document.querySelector('#door-dimensions').hidden = !wall;
  document.querySelector('#door-offset-caption').textContent = ['north', 'south'].includes(wall) ? 'От левого края, м' : 'От верхнего края, м';
  if(!valid){preview.append(element('p','cut-preview-error','Вырез должен оставлять не менее 0,1 м по длине и ширине комнаты.'));return;}
  const canvas=element('div','cut-preview-canvas');canvas.style.aspectRatio=`${candidate.width}/${candidate.depth}`;canvas.style.width=`min(100%,${180*candidate.width/candidate.depth}px)`;
  const silhouette=element('div','cut-preview-shape');silhouette.style.clipPath=RG.clip(candidate);canvas.append(silhouette);appendDoor(canvas,candidate,door);
  const dims=element('p','cut-preview-size',`Длина ↔ ${format(candidate.width)} м · ширина ↕ ${format(candidate.depth)} м · площадь ${format(RG.area(candidate))} м²`);preview.append(canvas,dims);
}
for (const id of ['room-door-wall', 'room-door-offset', 'room-door-width']) {
  document.querySelector(`#${id}`).addEventListener('input', () => {
    automaticRoomDoor = false;
    renderRoomCutPreview();
  });
}
for(const id of ['room-cut-corner','room-cut-length','room-cut-width','edit-width','edit-depth'])document.querySelector(`#${id}`).addEventListener('input',renderRoomCutPreview);
document.querySelector('#room-cut-corner').addEventListener('change',renderRoomCutPreview);
function bedPlanArtwork(rotation){
  const art=element('span','bed-art');art.setAttribute('aria-hidden','true');
  art.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><g transform="rotate(${rotation} 50 50)"><rect x="2" y="2" width="96" height="96" rx="4" fill="#eee4cc" stroke="#baa77d"/><rect x="3" y="3" width="94" height="8" rx="2" fill="#cbb98c"/><rect x="7" y="15" width="39" height="15" rx="4" fill="#fff9e8" stroke="#d9cdad"/><rect x="54" y="15" width="39" height="15" rx="4" fill="#fff9e8" stroke="#d9cdad"/><rect x="5" y="34" width="90" height="60" rx="3" fill="#d9ddbd" stroke="#bbc59f"/><path d="M6 45h88" stroke="#c2cba9"/></g></svg>`;
  return art;
}

let treeEdit=null;let gardenKind='tree';
function outdoor(t){return ['bench','table'].includes(t.kind);}
function gardenSize(t){return outdoor(t)||t.kind==='flowerbed'&&t.shape==='rectangle'?`${format(t.width)} × ${format(t.depth)} м`:`${format(t.diameter)} м`;}
function openTree(t=null,kind='tree'){
  treeEdit=t?.id||null;gardenKind=t?.kind||kind;const flower=gardenKind==='flowerbed',street=['bench','table'].includes(gardenKind);
  document.querySelector('#tree-title').textContent=street?(gardenKind==='bench'?'Лавочка на участке':'Уличный стол'):flower?'Клумба на участке':'Дерево на участке';
  document.querySelector('#garden-description').textContent='После добавления перетащите объект на плане. Галочка рядом с ним фиксирует расположение. Объект должен оставаться на участке и не перекрывать постройки.';
  document.querySelector('#tree-name').value=t?.name||(street?(gardenKind==='bench'?'Садовая лавочка':'Уличный стол'):flower?'Цветочная клумба':'Дерево');
  document.querySelector('#tree-diameter').value=street?(t?.width||1.8):flower&&t?.shape==='rectangle'?t.width:t?.diameter||(flower?1.5:2);
  document.querySelector('#garden-variety').value=['broadleaf','oak','fruit'].includes(t?.variety)?t.variety:'broadleaf';document.querySelector('#garden-shape').value=t?.shape||'circle';document.querySelector('#garden-depth').value=t?.depth||(gardenKind==='bench'?.6:1);
  updateGardenFields();document.querySelector('#tree-error').textContent='';document.querySelector('#tree-dialog').showModal();
}
document.querySelector('#new-tree').addEventListener('click',()=>openTree());
document.querySelector('#new-bench').addEventListener('click',()=>openTree(null,'bench'));
document.querySelector('#new-outdoor-table').addEventListener('click',()=>openTree(null,'table'));
for(const id of ['cancel-tree','close-tree'])document.querySelector(`#${id}`).addEventListener('click',()=>document.querySelector('#tree-dialog').close());
document.querySelector('#tree-form').addEventListener('submit',event=>{
  event.preventDefault();const error=document.querySelector('#tree-error'),existing=trees.find(t=>t.id===treeEdit),name=document.querySelector('#tree-name').value.trim(),diameter=document.querySelector('#tree-diameter').valueAsNumber;
  if(!name||name.length>60){error.textContent='Введите название от 1 до 60 символов.';return;}
  if(!Number.isFinite(diameter)||diameter<.5||diameter>15){error.textContent='Размер — от 0,5 до 15 м.';return;}
  if (!existing && trees.length >= limits.gardenObjects) { error.textContent = `На участке может быть не более ${limits.gardenObjects} садовых объектов.`; return; }
  const street=['bench','table'].includes(gardenKind),rectangle=street||gardenKind==='flowerbed'&&document.querySelector('#garden-shape').value==='rectangle',depth=document.querySelector('#garden-depth').valueAsNumber;
  if(rectangle&&(!Number.isFinite(depth)||depth<.5||depth>15)){error.textContent='Ширина — от 0,5 до 15 м.';return;}
  const t={...(existing||{}),...(street?{width:diameter,depth,rotation:existing?.rotation??0}:gardenKind==='flowerbed'?{shape:rectangle?'rectangle':'circle',...(rectangle?{width:diameter,depth}:{})}:{variety:document.querySelector('#garden-variety').value}),id:existing?.id||`tree-${crypto.randomUUID()}`,kind:gardenKind,name,diameter,x:existing?.x??0,y:existing?.y??0};
  if(!existing){const p=RoomoryEstate.centered(RoomoryEstate.treeBuilding(t),plot,buildings);if(!p){error.textContent='Для такого объекта не хватает места. Уменьшите диаметр.';return;}t.x=p.x;t.y=p.y;}
  if(!RoomoryEstate.validTree(t,plot,buildings)){error.textContent='Объект выходит за участок или пересекает постройку. Уменьшите размеры либо сначала переместите его.';return;}
  if(existing)Object.assign(existing,t);else{trees.push(t);estateMovingId=t.id;}
  document.querySelector('#tree-dialog').close();commit('Объект сохранён.');if(!existing){const target=document.querySelector(`[data-tree-id="${t.id}"]`);target?.focus({preventScroll:true});target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});}
});
function updateGardenFields(){const flower=gardenKind==='flowerbed',street=['bench','table'].includes(gardenKind),rect=street||flower&&document.querySelector('#garden-shape').value==='rectangle';document.querySelector('#garden-variety-label').hidden=flower||street;document.querySelector('#garden-shape-label').hidden=!flower;document.querySelector('#garden-depth-label').hidden=!rect;document.querySelector('#garden-size-caption').textContent=rect?'Длина ↔, м':flower?'Диаметр клумбы, м':'Диаметр кроны, м';}
document.querySelector('#garden-shape').addEventListener('change',updateGardenFields);
function rotateOutdoor(t){const next={...t,width:t.depth,depth:t.width,rotation:((t.rotation||0)+90)%360};if(!RoomoryEstate.validTree(next,plot,buildings)){notify('Для поворота не хватает места. Сначала передвиньте предмет.');return;}Object.assign(t,next);commit('Предмет повёрнут.');}
function positionGardenFix(t){const fix=document.querySelector(`[data-fix-id="${t.id}"]`);if(fix){const b=RoomoryEstate.treeBuilding(t);fix.style.left=`clamp(0px,${(t.x+b.width)/plot.width*100}%,calc(100% - 38px))`;fix.style.top=`clamp(0px,calc(${t.y/plot.depth*100}% - 32px),calc(100% - 38px))`;}}
function moveTree(t,dx,dy){const next={...t,x:Math.round((t.x+dx)*100)/100,y:Math.round((t.y+dy)*100)/100};if(!RoomoryEstate.validTree(next,plot,buildings)){notify('Озеленение должно оставаться на участке и не пересекать постройки.');return;}Object.assign(t,next);commit('Расположение сохранено.');}
function renderTrees(plan){
  const list=document.querySelector('#plot-tree-list');list.replaceChildren();
  trees.forEach(t=>{
    const moving=estateMovingId===t.id,button=estateButton('',()=>{if(!moving&&!button.suppressClick)openTree(t);},`plot-tree${moving?' is-moving':''}`);button.dataset.treeId=t.id;button.title=t.name;button.setAttribute('aria-label',`${t.name}, ${outdoor(t)?'уличная мебель':t.kind==='flowerbed'?'клумба':'крона'} ${gardenSize(t)}${moving?', перемещение стрелками':''}`);
    Object.assign(button.style,{left:`${t.x/plot.width*100}%`,top:`${t.y/plot.depth*100}%`,width:`${RoomoryEstate.treeBuilding(t).width/plot.width*100}%`,height:`${RoomoryEstate.treeBuilding(t).depth/plot.depth*100}%`,touchAction:moving?'none':'auto'});
    const img=document.createElement('img');img.src=outdoor(t)?(t.kind==='bench'?'assets/outdoor-bench.svg':'assets/outdoor-table.svg'):t.kind==='flowerbed'?(t.shape==='rectangle'?'assets/flowerbed-rectangle.svg':'assets/flowerbed-top.svg'):({oak:'assets/tree-oak.svg',pine:'assets/tree-pine.svg',fruit:'assets/tree-fruit.svg'}[t.variety]||'assets/tree-top.svg');img.alt='';if(outdoor(t)){const odd=(t.rotation||0)%180!==0;Object.assign(img.style,{position:'absolute',left:'50%',top:'50%',width:`${odd?t.depth/t.width*100:100}%`,height:`${odd?t.width/t.depth*100:100}%`,transform:`translate(-50%,-50%) rotate(${t.rotation||0}deg)`});}button.append(img);plan.append(button);
    if(moving){const fix=estateButton('✓',()=>{estateMovingId=null;commit('Расположение зафиксировано.');},'garden-fix');fix.dataset.fixId=t.id;fix.setAttribute('aria-label',`Зафиксировать: ${t.name}`);fix.title='Зафиксировать расположение';plan.append(fix);positionGardenFix(t);}
    const card=element('section','estate-building-card tree-card');card.append(element('strong','',t.name),element('p','',`${outdoor(t)?(t.kind==='bench'?'Лавочка':'Стол'):t.kind==='flowerbed'?'Клумба':'Крона'} ${gardenSize(t)}`));const actions=element('div','estate-actions');actions.append(estateButton('Параметры',()=>openTree(t)),estateButton(moving?'Зафиксировать':'Переместить',()=>{estateMovingId=moving?null:t.id;renderEstate();const target=document.querySelector(`[data-tree-id="${t.id}"]`);target?.focus({preventScroll:true});if(!moving)target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});}));card.append(actions);
    if(moving){const arrows=element('div','estate-move-controls');[['←',-.5,0],['↑',0,-.5],['↓',0,.5],['→',.5,0]].forEach(([label,x,y])=>arrows.append(estateButton(label,()=>moveTree(t,x,y))));if(outdoor(t))arrows.append(estateButton('↻ 90°',()=>rotateOutdoor(t)));card.append(element('p','estate-move-hint','Перетащите на плане. Шаг стрелок — 0,5 м.'),arrows);}
    card.append(estateButton(outdoor(t)?'Удалить предмет':t.kind==='flowerbed'?'Удалить клумбу':'Удалить дерево',()=>askDeletion(`Удалить «${t.name}»?`,'Объект исчезнет с плана участка.',()=>{trees.splice(trees.indexOf(t),1);estateMovingId=null;commit('Объект удалён.');}),'danger-link'));list.append(card);
    let drag=null;
    button.addEventListener('pointerdown',e=>{if(!moving||e.button!==0)return;const rect=plan.getBoundingClientRect();drag={id:e.pointerId,cx:e.clientX,cy:e.clientY,x:t.x,y:t.y,w:rect.width,h:rect.height,moved:false};button.setPointerCapture(e.pointerId);});
    button.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.cx,dy=e.clientY-drag.cy;if(!drag.moved&&Math.hypot(dx,dy)<4)return;drag.moved=true;const next={...t,x:Math.round((drag.x+dx/drag.w*plot.width)*2)/2,y:Math.round((drag.y+dy/drag.h*plot.depth)*2)/2};if(!RoomoryEstate.validTree(next,plot,buildings))return;Object.assign(t,next);button.style.left=`${t.x/plot.width*100}%`;button.style.top=`${t.y/plot.depth*100}%`;positionGardenFix(t);});
    const finish=e=>{if(!drag||e.pointerId!==drag.id)return;const old=drag;drag=null;if(e.type==='pointercancel'){t.x=old.x;t.y=old.y;}if(old.moved){button.suppressClick=true;commit('Расположение сохранено.');}};button.addEventListener('pointerup',finish);button.addEventListener('pointercancel',finish);
    button.addEventListener('keydown',e=>{const d={ArrowLeft:[-.5,0],ArrowRight:[.5,0],ArrowUp:[0,-.5],ArrowDown:[0,.5]}[e.key];if(!moving||!d)return;e.preventDefault();moveTree(t,...d);document.querySelector(`[data-tree-id="${t.id}"]`)?.focus({preventScroll:true});});
  });
}
function doorFromEditor(){const wall=document.querySelector('#room-door-wall').value;return wall?{wall,offset:document.querySelector('#room-door-offset').valueAsNumber,width:document.querySelector('#room-door-width').valueAsNumber}:null;}
function appendDoor(container,r,d){
  if(!d||!RG.validDoor(r,d))return;const node=element('span','room-door');
  Object.assign(node.style,{width:`${d.width/r.width*100}%`,height:`${d.width/r.depth*100}%`,left:d.wall==='east'?'auto':d.wall==='west'?'0':`${d.offset/r.width*100}%`,right:d.wall==='east'?'0':'auto',top:d.wall==='south'?'auto':d.wall==='north'?'0':`${d.offset/r.depth*100}%`,bottom:d.wall==='south'?'0':'auto'});
  node.title=`Дверь · ${format(d.width)} м`;node.setAttribute('aria-hidden','true');const rotation={south:0,north:180,east:270,west:90}[d.wall];node.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><g transform="rotate(${rotation} 50 50)"><path d="M0 99H100" class="door-gap"/><path d="M100 100A100 100 0 0 0 0 0" class="door-swing"/><path d="M0 100V0" class="door-leaf"/></g></svg>`;container.append(node);
}

if (isCozyDemo) {
  const link = document.querySelector('#demo-link');
  link.textContent = 'Мой проект';
  link.href = './';
  link.removeAttribute('target');
}
const requestedView = new URLSearchParams(location.search);
const requestedRoom = rooms.find(candidate => candidate.id === requestedView.get('room'));
if (requestedRoom) { setActiveRoom(requestedRoom); selectedId = room.furniture[0]?.id || null; homeOpen = false; }
if (requestedView.get('view') === 'wall' && room.id) {
  viewMode = 'wall';
  const requestedWall = requestedView.get('wall');
  if (Object.hasOwn(WG.labels, requestedWall)) activeWall = requestedWall;
  selectedId = room.furniture.find(f => f.wall === activeWall)?.id || selectedId;
}
if (requestedView.get('view') === 'home') homeOpen = true;
if (requestedView.get('view') === 'plot') plotOpen = true;
renderRoom();
if (!hasSavedProject && !storageReadFailed && (requestedView.has('room') || ['home', 'plot', 'wall'].includes(requestedView.get('view')))) openProjectStart(true);

function showWelcome() {
  setWelcomeVisible(true);
  closeInventory(true);
  listPinned = true;
  refreshInventory();
  window.scrollTo({ top: 0, behavior: 'instant' });
  document.querySelector('#welcome-title').focus({ preventScroll: true });
}
brand.addEventListener('click', event => { event.preventDefault(); showWelcome(); });
document.querySelector('#welcome-items').addEventListener('click', showWelcome);
document.querySelector('#back-to-items').addEventListener('click', showWelcome);
document.querySelector('#welcome-home').addEventListener('click', () => openBuilding('main-house'));
document.querySelector('#welcome-plot').addEventListener('click',()=>document.querySelector('#plot-button').click());
if (requestedView.get('view') === 'inventory' || (!requestedView.has('view') && !requestedView.has('room') && !isCozyDemo)) {
  startProjectDialog.close();
  showWelcome();
}
