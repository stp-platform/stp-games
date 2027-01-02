// Only the numbered, dimensioned elevations travel. The observation ledger stays outside the game.
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import {load} from './check.mjs';
import {fittings} from './fittings.mjs';
import {finish,rhythm} from './tones.mjs';
import {buildingsOf, ordinary} from './pack.mjs';
import {distance, edges, gap, mix, overlaps, paved, project, side} from './geometry.mjs';
import {assemble, unpack} from '../../src/games/degringolade/parts/streets/layout.ts';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const round = v => Math.round(v * 100) / 100;
const features = ['upperArch','awning','canopy','medallion','doubleShop','pilasters','gallery','walnut','blue','burgundy','stoneRail','court','darkShop','planters','blinds'];
// After the optional features come the distant garden (524288),
// paired carriage gates (1048576) and a screened courtyard (2097152).
const fields = ['bays','openings','levels','heads','balconies','shop','door','dormers','shutters','chimneys','arches','cornice','iron','statues','roof','materials',...features,'twinGates'];
const origin = (source, key) => source?.[key] ?? 'estimated';

function locate(route) {
  let s = 0;
  const lines = edges(route.points).map(([a,b], i) => {
    const name = route.ways.find(w => i >= w.from && i < w.to)?.name;
    const start = s;
    s += distance(a,b);
    return {a,b,name,start};
  });
  return (left,right) => {
    const mid = mix(left,right,.5);
    let best = Infinity, near;
    for (const {a,b,name,start} of lines) {
      const foot = mix(a,b,project(mid,a,b)), d = distance(mid,foot);
      if (d >= best) continue;
      best = d;
      near = {street:name, station:Math.round((start + distance(a,foot) - lines[route.start].start + s) % s),
        metres:round(d), facesRoad:side(left,right,foot)>0};
    }
    return near;
  };
}

// A single map edge may comprise several nearly collinear survey edges.
function original(ring, a, b) {
  const indices = [];
  for (const [j,[p,q]] of edges(ring).entries()) {
    if (gap(p,a,b) < .34 && gap(q,a,b) < .34 && project(q,a,b)>project(p,a,b)) indices.push(j);
  }
  return indices;
}

export function design(span, b, face={}, additions={}, near={}) {
  const evidence = [...new Set([...(face.evidence??[]),...(additions.evidence??[])])];
  const promenade = near.facesRoad && near.metres<30 && /Rivoli|Castiglione/.test(near.street);
  const pavilion = near.facesRoad && near.metres<89 && near.street==='Place Charles de Gaulle';
  const count = Math.max(1, Math.round(span / (promenade || near.street === 'Place Vendôme' ? 4.1 : 3.15)));
  const bays = additions.bays ?? face.bays ?? Array(count).fill(1);
  const n = bays.length, sum = bays.reduce((a,b)=>a+b,0);
  const eaves = b.height - (b.rise || Math.min(3.2, b.height*.15));
  const floors = Math.max(1, Math.min(Math.floor(eaves/2.4), Math.abs(b.floors) || Math.round((eaves-.9)/3.15)));
  const step = eaves / (floors + .32);
  const levels = additions.levels ?? face.levels ?? [0,...Array.from({length:floors},(_,i)=>round((i+1.32)*step))];
  const top = levels.length-2;
  const retail = near.facesRoad && near.metres < 40 && /Opéra|Rivoli|Paix|Castiglione|Échelle|Champs|Vendôme/.test(near.street);
  const openings = additions.openings ?? face.openings ?? bays.map(v=>round(Math.min(1.55, span*v/sum*.49)));
  const door = additions.door ?? face.door ?? -1;
  const shop = additions.shop ?? face.shop ?? (retail ? bays : []);
  const heads = additions.heads ?? face.heads ?? bays.map((_,i)=>pavilion && i>0 && i<n-1 ? 'peak' : 'flat');
  const balconies = additions.balconies ?? face.balconies ??
    (pavilion && top>=2 && n>=3 ? [[2,Math.floor((n-3)/2),Math.floor((n-3)/2)+2]] : top>=4 ? [[2,0,n-1],[top,0,n-1]] : []);
  const dormers = additions.dormers ?? face.dormers ?? (top>2 && span>4 ? 'p' : '-').repeat(n);
  const arches = additions.arches ?? (near.facesRoad && /Vendôme|Rivoli|Castiglione/.test(near.street));
  const shutters = additions.shutters ?? pavilion;
  const chimneys = additions.chimneys ?? (span>11 && top>2 ? Math.ceil(span/22) : 0);
  const typical = {upperArch:pavilion,stoneRail:pavilion,gallery:promenade};
  const values = {bays,openings,levels,heads,balconies,shop,door,dormers,arches,shutters,chimneys,
    ...Object.fromEntries(features.map(key=>[key,additions[key]??typical[key]??false]))};
  if (additions.twinGates) {
    assert(!shop.length && door >= 0 && door+2 < n && heads[door]==='bow' && heads[door+2]==='bow');
    values.twinGates=true;
  }
  const source = Object.fromEntries(fields.map(k=>[k,additions.observed?.includes(k) ? 'observed' :
    k in additions ? 'estimated' : origin(face.source,k)]));
  const positive = v=>Number.isFinite(v)&&v>0;
  assert(n && bays.every(positive) && openings.length===n && openings.every(w=>Number.isFinite(w)&&w>=0));
  assert.equal(heads.length,n);
  assert.equal(dormers.length,n);
  assert(levels.length>1 && levels[0]===0 && levels.slice(1).every((h,i)=>positive(h-levels[i])));
  assert(balconies.every(([j,l,r])=>j>=0&&j<=top&&l>=0&&l<=r&&r<n));
  assert(shop.every(positive) && door>=-1 && door<(shop.length||n));
  assert(!Object.values(source).includes('observed') || evidence.length);
  const attribution = Object.fromEntries(fields.filter(k=>source[k]==='observed').map(k=>
    [k,additions.observed?.includes(k) ? additions.evidence : face.evidence]));
  for (const [k,keys] of Object.entries(attribution)) assert(keys?.length,'missing evidence for '+k);
  return {values,source,evidence,attribution,notes:face.notes,address:additions.address??face.address};
}

