const test=require('node:test');const assert=require('node:assert/strict');
const E=require('../estate.js'),R=require('../room-geometry.js'),D=require('../data.js');
const plot={width:30,depth:30};const building=(shape,rotation=0)=>({id:'main-house',name:'Дом',kind:'house',shape,x:0,y:0,width:10,depth:8,rotation});
test('curved footprints allow free bounding-box corners but reject occupied areas',()=>{for(const shape of ['ellipse','semicircle','rounded']){const b={...building(shape),width:40,depth:40},corner={...building('rectangle'),id:'corner',width:1,depth:1};assert.equal(E.valid(corner,{width:50,depth:50},[b]),true,shape);assert.equal(E.valid({...corner,x:19,y:19},{width:50,depth:50},[b]),false,shape);}});
test('inscribed rooms fit curved contours at all rotations; full bounding rooms fail',()=>{for(const shape of ['ellipse','semicircle','rounded'])for(const rotation of [0,90,180,270]){const b=building(shape,rotation);for(const rect of E.initialRooms(b))assert.equal(E.roomRectValid(rect,b),true,`${shape} ${rotation}`);assert.equal(E.roomRectValid({x:0,y:0,width:1,depth:1},b),false);}});
test('trees and curved forms round-trip; invalid trees and duplicate identifiers fail',()=>{const b=building('semicircle'),project={version:1,plot,buildings:[b],trees:[{id:'tree-1',name:'Яблоня',x:15,y:15,diameter:3}],rooms:[]};const next=D.parse(JSON.stringify(project));assert.equal(next.buildings[0].shape,'semicircle');assert.deepEqual(next.trees,project.trees);for(const patch of [{diameter:0},{diameter:16},{x:29},{x:3,y:3},{id:'main-house'}])assert.throws(()=>D.validate({...project,trees:[{...project.trees[0],...patch}]}));assert.equal(E.valid(b,{width:8,depth:8},[],[]),false);});
test('door placement follows each wall, rejects overflow and cut-away wall sections',()=>{const r={width:5,depth:4};for(const wall of ['north','east','south','west']){assert.equal(R.validDoor(r,{wall,offset:1,width:.8}),true);assert.equal(R.validDoor(r,{wall,offset:4,width:2}),false);}for(const corner of R.corners){const cut={...r,cut:{corner,length:2,width:1}};assert.equal(R.validDoor(cut,R.doorOf(cut)),true);const wall=corner[0]==='n'?'north':'south',offset=corner[1]==='w'?0:4;assert.equal(R.validDoor(cut,{wall,offset,width:.8}),false);}assert.equal(R.validDoor(r,null),true);assert.equal(R.validDoor(r,{wall:'ceiling',offset:0,width:1}),false);});
test('doors persist in backups, support no door, and prevent invalid resized rooms',()=>{const base={version:1,rooms:[{id:'room',name:'Комната',width:5,depth:4,door:{wall:'east',offset:2,width:.8,extra:true},furniture:[]}]};const next=D.validate(base);assert.deepEqual(next.rooms[0].door,{wall:'east',offset:2,width:.8});assert.throws(()=>D.validate({...base,rooms:[{...base.rooms[0],depth:2}]}));assert.equal(D.validate({...base,rooms:[{...base.rooms[0],door:null}]}).rooms[0].door,null);assert.deepEqual(D.validate({version:1,rooms:[]}).trees,[]);});
test('gazebo polygon forms keep rooms inside and survive backup',()=>{for(const shape of ['rectangle','ellipse','hexagon','octagon'])for(const rotation of [0,90,180,270]){const b={...building(shape,rotation),kind:'gazebo'},base=E.canonical(b),layout=E.initialRooms(b),rooms=layout.map((r,i)=>({id:`pavilion-room-${i}`,name:`Комната ${i+1}`,width:r.width*base.width,depth:r.depth*base.depth,buildingId:b.id,buildingRect:r,furniture:[]}));const result=D.validate({version:1,plot,buildings:[b],rooms});assert.equal(result.buildings[0].kind,'gazebo');assert.equal(result.rooms.length,layout.length);}});
test('cozy showcase has two complete floors, a round gazebo and useful garden objects', () => {
  const demo = require('../demo.js');
  const copy = structuredClone(demo);
  const result = D.validate(demo);
  const house = result.buildings.find(b => b.id === 'main-house');
  assert.deepEqual(demo, copy);
  assert.deepEqual(house.floors, [1, 2]);
  assert.equal(result.rooms.length, 12);
  for (const floor of house.floors) {
    assert.equal(result.rooms.filter(r => r.buildingId === house.id && r.floor === floor && r.buildingRect).length, 4);
  }
  assert.ok(result.buildings.some(b => b.kind === 'garage' && b.shape === 'l'));
  assert.ok(result.buildings.some(b => b.kind === 'gazebo' && b.shape === 'ellipse'));
  assert.equal(result.trees.filter(t => ['bench', 'table'].includes(t.kind)).length, 2);
  assert.ok(result.trees.every(t => t.kind !== 'flowerbed' && t.variety !== 'pine'));
  const furniture = result.rooms.flatMap(r => r.furniture);
  assert.equal(furniture.filter(f => f.wall === 'north' && f.type === 'shelf').length, 2);
  const items = furniture.flatMap(f => f.sections.flatMap(s => s.items));
  assert.equal(items.filter(i => i.name === 'Плед').length, 3);
  assert.ok(items.some(i => i.favorite));
  assert.ok(items.some(i => i.tags?.includes('ремонт')));
  assert.ok(result.quickItems.some(i => i.favorite && i.object));
  assert.throws(() => D.validate({ ...demo, trees: [{ ...demo.trees[0], kind: 'unknown' }] }));
});
test('rectangular flowerbeds use both dimensions for collision and backup',()=>{const t={id:'flowers',kind:'flowerbed',name:'Ромашки',shape:'rectangle',width:4,depth:1.5,diameter:4,x:16,y:16};assert.deepEqual(E.treeBuilding(t),{id:'flowers',kind:'tree',x:16,y:16,width:4,depth:1.5,rotation:0,shape:'rectangle'});const p={version:1,...E.defaults(),trees:[t],rooms:[]};assert.deepEqual(D.validate(p).trees[0],t);assert.equal(E.validTree({...t,depth:0},plot,[]),false);assert.equal(E.validTree({...t,x:29},plot,[]),false);assert.throws(()=>D.validate({...p,trees:[{...t,shape:'triangle'}]}));});
test('tree varieties round-trip while older trees retain their default appearance',()=>{for(const variety of ['broadleaf','oak','pine','fruit']){const t={id:'tree-variety',name:'Дерево',x:20,y:20,diameter:2,variety};assert.equal(D.validate({version:1,...E.defaults(),trees:[t],rooms:[]}).trees[0].variety,variety);}assert.throws(()=>D.validate({version:1,...E.defaults(),trees:[{id:'bad',name:'Дерево',x:20,y:20,diameter:2,variety:'unknown'}],rooms:[]}));});
test('outdoor benches and tables preserve size and rotation in backups',()=>{for(const kind of ['bench','table'])for(const rotation of [0,90,180,270]){const t={id:`outdoor-${kind}`,kind,name:'Садовая мебель',x:20,y:20,width:rotation%180?.6:2,depth:rotation%180?2:.6,diameter:2,rotation};const result=D.validate({version:1,...E.defaults(),trees:[t],rooms:[]});assert.equal(result.trees[0].rotation,rotation);assert.equal(result.trees[0].width,t.width);assert.equal(E.treeBuilding(t).shape,'rectangle');assert.equal(E.validTree({...t,x:30},plot,[]),false);assert.throws(()=>D.validate({version:1,...E.defaults(),trees:[{...t,rotation:45}],rooms:[]}));}});
