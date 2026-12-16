const { test } = require('node:test');
const assert = require('node:assert/strict');
const data = require('../data.js');
function fixture() {
  return { format: 'roomory-backup', version: 1, roomId: 'r', selectedId: 'f', rooms: [{ id: 'r', name: 'Комната', width: 3, depth: 2, furniture: [{ id: 'f', name: 'Шкаф', type: 'wardrobe', width: 1, depth: .5, x: 0, y: 0, rotation: 0, sections: [{ id: 's', name: 'Полка', items: [{ id: 'i', name: 'Кабель', quantity: 2, note: 'В чехле' }] }] }] }] };
}
test('JSON round trip preserves records, notes, geometry and selection', () => {
  const first = data.validate(fixture(), true);
  assert.deepEqual(data.parse(JSON.stringify({ format: 'roomory-backup', ...first }), true), first);
  assert.deepEqual(data.summary(first), { rooms: 1, furniture: 1, items: 1 });
  assert.equal(first.rooms[0].furniture[0].sections[0].items[0].note, 'В чехле');
});
test('quick items, favorites and tags survive a backup without requiring rooms or furniture', () => {
  const quickItem = { id: 'quick-1', name: 'Переходник', object: 'Коричневый шкаф', place: '3-я полка',
    note: 'В синем чехле', favorite: true, tags: ['Участок', ' участок ', 'Работа'], quantity: 1 };
  const value = data.validate({ version: 1, rooms: [], quickItems: [quickItem] });
  assert.deepEqual(data.parse(JSON.stringify({ format: 'roomory-backup', ...value }), true), value);
  assert.deepEqual(value.quickItems, [{ ...quickItem, tags: ['Участок', 'Работа'] }]);
  assert.deepEqual(data.summary(value), { rooms: 0, furniture: 0, items: 1 });
  const planned = fixture();
  planned.rooms[0].furniture[0].sections[0].items[0].tags = ['Резерв'];
  planned.rooms[0].furniture[0].sections[0].items[0].favorite = true;
  planned.quickItems = [{ ...quickItem, id: 'i' }];
  assert.throws(() => data.validate(planned), /идентификатор/);
  planned.quickItems[0].id = 'quick-1';
  const withPlan = data.validate(planned);
  assert.deepEqual(withPlan.rooms[0].furniture[0].sections[0].items[0].tags, ['Резерв']);
  assert.equal(withPlan.rooms[0].furniture[0].sections[0].items[0].favorite, true);
  assert.equal(data.summary(withPlan).items, 2);
});
test('validation copies input and migrates older sections without mutating originals', () => {
  const input = fixture(); delete input.rooms[0].furniture[0].sections[0].id;
  const result = data.validate(input);
  assert.equal(input.rooms[0].furniture[0].sections.length, 1);
  assert.ok(result.rooms[0].furniture[0].sections[0].id);
  assert.equal(result.rooms[0].furniture[0].sections.at(-1).system, true);
  assert.notEqual(result.rooms, input.rooms);
});
test('the last storage section survives backup and must belong to its furniture', () => {
  const input = fixture();
  const furniture = input.rooms[0].furniture[0];
  furniture.lastSectionId = 's';
  furniture.sections[0].name = 'Верхняя полка';
  const saved = data.parse(JSON.stringify(input), true);
  assert.equal(saved.rooms[0].furniture[0].lastSectionId, 's');
  const other = { ...structuredClone(furniture), id: 'other', lastSectionId: 's',
    sections: [{ id: 'other-section', name: 'Ящик', items: [] }] };
  input.rooms[0].furniture.push(other);
  const restored = data.validate(input);
  assert.equal(restored.rooms[0].furniture[1].lastSectionId, undefined);
  assert.equal(restored.rooms[0].furniture[0].sections[0].name, 'Верхняя полка');
});
test('rejects duplicates at room, furniture, section and item level', () => {
  for (const level of ['room', 'furniture', 'section', 'item']) {
    const input = fixture(); const r = input.rooms[0], f = r.furniture[0], s = f.sections[0];
    if (level === 'room') input.rooms.push(structuredClone(r));
    if (level === 'furniture') r.furniture.push(structuredClone(f));
    if (level === 'section') f.sections.push(structuredClone(s));
    if (level === 'item') s.items.push(structuredClone(s.items[0]));
    assert.throws(() => data.validate(input, true), /идентификатор/);
  }
});
test('rejects out-of-bounds furniture, invalid quantities, angles and oversized notes', () => {
  for (const mutate of [
    p => { p.rooms[0].width = 0; },
    p => { p.rooms[0].furniture[0].x = 3; },
    p => { p.rooms[0].furniture[0].rotation = 45; },
    p => { p.rooms[0].furniture[0].sections[0].items[0].quantity = 1.5; },
    p => { p.rooms[0].furniture[0].sections[0].items[0].quantity = 0; },
    p => { p.rooms[0].furniture[0].sections[0].items[0].note = 'a'.repeat(1001); },
  ]) { const input = fixture(); mutate(input); assert.throws(() => data.validate(input, true)); }
});
test('rejects invalid JSON, wrong format and unknown version', () => {
  assert.throws(() => data.parse('{broken', true), /JSON/);
  assert.throws(() => data.validate({ ...fixture(), version: 2 }, true), /версия/);
  assert.throws(() => data.validate({ ...fixture(), format: 'other' }, true), /резервная копия/);
});
test('empty project can be restored; arbitrary keys are not copied', () => {
  assert.deepEqual(data.validate({ version: 1, rooms: [] }), { version: 1, ...require('../estate.js').defaults(), activeBuildingId: 'main-house', activeFloor: 1, rooms: [], roomId: null, selectedId: null });
  const input = fixture(); input.rooms[0].injected = 'ignored';
  assert.equal(data.validate(input).rooms[0].injected, undefined);
});
test('a BOM-prefixed UTF-8 backup is accepted', () => assert.equal(data.parse('\uFEFF' + JSON.stringify(fixture()), true).rooms.length, 1));

