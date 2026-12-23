// Checks that deprecated settings are removed completely: converted on
// import the way dr-scripts reads them, never written from any other source
// (Extra YAML), the output loads in Ruby Psych, and nothing else changes.
const {load,tick,psych}=require('./load');const fs=require('fs'),path=require('path');
const base=psych(fs.readFileSync(path.join(__dirname,'../../dr-scripts/profiles/base.yaml'),'utf8')).data;
let fails=0; const ok=(c,m)=>{ if(!c){ fails++; console.log('FAIL',m); } else console.log('ok  ',m); };
async function run(text,{extra}={}){
  const dom=load(); await tick(300); const w=dom.window;
  const r=w.importProfile(text); await tick(150);
  if(extra!=null){ w.document.getElementById('extraYaml').value=extra; w.invalidateDoc(); }
  const y=r?w.buildYAML():''; const p=r?psych(y):{ok:false};
  return {w,dom,r,y,p,res:w.validateProfile(),L:Object.assign({},base,p.data||{}),report:w.document.getElementById('migrate-report').textContent};
}
(async()=>{
  const old=`guild: Ranger
hometown: Crossing
use_barb_combos: true
knitting_tools:
  - knitting needles
tailoring_belt: tool belt
prehunt_buffs: 1234
safety_exit_on_bleeding: true
theurgy_prayer_mat_room:
  id: 1900
pick:
  harvest_traps: true
always_pick_blind: true
never_pick_blind: false
pick_blind: true
picking_box_storage: backpack
component_container: thigh bag
picking_lockbox: cabinet
plant_total_touch_count: 5
plant_healing_room: 851
is_empath: false
train_appraisal_with_gear: true
check_discern_timer: 3600
safety_untendable_threshold: 3
crossing_training:
  - Mechanical Lore
  - Athletics
gear:
- :adjective: chain
  :name: shirt
  :is_leather: false
  :worn: true
thanatology:
  ritual_type: harvest
  train_first_aid: true
lockpick_buffs:
  spells:
  - abbrev: HOL
use_barrage_attacks: true
astrology_buffs:
keep_scrolls:
  - Shadows
astral_plane_training:
  train_in_ap: false
  train_destination: Shard
stop_hunting_if_bleding: false
my_own_script_setting: 5
`;
  const a=await run(old);
  ok(a.r&&a.p.ok,'old profile imports and the output loads in Psych');
  const L=a.L, D=a.p.data;
  ok(L.use_analyze_combos===true&&!('use_barb_combos' in D),'use_barb_combos → use_analyze_combos');
  ok(JSON.stringify(L.outfitting_tools)==='["knitting needles"]'&&!('knitting_tools' in D),'knitting_tools → outfitting_tools');
  ok(L.outfitting_belt==='tool belt'&&!('tailoring_belt' in D),'tailoring_belt → outfitting_belt');
  ok(L.prehunt_buffing_room===1234&&!('prehunt_buffs' in D),'prehunt_buffs → prehunt_buffing_room');
  ok(L.stop_hunting_if_bleeding===true&&L.safety_exit_when_stunned===true&&!('safety_exit_on_bleeding' in D),'safety_exit_on_bleeding: true → both new settings');
  ok(L.theurgy_prayer_mat_room===1900,'theurgy_prayer_mat_room {id} → room number');
  ok(L.pick.pick_quick_threshold===16&&!('always_pick_blind' in D)&&!('never_pick_blind' in D)&&!('pick_blind' in D),'always/never_pick_blind and pick_blind removed → pick: pick_quick_threshold: 16');
  ok(L.pick.component_container==='thigh bag'&&!('component_container' in D),'component_container → pick: component_container');
  ok(L.pick.harvest_traps===true,'pick keeps the profile\'s own pick settings');
  // a profile that doesn't pick boxes gets no pick: hash from deprecated picking settings
  { const n=await run('hometown: Crossing\nalways_pick_blind: true\npick_blind: true\ncomponent_container: thigh bag\n');
    ok(n.p.ok&&!('pick' in n.p.data)&&!('always_pick_blind' in n.p.data)&&!('pick_blind' in n.p.data)&&!('component_container' in n.p.data)&&/doesn.t pick boxes/.test(n.report),'not picking boxes: deprecated picking settings removed, no pick: block written');
    const t=await run('hometown: Crossing\nsell_loot_traps: true\ncomponent_container: thigh bag\n');
    ok(t.p.ok&&t.p.data.pick&&t.p.data.pick.component_container==='thigh bag'&&Object.keys(base.pick).every(k=>base.pick[k]===null||base.pick[k]===false||k in t.p.data.pick),'sell_loot_traps still gets component_container under a full pick: (Lich replaces whole hashes)'); }
  ok(!('picking_box_storage' in D)&&/picking_box_storage.*too_hard_container/.test(a.report),'picking_box_storage removed and flagged with its replacement');
  ok(JSON.stringify(L.training_box_list)==='["cabinet"]'&&D.picking_lockbox==='cabinet','picking_lockbox added to training_box_list and kept (lockbox/trade read it)');
  ok(L.plantheal_settings&&L.plantheal_settings.hug_count===5&&L.plantheal_settings.healing_room===851,'plantheal flat settings → plantheal_settings');
  ok(['is_empath','train_appraisal_with_gear','check_discern_timer','safety_untendable_threshold'].every(k=>!(k in D)),'unread settings removed');
  ok(/check_discern_timer.*check_discern_timer_in_hours/.test(a.report),'check_discern_timer flagged (units differ, not converted)');
  ok(JSON.stringify(L.crossing_training)==='["Athletics"]','Mechanical Lore removed from crossing_training');
  ok(L.gear[0].is_worn===true&&!('worn' in L.gear[0])&&!('is_leather' in L.gear[0]),'gear worn → is_worn; deprecated is_leather removed');
  ok(L.thanatology.ritual_type==='harvest'&&!('train_first_aid' in L.thanatology),'thanatology train_first_aid removed, rest kept');
  ok(!('lockpick_buffs' in D)&&/lockpick_buffs.*HOL.*waggle/.test(a.report),'lockpick_buffs removed, old value shown with what replaces it');
  ok(!('use_barrage_attacks' in D)&&/use_barrage_attacks.*barrage: true/.test(a.report),'use_barrage_attacks removed and explained');
  ok(!('astrology_buffs' in D)&&!('keep_scrolls' in D)&&JSON.stringify(D.stack_scrolls.keep_scrolls)==='["Shadows"]'&&JSON.stringify(D.stack_scrolls.discard_scrolls)===JSON.stringify(base.discard_scrolls),'astrology_buffs removed; old stack-scrolls keys moved into stack_scrolls (base discard list carried over)');
  ok(!('train_in_ap' in L.astral_plane_training)&&L.astral_plane_training.train_destination==='Shard','train_in_ap removed even when false');
  { const deps=['use_barb_combos','knitting_tools','tailoring_belt','prehunt_buffs','safety_exit_on_bleeding','always_pick_blind','never_pick_blind','pick_blind','picking_box_storage','component_container','plant_total_touch_count','plant_healing_room','is_empath','train_appraisal_with_gear','check_discern_timer','safety_untendable_threshold','lockpick_buffs','use_barrage_attacks','astrology_buffs','keep_scrolls'];
    ok(deps.every(k=>!(k in D))&&!/is_leather|train_in_ap|train_first_aid/.test(a.y),'no deprecated setting anywhere in the output'); }
  ok(D.stop_hunting_if_bleding===false&&/stop_hunting_if_bleding.*did you mean.*stop_hunting_if_bleeding\?/i.test(a.report),'typo kept and a fix suggested');
  ok(D.my_own_script_setting===5&&/my_own_script_setting/.test(a.report),'unknown setting kept and listed');
  { const u=[...a.w.document.querySelectorAll('#migrate-report .mr-sec.warn:last-child code')].map(x=>x.textContent);
    ok(JSON.stringify(u.sort())===JSON.stringify(['guild','my_own_script_setting','stop_hunting_if_bleding','stop_hunting_if_bleeding'].sort()),'only unread settings are listed as unknown (guild is read from the game, not the file): '+u); }
  ok(!a.dom.errors.length,'no page errors '+a.dom.errors.slice(0,2));

  // deprecated settings typed into Extra YAML are converted too, with a warning
  const b=await run('hometown: Crossing\n',{extra:'use_barb_combos: true\nis_empath: true\nlockpick_buffs:\n  spells: [x]\n'});
  ok(b.p.ok&&b.p.data.use_analyze_combos===true&&!('use_barb_combos' in b.p.data)&&!('is_empath' in b.p.data)&&!('lockpick_buffs' in b.p.data),'Extra YAML: deprecated settings converted/removed in the output');
  ok(['use_barb_combos','is_empath','lockpick_buffs'].every(k=>b.res.warnings.some(x=>x.t==='Deprecated setting: '+k)),'Extra YAML: each one is listed on the Generate step');

  // already-current settings win over old ones
  const c=await run(`use_barb_combos: true\nuse_analyze_combos: false\nalways_pick_blind: true\npick:\n  pick_quick_threshold: 5\nsafety_exit_on_bleeding: true\nstop_hunting_if_bleeding: false\n`);
  ok(c.L.use_analyze_combos===false&&c.L.pick.pick_quick_threshold===5&&c.L.stop_hunting_if_bleeding===false&&c.L.safety_exit_when_stunned===true,'new settings already in the file are not overwritten');

  // repair: tabs and curly quotes
  const d=await run("hometown: “Crossing”\nweapon_training:\n\tSmall Edged: dagger\n");
  ok(d.r&&d.L.hometown==='Crossing'&&d.L.weapon_training['Small Edged']==='dagger'&&/Tabs/.test(d.report)&&/Curly quotes/.test(d.report),'tabs and curly quotes repaired and reported');
  const e=await run("hometown: [Crossing\n");
  ok(!e.r,'a file that still cannot be read is refused');

  // a current profile reports nothing to update
  const f=await run(`hometown: Crossing\nuse_analyze_combos: true\n`);
  ok(/No outdated settings/.test(f.report),'a current profile reports nothing to update');

  // every sample profile: migrated output loads and only migrated keys change
  const dir=path.join(__dirname,'../../dr-scripts/profiles/Samples');
  const files=fs.readdirSync(dir,{recursive:true}).filter(x=>/\.yaml$/.test(x)).map(x=>path.join(dir,x));
  const touched=new Set(['pick_blind','astrology_buffs','lockpick_buffs','use_barrage_attacks','crossing_training_sorcery','keep_scrolls','discard_scrolls','trash_excess_scrolls','stack_scrolls','use_barb_combos','use_analyze_combos','knitting_tools','outfitting_tools','tailoring_belt','outfitting_belt','prehunt_buffs','prehunt_buffing_room','safety_exit_on_bleeding','stop_hunting_if_bleeding','safety_exit_when_stunned','theurgy_prayer_mat_room','always_pick_blind','never_pick_blind','pick','picking_box_storage','component_container','picking_lockbox','training_box_list','plantheal_settings','gear','crossing_training','astral_plane_training','thanatology','is_empath','train_appraisal_with_pouches','train_appraisal_with_gear','predict_event','have_divination_bones','have_training_box','safety_untendable_threshold','check_discern_timer','plant_total_touch_count','plant_custom_room','plant_drop_room','plant_healing_room','plant_prep_room','plant_heal_past_ML','plant_empathy_threshold','ritual_ev_mana','ritual_ev_extra_wait','ritual_focus_container']);
  // empty values, and pick settings that are off, are left out of the file
const canon=(x,p)=>Array.isArray(x)?x.map(y=>canon(y)):(x&&typeof x==='object')?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==null&&!(p==='pick'&&x[k]===false&&k!=='use_glance')).map(k=>[k,canon(x[k],k)])):x;
  let bad=0,changed=0,n=0;
  for(const file of files){
    const text=fs.readFileSync(file,'utf8'); const o=psych(text); if(!o.ok||!o.data) continue; n++;
    const g=await run(text); if(!g.p.ok||g.dom.errors.length){ bad++; console.log('  FAIL',path.basename(file),g.p.error||g.dom.errors[0]); continue; }
    const A=Object.assign({},base,o.data);
    const diffs=[...new Set([...Object.keys(A),...Object.keys(g.L)])].filter(k=>JSON.stringify(canon(A[k]??null,k))!==JSON.stringify(canon(g.L[k]??null,k)));
    // Quillith merges an empty anchor (<< : &name), read as an empty map; roundtrip.js skips it too
    const stray=path.basename(file)==='Quillith-setup.yaml'?[]:diffs.filter(k=>!touched.has(k)); if(stray.length){ bad++; console.log('  UNEXPECTED',path.basename(file),stray.join(', ')); }
    if(diffs.length) changed++;
  }
  ok(!bad,`${n} sample profiles: all load after updating, ${changed} had outdated settings, none changed anything else`);
  console.log(fails?`${fails} FAILED`:'all passed'); process.exit(fails?1:0);
})();
