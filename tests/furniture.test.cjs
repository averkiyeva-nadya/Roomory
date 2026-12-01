const {test}=require('node:test');
const assert=require('node:assert/strict');
const furniture=require('../furniture.js');
const data=require('../data.js');
const walls=require('../wall-geometry.js');
test('all catalog furniture types retain geometry and contents through JSON backup',()=>{
 const records=Object.values(furniture.catalog).map((p,index)=>({id:`f${index}`,name:p.id==='other'?'Ниша под лестницей':p.label,type:p.id,width:p.width,depth:p.depth,x:0,y:0,rotation:0,height:p.height,elevation:p.id==='wall-shelf'?1.4:0,wall:p.id==='wall-shelf'?'north':null,sections:[{id:`s${index}`,name:'Место',items:[{id:`i${index}`,name:'Вещь',quantity:2,note:'Заметка'}]}]}));
 const project=data.validate({version:1,rooms:[{id:'r',name:'Комната',width:10,depth:10,furniture:records}],roomId:'r'});
 assert.equal(project.rooms[0].furniture.length,20);
 assert.deepEqual(data.parse(JSON.stringify({format:'roomory-backup',...project}),true),project);
 for(const p of Object.values(furniture.catalog))assert.equal(walls.heightOf({type:p.id}),p.height);
 assert.equal(project.rooms[0].furniture.find(f=>f.type==='wall-shelf').elevation,1.4);
 assert.equal(project.rooms[0].furniture.find(f=>f.type==='other').name,'Ниша под лестницей');
});

test('retired furniture imports into the current catalog without changing stored contents or size', () => {
  const contents = [{ id: 's1', name: 'Полка', items: [{ id: 'i1', name: 'Кабель', quantity: 2, note: 'В коробке' }] }];
  const project = data.validate({ version: 1, rooms: [{ id: 'r', name: 'Гараж', width: 4, depth: 4, furniture: [
    { id: 'f1', name: 'Мебель у стены', type: 'cabinet', width: .8, depth: .45, x: 0, y: 0, rotation: 0, sections: contents },
    { id: 'f2', name: 'Рабочее место', type: 'workbench', width: 1.5, depth: .7, x: 1, y: 0, rotation: 0, height: 1.1, sections: [] },
  ] }] });
  const [wardrobe, desk] = project.rooms[0].furniture;
  assert.equal(wardrobe.type, 'wardrobe');
  assert.equal(wardrobe.height, .9);
  assert.equal(wardrobe.name, 'Мебель у стены');
  assert.deepEqual(wardrobe.sections[0].items[0], { ...contents[0].items[0], icon: '▣' });
  assert.deepEqual([desk.type, desk.width, desk.depth, desk.height], ['desk', 1.5, .7, 1.1]);
  assert.equal(furniture.catalog.cabinet, undefined);
  assert.equal(furniture.catalog.workbench, undefined);
});