export function compile(dir) {
  const data = load(dir), id = data.route.id, out = resolve(dir,'../detail',id);
  const path = join(out,'observations.json'), edits = existsSync(path) ? read(path) : {};
  const extra = join(dir,'refs/third/REGISTER.json');
  const refs = Object.fromEntries([...data.refs,...(existsSync(extra) ? read(extra).photos ?? [] : [])].map(
    ({key,address,date,author,licence,buildings,observation,place,angle})=>[key,{address,date,author,licence,buildings,observation,place,angle}]));
  Object.assign(refs,edits.refs);
  const street = edits.street ?? [];
  for(const [key] of street) assert(key==='estimated'||key==='mapped'||refs[key],id+' missing street reference '+key);
  const numbers = join(out,'numbers.json');
  const nodes = existsSync(numbers) ? read(numbers) : [];
  const root = 'src/games/degringolade', sections = [];
  for(let i=0;existsSync(root+'/parts/streets/data/'+id+i+'.json');i++) sections.push(read(root+'/parts/streets/data/'+id+i+'.json'));
  const packet = assemble(sections), {houses} = unpack(packet);
  const ordered = buildingsOf(data), locateFace = locate(data.route);
  assert.equal(houses.length,ordered.length);
  const party = new Set(houses.flatMap(b=>b.rings.flatMap(r=>r.map((p,i)=>r[(i+1)%r.length]+'/'+p))));
  // The Montmartre survey records the first wall hit from the road
  // every metre, including lateral views. Preserve the entire drawing
  // when the register is unavailable, or for named and near returns.
  const plan = join(out,'premier-plan.json');
  const first = id==='montmartre' && existsSync(plan) ?
    new Set(read(plan).records.map(r => r.id+'/'+r.edge)) : null;
  const sheets = [], rows = [], colours = [], bases = {}, grids = {}, setbacks = {}, roofs = {};
  const rearWalls = new Map();
  const tinted = id==='etoile' || id==='opera' || edits.finishes === true;
  for(const record of [...ordered,...data.monuments.filter(b=>b.parts?.length)]) {
    const index = ordered.indexOf(record), b = houses[index], edit = edits.buildings?.[record.id] ?? {};
    const landmark = data.monuments.includes(record);
    const excluded = !!(edit.plain || record.recent || record.protected ||
      (!record.faces?.length && !ordinary(record,data.monuments) && !landmark &&
        !(edit.faces?.length && /^Only a portal/.test(record.plain??''))));
    const notes = edit.notes ?? [];
    const sheet = {id:record.id,version:record.version,name:record.name,height:record.height,materials:record.materials,
      roof:record.roof,source:record.source,notes,excluded,reason:excluded ? (edit.reason ?? record.plain) : undefined,faces:[]};
    sheets.push(sheet);
    for(const [key] of notes) assert(['estimated','mapped'].includes(key)||refs[key],record.id+' unknown evidence '+key);
    if(!b) {
      sheet.faces=record.faces ?? [];
      sheet.evidence=record.evidence;
      sheet.parts=record.parts;
      continue;
    }
    if (edit.roofline) {
      // Street-view estimates can correct a levels × constant estimate,
      // never a measured height, a monument or a protected building.
      const [eaves, height, ref] = edit.roofline;
      assert(!landmark && !excluded && !edit.grid && !edit.setback && record.source?.height === 'estimated');
      assert(refs[ref] && edit.faces?.some(f=>f.evidence?.includes(ref) && f.levels?.at(-1)===eaves));
      assert(eaves>3 && height>eaves && height<=b.height && height-eaves<5);
      sheet.height = b.height = height;
      sheet.roofline = {eaves,height,ref,source:'estimated'};
      b.rise = round(height - eaves);
      roofs[index] = [height, b.rise];
    }
    if(tinted) {
      const palette=finish(record,edit);
      sheet.finish={palette,source:'estimated',order:['wall','roof','joinery','canvas','shutters'].slice(0,palette.length)};
      colours.push(palette.map(v=>parseInt(v,16)));
      if (edit.grid) {
        const { height, levels, base, glass, edges, evidence } = edit.grid;
        assert(excluded && !edit.base && !record.recent && !record.protected && !edit.faces?.length);
        assert(Number.isInteger(levels) && levels > 1 && levels <= 12 && base > 2 && height > base+2*(levels-1) && height < 35);
        assert(evidence.length && evidence.every(k => refs[k]) && edges.length);
        assert(!record.levels || levels === record.levels);
        sheet.height = height;
        sheet.grid = edit.grid;
        grids[index] = [height, levels, base, Number(!!glass), ...edges.flat()];
      }
      if (excluded && edit.base) {
        const [h,tone]=edit.base;
        assert(h>0 && h<b.height && /^[a-f\d]{6}$/i.test(tone));
        sheet.finish.base=edit.base;
        bases[index]=[h,parseInt(tone,16)];
      }
    }
    const ring = b.rings[0], drawings = [];
    assert(distance(ring[0],record.footprint[0])<.35,record.id+' shuffled parcels');
    for(const [edge,a] of ring.entries()) {
      const q = ring[(edge+1)%ring.length];
      if(party.has(a+'/'+q)) continue;
      const span = distance(a,q), near = locateFace(q,a);
      const sourceEdges = original(record.footprint,a,q);
      const face = record.faces?.find(f=>sourceEdges.includes(f.edge));
      const additions = edit.faces?.find(f=>sourceEdges.includes(f.edge));
      const addresses = nodes.filter(node=>gap([node.x,node.z],a,q)<.6);
      const header = {edge,sourceEdges,left:q,right:a,span:round(span),...near,addresses};
      if(excluded || (!face && !additions && (span<2.05 || b.height<3.5 || landmark && near.metres>65))) {
        sheet.faces.push({...header,plain:true});
        continue;
      }
      let result;
      try {
        result = design(span,b,face,tinted ? rhythm(record.id,span,face,additions,near,b) : additions,near);
      } catch (cause) {
        throw new Error(`${id} ${record.id} wall ${edge} (survey edges ${sourceEdges})`,{cause});
      }
      if (edit.roofline) assert(result.values.levels.at(-1)<b.height,record.id+' floor above corrected roof');
      for(const key of result.evidence) assert(refs[key],record.id+' unknown reference '+key);
      const {bays,openings,levels,heads,balconies,shop,door,dormers,arches,shutters,chimneys}=result.values;
      // In the narrow streets around Vendôme the 55 m envelope included
      // both courtyard returns and the backs of the next block. Keep the
      // long sightlines across the squares and all documented returns.
      const reach = near.street==='Place Charles de Gaulle' ? 89 : near.street==='Place Vendôme' ? 80 :
        id==='opera' && near.street!=="Place de l'Opéra" && !face && !additions ? 22 : 55;
      // A quay can face the approaching bridge even when its nearest
      // projected road point lies beyond the corner, on the island.
      const approach = !!additions?.approach;
      if (approach) assert(additions.evidence?.length && near.metres < reach);
      const flags = (result.values.twinGates ? 1048576 : 0) + Number(!!arches) + 2*Number(!!shutters) + 4*Number(!!(face||additions)) + 8*Number(approach || near.facesRoad && near.metres<reach) +
        (approach || result.values.stoneRail && near.metres>53 ? 524288 : 0) +
        features.reduce((v,key,i)=>v+(result.values[key] ? 16 << i : 0),0);
      const screened = first && !face && !additions && !shop.length && near.metres>=12 &&
        (flags & 8) && !first.has(record.id+'/'+edge);
      sheet.faces.push({...header,...result,approach:approach || undefined,screened:screened || undefined});
      // Keep bit 8 for district ownership and sampling the street slope.
      const drawing=[edge,bays,openings,levels,heads.map(h=>h==='panel'?'a':h[0]).join(''),balconies,shop,door,dormers,
        screened ? flags | 2097152 : flags,chimneys];
      if (additions?.fronts) {
        assert.equal(additions.fronts.length,shop.length,record.id+' store divisions');
        const fronts=additions.fronts.map(([trim,cover])=>{
          assert(/^[a-f\d]{6}$/i.test(trim) && (!cover || /^[a-f\d]{6}$/i.test(cover)));
          return [parseInt(trim,16),cover?parseInt(cover,16):0];
        });
        result.values.fronts=additions.fronts;
        result.source.fronts='estimated';
        drawing.push(fronts);
      }
      drawings.push(drawing);
    }
    if (edit.setback) {
      // A low run of shops may share one footprint with a taller rear block.
      const [start,end,depth,height] = edit.setback;
      assert(!excluded && Number.isInteger(start) && Number.isInteger(end));
      assert(start>=0 && start<=end && end+1<ring.length && depth>0 && height>0 && height<b.height);
      assert(distance(ring[start],ring[end+1])>0);
      for(let i=start;i<=end;i++) assert(drawings.some(f=>f[0]===i && f[3].at(-1)===height));
      assert(!drawings.some(f=>(f[9]&4) && (f[0]<start || f[0]>end)));
      sheet.setback={start,end,depth,height,source:'estimated'};
      setbacks[index]=edit.setback;
      // The horizon survey uses the original map edges, rounded to
      // decimetres. Match positions, not simplified edge indices.
      const p=ring[start], q=ring[end+1], scale=depth/distance(p,q);
      rearWalls.set(record.id,{p,q,dx:(p[1]-q[1])*scale,dz:(q[0]-p[0])*scale});
    }
    for(const f of edit.faces??[]) assert(sheet.faces.some(s=>s.sourceEdges.includes(f.edge)),record.id+' missing edge '+f.edge);
    for(const [edge,n] of edit.grid?.edges??[]) {
      const pan=sheet.faces.find(f=>f.edge===edge);
      // The return onto the intersecting street may face away from
      // the nearest station, but is visible before turning the corner.
      assert(pan && Number.isInteger(n) && n>0 && pan.span/n>1.2,record.id+' invalid grid');
      pan.grid={levels:edit.grid.levels,bays:n,source:'estimated',evidence:edit.grid.evidence};
    }
    rows.push(excluded ? null : drawings);
  }
  for (const key of Object.keys(edits.buildings??{})) assert(sheets.some(s=>s.id===key),'unknown building '+key);
  const skyline = join(out,'horizon.json');
  const far = existsSync(skyline) ? read(skyline) : undefined;
  const horizon = far?.rows.map(({id:key,edge})=>{
    if (!(edge[6]&2)) return edge;
    // Keep the cached continuation behind the actual street elevation,
    // including when reading a survey from before a parcel was corrected.
    const cut = rearWalls.get(key), edit=edits.buildings?.[key];
    const wall = edge.slice();
    if (edit?.roofline) wall[5] = edit.roofline[1];
    if (edit?.plain && !edit.grid) wall[6]=3;
    else if (!(wall[6]&1) && wall[5]>13 && edit?.faces?.some(f=>f.shop?.length)) wall[6]|=4;
    if (cut) for (const i of [0,2]) {
      if (gap([wall[i],wall[i+1]],cut.p,cut.q)>.1) continue;
      wall[i]=Math.round((wall[i]+cut.dx)*10)/10;
      wall[i+1]=Math.round((wall[i+1]+cut.dz)*10)/10;
    }
    return wall;
  });
  if(horizon) for(const edge of horizon) assert(edge.length===8 && edge.every(Number.isFinite) && edge[5]>0 && edge[7]>0);
  const objects=fittings(data,edits,refs,out);
  // Directions are the first mapped links out of the course. The
  // register records the estimated visible width and length of each.
  const exits=edits.exits?.map(([way,width,length,index,adjacent])=>{
    // Some surveyed ways meet a route twice. Keep the original junction
    // index as well as its OSM reference to identify the correct end.
    const end=index===undefined ? data.route.closures.find(c=>c.id===way) : data.route.closures[index];
    assert(end && (end.id??end.osmWay??end.way??end.osm?.id)===way && width>0 && length>0,'Unknown junction '+way);
    const [x,z,,height]=data.route.points[end.at], [u,v]=end.heading??adjacent;
    assert(Math.hypot(x-u,z-v)>.01,'Invalid heading '+way);
    return [x,z,u,v,width,length,...(height?[height]:[])].map(round);
  });
  const coords=points=>points.map(point=>point.map(round));
  const islands=id==='opera'?data.route.kerbs.filter(k=>k.type==='refugeIsland').map(k=>coords(k.points)):
    edits.islands?.map(k=>{
      const footprint=coords(k.points);
      assert(refs[k.ref] && footprint.length>=4);
      assert.deepEqual(footprint[0],footprint.at(-1));
      for(const road of paved(data.route.points)) assert(!overlaps({footprint},{footprint:road}), 'Refuge in race lane');
      return footprint;
    });
  const stairs=id==='opera'?data.street.stairs.map(k=>[...k.points.flat().map(round),k.widthM,3]):edits.stairs?.map(k=>{
    assert(refs[k.ref] && k.steps.length===2 && k.width>0);
    return [...k.steps.flat().map(round),k.width,k.mechanical?2:1];
  });
  const rails=id==='opera'?[...data.street.fenceLines.filter(k=>k.type==='fence'),...edits.fences??[]]:edits.fences;
  const fences=rails?.map(k=>{
    if(k.ref)assert(refs[k.ref],'Unknown railing reference');
    assert(k.points.length>1 && k.points.flat().every(Number.isFinite));
    return coords(k.points);
  });
  const hedges=edits.hedges?.map(k=>{
    assert(refs[k.ref] && k.points.length>1 && k.points.flat().every(Number.isFinite));
    return coords(k.points);
  });
  const garden=edits.garden?.map(([node,version,x,z])=>{
    assert(node>0 && version>0 && Number.isFinite(x+z));
    return [x,z];
  });
  const payload = JSON.stringify({version:1,id,rows,horizon,objects,exits,islands,stairs,fences,garden,bases:Object.keys(bases).length?bases:undefined,
    hedges,grids:Object.keys(grids).length?grids:undefined,lap:far?.circuit,sectors:far?.sectors,colours:tinted?colours:undefined,
    roofs:Object.keys(roofs).length?roofs:undefined,
    setbacks:Object.keys(setbacks).length?setbacks:undefined})+'\n';
  const dest = root+'/detail/data';
  mkdirSync(out,{recursive:true});
  mkdirSync(dest,{recursive:true});
  const counts={buildings:sheets.length,excluded:sheets.filter(s=>s.excluded).length,
    drawn:rows.flat().filter(Boolean).length,surveyed:sheets.filter(s=>s.notes.some(([k])=>refs[k]) || s.faces.some(f=>f.evidence?.length)).length,
    raw:Buffer.byteLength(payload),gzip:gzipSync(payload).length};
  writeFileSync(join(out,'sheets.json'),JSON.stringify({id,credit:'© les contributeurs d’OpenStreetMap · ODbL 1.0',
    method:'Exterior edges only. Nearest street by projection. Unknown attributes and all dimensions without an explicit source are estimates. Hidden returns and short piers may be plain.',
    counts,refs,street,sheets},null,2)+'\n');
  if (['etoile','iles','montmartre','invalides'].includes(id)) {
    const directory = join(dest, id);
    mkdirSync(directory, {recursive:true});
    const { rows, horizon, ...map } = JSON.parse(payload);
    const write = (key, value) => writeFileSync(join(directory,key+'.json'),JSON.stringify(value)+'\n');
    write('map', map);
    for (const [key, entries] of Object.entries({ rows, horizon })) {
      const parts = key === 'horizon' && id !== 'etoile' ? 3 : 2;
      const step = Math.ceil(entries.length / parts);
      for (let k = 0; k < parts; k++) write(key+k, entries.slice(k*step,(k+1)*step));
    }
  } else writeFileSync(join(dest,id+'.json'),payload);
  console.log(id,counts);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) for (const dir of process.argv.slice(2)) compile(resolve(dir));
