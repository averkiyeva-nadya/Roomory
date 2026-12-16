'use strict';

// Shared browser/Node validation. Return a fresh, whitelisted copy, never the input object.
const RoomoryData = (() => {
  const walls = typeof module !== 'undefined' ? require('./wall-geometry.js') : RoomoryWallGeometry;
  const estate = typeof module !== 'undefined' ? require('./estate.js') : RoomoryEstate;
  const roomGeometry=typeof module!=='undefined'?require('./room-geometry.js'):RoomoryRoomGeometry;
  const MAX_BYTES = 5 * 1024 * 1024;
  const photoLimit = 40 * 1024;
  function photoFields(item) {
    if (item.photo === undefined) return {};
    const photo = item.photo;
    const prefix = 'data:image/jpeg;base64,';
    if (typeof photo !== 'string' || photo.length > photoLimit ||
        !photo.startsWith(prefix + '/9j/') || (photo.length - prefix.length) % 4 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(photo.slice(prefix.length))) {
      throw new Error('Некорректное фото вещи.');
    }
    const bytes = atob(photo.slice(prefix.length));
    if (!bytes.endsWith('\xff\xd9')) throw new Error('Повреждённое фото вещи.');
    return { photo };
  }
  const limits = Object.freeze({
    buildings: 50,
    gardenObjects: 200,
    rooms: 100,
    furniturePerRoom: 500,
    customSectionsPerFurniture: 200,
    itemsPerSection: 10000,
    itemsPerProject: 20000,
  });
  const quickLimits = Object.freeze({ name: 80, object: 120, place: 120, note: 1000, tags: 12, tag: 40 });
  const searchKey = value => value.normalize('NFKC').toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
  function quickFields(input) {
    const fields = {};
    for (const [field, label] of [['name', 'Название вещи'], ['object', 'Объект хранения'], ['place', 'Место хранения'], ['note', 'Описание']]) {
      const raw = input[field] ?? '';
      if (typeof raw !== 'string' || raw.length > quickLimits[field] || field === 'name' && !raw.trim()) {
        throw new Error(field === 'name' ? `Введите название от 1 до ${quickLimits.name} символов.` : `${label}: не более ${quickLimits[field]} символов.`);
      }
      fields[field] = raw.trim();
    }
    return { ...fields, tags: normalizeTags(input.tags) };
  }
  function normalizeTags(input) {
    if (!Array.isArray(input)) throw new Error('Теги должны быть списком.');
    const tags = new Map();
    for (const tag of input) {
      if (typeof tag !== 'string' || tag.trim().length > quickLimits.tag) throw new Error(`Тег: не более ${quickLimits.tag} символов.`);
      if (tag.includes(',')) throw new Error('Внутри одного тега не должно быть запятых.');
      const key = searchKey(tag);
      if (key && !tags.has(key)) tags.set(key, tag.trim());
    }
    if (tags.size > quickLimits.tags) throw new Error(`Можно добавить не более ${quickLimits.tags} тегов.`);
    return [...tags.values()];
  }
  const furnitureCatalog=typeof module!=='undefined'?require('./furniture.js'):RoomoryFurniture;
  const types = new Set(furnitureCatalog.types);
  const retiredFurniture = new Map([
    ['cabinet', { type: 'wardrobe', height: .9 }],
    ['workbench', { type: 'desk', height: .9 }],
  ]);
  function validate(input, backup = false) {
    const fail = message => { throw new Error(message); };
    const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    if (!object(input) || input.version !== 1) fail('Неподдерживаемый формат или версия проекта. Нужна версия 1.');
    if (backup && input.format !== 'roomory-backup') fail('Это не резервная копия Roomory.');
    const ids = new Set();
    const id = (value, where) => {
      if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,120}$/.test(value) || ids.has(value)) fail(`${where}: неверный или повторяющийся идентификатор.`);
      ids.add(value); return value;
    };
    const text = (value, max, where, empty = false) => {
      if (typeof value !== 'string' || value.length > max || (!empty && !value.trim())) fail(`${where}: ${empty ? 'текст' : 'название'} должно содержать ${empty ? 'не более' : 'от 1 до'} ${max} символов.`);
      return value.trim();
    };
    const list = (value, limit, where) => {
      if (!Array.isArray(value) || value.length > limit) fail(`${where}: ожидается список, не более ${limit} записей.`);
      return value;
    };
    const size = (value, where) => {
      if (!Number.isFinite(value) || value < .1 || value > 30) fail(`${where}: размер должен быть от 0,1 до 30 м.`);
      return value;
    };
    const initial = estate.defaults();
    const plot = input.plot === undefined ? initial.plot : input.plot;
    if (!object(plot) || ![plot.width, plot.depth].every(n => Number.isFinite(n) && n >= 5 && n <= 500)) fail('Участок: размеры должны быть от 5 до 500 м.');
    const buildings = list(input.buildings === undefined ? initial.buildings : input.buildings, limits.buildings, 'Постройки').map((b, i) => {
      const where = `Постройка ${i + 1}`;
      if (!object(b) || !['house', 'shed', 'garage', 'gazebo', 'other'].includes(b.kind)) fail(`${where}: неизвестный тип.`);
      const floors = b.floors === undefined ? [1] : b.floors;
      if (!Array.isArray(floors) || !floors.includes(1) ||
          floors.some(floor => !Number.isSafeInteger(floor) || floor < 1) ||
          new Set(floors).size !== floors.length) fail(`${where}: неверный список этажей.`);
      return { id: id(b.id, where), name: text(b.name, 60, where), kind: b.kind, shape: b.shape, ...(b.shapeParams !== undefined ? { shapeParams: b.shapeParams && typeof b.shapeParams === 'object' && !Array.isArray(b.shapeParams) ? Object.fromEntries(['c','d','e'].filter(key => Object.hasOwn(b.shapeParams,key)).map(key=>[key,b.shapeParams[key]])) : null } : {}), x: b.x, y: b.y, width: b.width, depth: b.depth, rotation: b.rotation, floors: [...floors].sort((a, b) => a - b) };
    });
    if (!buildings.some(b => b.id === 'main-house')) fail('В проекте должен оставаться основной дом.');
    const trees=list(input.trees??[],limits.gardenObjects,'Садовые объекты').map((t,i)=>{const where=`Дерево ${i+1}`;if(!object(t))fail(`${where}: неверная запись.`);if(t.kind!==undefined&&!['tree','flowerbed','bench','table'].includes(t.kind))fail(`${where}: неизвестный вид озеленения.`);if(t.shape!==undefined&&(t.kind!=='flowerbed'||!['circle','rectangle'].includes(t.shape)))fail(`${where}: неизвестная форма клумбы.`);if(t.variety!==undefined&&(['flowerbed','bench','table'].includes(t.kind)||!['broadleaf','oak','pine','fruit'].includes(t.variety)))fail(`${where}: неизвестный вид дерева.`);if(['bench','table'].includes(t.kind)&&![0,90,180,270].includes(t.rotation??0))fail(`${where}: неверный поворот.`);return{id:id(t.id,where),...(t.kind?{kind:t.kind}:{}),...(t.shape?{shape:t.shape}:{}),...(t.variety?{variety:t.variety}:{}),...(['bench','table'].includes(t.kind)?{rotation:t.rotation??0}:{}),...((['bench','table'].includes(t.kind)||t.kind==='flowerbed'&&t.shape==='rectangle')?{width:t.width,depth:t.depth}:{}),name:text(t.name,60,where),x:t.x,y:t.y,diameter:(['bench','table'].includes(t.kind)||t.kind==='flowerbed'&&t.shape==='rectangle')?t.width:t.diameter};});
    trees.forEach(t=>{if(!estate.validTree(t,plot,buildings))fail(`${t.name}: крона выходит за участок, пересекает постройку или имеет неверный диаметр (0,5–15 м).`);});
    buildings.forEach(b => { if (b.width<1||b.depth<1||!estate.valid(b, plot, buildings,trees)) fail(`${b.name}: постройки пересекаются, имеют неверные размеры или выходят за участок.`); });
    let itemCount = 0;
    const rooms = list(input.rooms, limits.rooms, 'Комнаты').map((r, ri) => {
      const where = `Комната ${ri + 1}`;
      if (!object(r)) fail(`${where}: неверная запись.`);
      const result = { id: id(r.id, where), name: text(r.name, 60, where), width: size(r.width, where), depth: size(r.depth, where) };
      if(r.cut!=null){if(!object(r.cut))fail(`${where}: неверный вырез.`);result.cut={corner:r.cut.corner,length:r.cut.length,width:r.cut.width};if(!roomGeometry.validCut(result))fail(`${where}: вырез должен оставлять не менее 0,1 м с каждой стороны.`);}
      if(Object.hasOwn(r,'door')){result.door=r.door===null?null:object(r.door)?{wall:r.door.wall,offset:r.door.offset,width:r.door.width}:undefined;if(!roomGeometry.validDoor(result,result.door))fail(`${where}: дверь не помещается на выбранной стене.`);}
      result.buildingId = r.buildingId ?? 'main-house';
      const building = buildings.find(b => b.id === result.buildingId);
      if (!building) fail(`${where}: постройка не найдена.`);
      result.floor = r.floor === undefined ? 1 : r.floor;
      if (!building.floors.includes(result.floor)) fail(`${where}: этаж не найден в постройке.`);
      if(r.buildingRect !== undefined) {
        if(!object(r.buildingRect))fail(`${where}: неверное положение комнаты.`);
        result.buildingRect=Object.fromEntries(['x','y','width','depth'].map(key=>[key,r.buildingRect[key]]));
        const base = estate.canonical(building);
        if (!estate.roomRectValid(result.buildingRect, building) ||
            Math.abs(result.width - result.buildingRect.width * base.width) > .011 ||
            Math.abs(result.depth - result.buildingRect.depth * base.depth) > .011) {
          fail(`${where}: комната выходит за контур постройки или размеры не совпадают со схемой.`);
        }
      }
      result.wallHeight = r.wallHeight ?? 2.7;
      if (!Number.isFinite(result.wallHeight) || result.wallHeight < .5 || result.wallHeight > 10) fail(`${where}: высота стен должна быть от 0,5 до 10 м.`);
      result.furniture = list(r.furniture, limits.furniturePerRoom, where).map((f, fi) => {
        const place = `${where}, мебель ${fi + 1}`;
        if (!object(f)) fail(`${place}: неизвестный тип мебели.`);
        const retired = retiredFurniture.get(f.type);
        const type = retired?.type ?? f.type;
        if (!types.has(type)) fail(`${place}: неизвестный тип мебели.`);
        const item = { id: id(f.id, place), name: text(f.name, 60, place), type, width: size(f.width, place), depth: size(f.depth, place), x: f.x, y: f.y, rotation: f.rotation };
        if (!Number.isFinite(f.x) || !Number.isFinite(f.y) || f.x < 0 || f.y < 0 || f.x + f.width > r.width + 1e-8 || f.y + f.depth > r.depth + 1e-8) fail(`${place}: мебель выходит за границы комнаты.`);
        if (![0, 90, 180, 270].includes(f.rotation)) fail(`${place}: угол должен быть 0, 90, 180 или 270°.`);
        item.wall = f.wall ?? null; item.height = f.height ?? retired?.height ?? walls.heightOf(item); item.elevation = f.elevation ?? 0;
        if (item.wall !== null && !Object.hasOwn(walls.labels, item.wall)) fail(`${place}: неизвестная стена.`);
        if (!walls.valid(item, result)) fail(`${place}: мебель выходит за контур комнаты, попадает в вырез или не помещается по высоте.`);
        if (item.wall) { const pinned = walls.pin(item, result); if (Math.abs(pinned.x - item.x) > 1e-6 || Math.abs(pinned.y - item.y) > 1e-6) fail(`${place}: положение мебели не совпадает с выбранной стеной.`); }
        const names = new Set(); let systemCount = 0;
        item.sections = list(f.sections, limits.customSectionsPerFurniture + 1, place).map((s, si) => {
          const shelf = `${place}, место ${si + 1}`;
          if (!object(s) || (s.system !== undefined && typeof s.system !== 'boolean')) fail(`${shelf}: неверная запись места хранения.`);
          const section = { id: id(s.id === undefined ? `section-${crypto.randomUUID()}` : s.id, shelf), name: text(s.name, 60, shelf), items: [] };
          if (s.system === true) { section.system = true; systemCount++; if (section.name !== 'Без отдельной полки') fail(`${shelf}: системное место должно называться «Без отдельной полки».`); }
          const key = section.name.toLocaleLowerCase('ru');
          if (names.has(key)) fail(`${place}: повторяется название места хранения.`);
          names.add(key);
          section.items = list(s.items, limits.itemsPerSection, shelf).map(i => {
            if (++itemCount > limits.itemsPerProject) fail(`В проекте слишком много вещей: максимум ${limits.itemsPerProject} записей.`);
            if (!object(i)) fail(`${shelf}: неверная запись вещи.`);
            const value = { ...photoFields(i), id: id(i.id, shelf), name: text(i.name, 80, shelf), quantity: i.quantity, note: text(i.note ?? '', 1000, shelf, true), icon: text(i.icon ?? '▣', 8, shelf, true) || '▣' };
            if (!Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 999999) fail(`${shelf}: количество должно быть целым от 1 до 999999.`);
            const tags = normalizeTags(i.tags === undefined ? [] : i.tags);
            if (tags.length) value.tags = tags;
            if (i.favorite === true) value.favorite = true;
            return value;
          });
          return section;
        });
        if (systemCount > 1) fail(`${place}: несколько системных мест хранения.`);
        if (item.sections.length - systemCount > limits.customSectionsPerFurniture) {
          fail(`${place}: не более ${limits.customSectionsPerFurniture} пользовательских мест хранения.`);
        }
        if (!systemCount) {
          if (names.has('без отдельной полки')) fail(`${place}: название «Без отдельной полки» зарезервировано.`);
          item.sections.push({ id: id(`section-${crypto.randomUUID()}`, place), name: 'Без отдельной полки', system: true, items: [] });
        }
        // Keep the unassigned section last, as expected by the content editor.
        item.sections.sort((a, b) => Number(Boolean(a.system)) - Number(Boolean(b.system)));
        if (item.sections.some(section => section.id === f.lastSectionId)) {
          item.lastSectionId = f.lastSectionId;
        }
        return item;
      });
      return result;
    });
    const quickItems = list(input.quickItems === undefined ? [] : input.quickItems, limits.itemsPerProject - itemCount, 'Быстрые записи').map((item, index) => {
      const where = `Быстрая запись ${index + 1}`;
      if (!object(item)) fail(`${where}: неверная запись вещи.`);
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999999) fail(`${where}: количество должно быть целым от 1 до 999999.`);
      return { id: id(item.id, where), ...quickFields(item), ...photoFields(item), quantity: item.quantity, ...(item.favorite === true ? { favorite: true } : {}) };
    });
    const layouts = new Map();
    function layoutOf(room) {
      const key = `${room.buildingId}:${room.floor}`;
      if (!layouts.has(key)) layouts.set(key, []);
      return layouts.get(key);
    }
    rooms.forEach(room => {
      if (!room.buildingRect) return;
      const layout = layoutOf(room);
      const building = buildings.find(b => b.id === room.buildingId);
      if (!estate.roomRectValid(room.buildingRect, building, layout)) fail(`${room.name}: комнаты на одном этаже пересекаются.`);
      layout.push(room.buildingRect);
    });
    rooms.forEach((room, index) => {
      if (room.buildingRect || input.rooms[index].floor !== undefined) return;
      const layout = layoutOf(room);
      const building = buildings.find(b => b.id === room.buildingId);
      const rect = estate.placeRoom(room, building, layout);
      if (rect) {
        room.buildingRect = rect;
        layout.push(rect);
      }
    });
    const activeId = buildings.some(b => b.id === input.activeBuildingId) ? input.activeBuildingId : (rooms.find(r => r.id === input.roomId)?.buildingId || 'main-house');
    const selectedRoom = rooms.find(r => r.id === input.roomId && r.buildingId === activeId);
    const activeBuilding = buildings.find(b => b.id === activeId);
    const activeFloor = activeBuilding.floors.includes(input.activeFloor) ? input.activeFloor : selectedRoom?.floor ?? 1;
    const room = input.roomId === null && input.activeFloor !== undefined ? null :
      (selectedRoom?.floor === activeFloor ? selectedRoom : rooms.find(r => r.buildingId === activeId && r.floor === activeFloor));
    return { version: 1, plot: { width: plot.width, depth: plot.depth }, trees, buildings, activeBuildingId: activeId, activeFloor, rooms, ...(quickItems.length ? { quickItems } : {}), roomId: room?.id || null, selectedId: room?.furniture.find(f => f.id === input.selectedId)?.id || room?.furniture[0]?.id || null };
  }
  function parse(text, backup = false) {
    let input;
    try { input = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('Файл не содержит корректный JSON.'); }
    return validate(input, backup);
  }
  function summary(project) {
    const furniture = project.rooms.flatMap(r => r.furniture);
    return { rooms: project.rooms.length, furniture: furniture.length, items: (project.quickItems?.length ?? 0) + furniture.reduce((total, f) => total + f.sections.reduce((count, s) => count + s.items.length, 0), 0) };
  }
  return { MAX_BYTES, photoLimit, limits, normalizeTags, quickFields, searchKey, validate, parse, summary };
})();
if (typeof module !== 'undefined') module.exports = RoomoryData;
