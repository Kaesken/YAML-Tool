// Adds a "guilds" tag list to every row in lich-yaml-settings.html.
//   node gen/guild_tags.js ../lich-yaml-settings.html
// Run it after scan_settings.rb / patch_settings.py. Safe to run again: old tags are replaced.
//
// Tags are "Everyone", "Magic" (the nine spellcasting guilds) or guild names.
// A setting is only narrowed when the script checks the guild, base.yaml says so,
// or the ability belongs to that guild in game. Anything unclear stays "Everyone",
// so a guild search can show a setting too many but should not miss one.
const fs = require('fs');

const TAGS = {
  'Magic': `
    buff_spells prioritize_offensive_spells offensive_spells offensive_spell_cycle
    combat_trainer_magic_gain_check combat_spell_training combat_spell_training_max_threshold combat_spell_timer
    offensive_spell_mana_threshold training_spell_mana_threshold buff_spell_mana_threshold
    release_cyclic_on_low_mana release_cyclic_threshold waggle_spells_mana_threshold cast_only_to_train
    hunting_room_min_mana hunting_room_strict_mana magic_training_room magic_training magic_training_before_startup
    use_harness_when_arcana_locked combat_trainer_buffs_force_cambrinth crossing_training_force_cambrinth
    waggle_force_cambrinth cambrinth cambrinth_cap stored_cambrinth cambrinth_items cambrinth_num_charges
    cambrinth_invoke_exact_amount cambrinth_distribute_charges dedicated_camb_use
    prep_scaling_factor check_discern_timer_in_hours
    attunement_target_increment attunement_rooms sigil_walk_rooms
    crossing_training_sorcery crossing_training_sorcery_room training_spells training_spells_combat_sorcery
    cyclic_training_spells cyclic_cycle_skills train_with_spells use_research research_skills research
    symbiosis_learning_threshold symbiosis_setting outdoorsmanship_skip_magic
    crafting_training_spells crafting_training_spells_enable_sorcery crafting_training_spells_enable_sorcery_forging
    crafting_training_spells_enable_sorcery_squelch_warning
    spell_cycle cyclic_no_release cast_attunement_threshold cast_concentration_threshold cast_fatigue_threshold
    cast_threshold_delay custom_invoke_message custom_spell_prep ritual_focus wild_mana_amount`,
  'Barbarian': `
    roar_helm_noun war_stomp_on_cooldown stomp_to_engage balance_regen_threshold whirlwind_trainables
    meditation_pause_timer sit_to_meditate barb_buffs_inner_fire_threshold flame_expertise_training_threshold
    flame_inner_fire_threshold barb_famine_healing`,
  'Barbarian,Bard': `battle_cries battle_cry_cycle battle_cry_cooldown`,
  'Barbarian,Thief': `training_nonspells`,
  'Barbarian,Ranger,Thief': `dual_load`,
  'Bard': `segue_spell_on_stop segue_prep_on_stop`,
  'Cleric': `
    last_rites prayer_mat prayer_mat_container flint_lighter
    osrel_no_harness osrel_amount osrel_favor_god osrel_mana_threshold
    immortal_aspect theurgy_supply_container theurgy_supply_levels communes theurgy_whitelist theurgy_blacklist
    theurgy_exp_threshold theurgy_bead_carving_tool theurgy_use_prayer_mat theurgy_prayer_mat_room`,
  'Cleric,Paladin': `tithe tithe_almsbox`,
  'Empath': `
    has_hodierna noheal_empathylink touch_link_patterns touch_self_spells permashocked manipulate_threshold
    manipulate_only_to_train perceive_health_rooms empath_healing empath_vitality_threshold healme
    construct undead innocence import_undeads_list friends healer_waggle_set plantheal_settings
    shockquest_cooldown_seconds shockquest_max_retries shockquest_meditation_spots shockquest_retry_interval_seconds`,
  'Empath,Necromancer': `import_constructs_list`,
  'Moon Mage': `
    tk_ammo sliver_recast_delay have_telescope telescope_storage telescope_name divination_tool
    divination_bones_storage astral_plane_training astrology_use_full_pools
    astrology_pool_target astrology_training astrology_force_visions astrology_prediction_skills
    walkingastro walkingastro_no_use_scripts`,
  'Moon Mage,Warrior Mage': `summoned_weapons summoned_weapons_element`,
  'Warrior Mage': `
    summoned_weapons_ingot summoned_weapons_adjective summoning_target_increment
    elemental_charge_minimum_level elemental_charge_room`,
  'Necromancer': `
    thanatology dissect_and_butcher necro_redeemed necro_force_rituals necro_force_safe_room
    necro_siphon_vit_threshold necro_safe_room_use_devour necro_safe_room_use_material necro_corpse_priority
    necromancer_healing zombie bonebug`,
  'Paladin': `paladin_use_mana_glyph paladin_use_badge pray_to_chadatru holy_weapon`,
  'Ranger': `
    pounce_on_cooldown pounce_to_engage scouting_buffs trail_override
    companion_corn_storage companion_meat_storage companion_milk_storage`,
  'Thief': `
    backstab backstab_past_mindlock ambush_stun_weapons stun_weapon stun_weapon_skill stun_skill
    kneel_khri khri_adaptation sell_loot_traps stabbity shard_thief_password riverhaven_password`,
  'Trader': `
    cycle_armors_regalia aura_frequency avtalia_array avtalia_window work_order_disciplines
    trade_contract_container caravan_coins_on_hand caravan_interior trade_use_stable caravan_training_skills
    caravan_recipes trade_tasks lumber_quantity kiosk_settings
    tessera_noun tessera_retry_interval tessera_mindstates tessera_startup_delay tessera_no_use_scripts
    tessera_no_use_rooms use_tessera_during_crossing_training`,
};

const byKey = {};
for (const [tags, keys] of Object.entries(TAGS)) {
  for (const k of keys.trim().split(/\s+/)) {
    if (byKey[k]) throw new Error(`${k} is tagged twice`);
    byKey[k] = tags.split(',');
  }
}

const file = process.argv[2];
let html = fs.readFileSync(file, 'utf8');
const re = /(<script id="data" type="application\/json">)([\s\S]*?)(<\/script>)/;
const json = html.match(re)[2].replace(/"guilds": \[[^\]]*\], /g, '');
const { rows } = JSON.parse(json);
const unknown = Object.keys(byKey).filter(k => !rows.some(r => r.key === k));
if (unknown.length) throw new Error('No such setting: ' + unknown.join(', '));

let i = 0;
const tagged = json.replace(/"scripts": \[/g, m => {
  const tags = byKey[rows[i++].key] || ['Everyone'];
  return `"guilds": [${tags.map(t => JSON.stringify(t)).join(', ')}], ${m}`;
});
if (i !== rows.length) throw new Error(`Tagged ${i} of ${rows.length} rows`);
const after = JSON.parse(tagged).rows;
after.forEach((r, n) => { const { guilds, ...rest } = r; if (JSON.stringify(rest) !== JSON.stringify(rows[n])) throw new Error('Row changed: ' + r.key); });

fs.writeFileSync(file, html.replace(re, (_, a, b, c) => a + tagged + c));
const n = {};
after.forEach(r => { const t = r.guilds.join(' + '); n[t] = (n[t] || 0) + 1; });
console.log(n);