test('a project at the room limit round-trips and an extra room is rejected', () => {
  const room = fixture().rooms[0];
  const rooms = Array.from({ length: data.limits.rooms }, (_, index) => ({
    ...room, id: `room-${index}`, furniture: [],
  }));
  const project = data.validate({ version: 1, rooms });
  assert.equal(data.parse(JSON.stringify(project)).rooms.length, data.limits.rooms);
  assert.throws(
    () => data.validate({ version: 1, rooms: [...rooms, { ...rooms[0], id: 'extra-room' }] }),
    /Комнаты: ожидается список, не более 100/,
  );
});

test('legacy furniture at the custom section limit can be saved after migration', () => {
  const input = fixture();
  const furniture = input.rooms[0].furniture[0];
  furniture.sections = Array.from({ length: data.limits.customSectionsPerFurniture }, (_, index) => ({
    id: `section-${index}`, name: `Полка ${index + 1}`, items: [],
  }));
  const migrated = data.validate(input);
  const sections = migrated.rooms[0].furniture[0].sections;
  assert.equal(sections.length, data.limits.customSectionsPerFurniture + 1);
  assert.equal(sections.at(-1).system, true);
  assert.deepEqual(data.parse(JSON.stringify(migrated)), migrated);
  furniture.sections.push({ id: 'extra-section', name: 'Лишняя полка', items: [] });
  assert.throws(() => data.validate(input), /пользовательских мест хранения/);
});

test('photos survive a backup for both quick entries and furniture items', () => {
  const project = fixture();
  const photo = 'data:image/jpeg;base64,/9j/2Q==';
  const stored = project.rooms[0].furniture[0].sections[0].items[0];
  stored.photo = photo;
  project.quickItems = [{ id: 'q', name: 'Часы', photo, tags: [], quantity: 1 }];
  const restored = data.parse(JSON.stringify(project), true);
  assert.equal(restored.quickItems[0].photo, photo);
  assert.equal(restored.rooms[0].furniture[0].sections[0].items[0].photo, photo);
  for (const item of [stored, project.quickItems[0]]) {
    for (const invalid of ['https://example.com/image.jpg', 'data:image/svg+xml;base64,AAAA',
      'data:image/jpeg;base64,/9j/AAAA', photo + 'A'.repeat(data.photoLimit), null]) {
      item.photo = invalid;
      assert.throws(() => data.validate(project), /фото/);
    }
    item.photo = photo;
  }
});
