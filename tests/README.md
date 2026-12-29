# Tests and generators

Run from this folder after `npm install` (needs Node 18+ and Ruby for the Psych checks):

- `node checks.js ../YAMLTool.html` — the audit checks, plus checks for later changes
- `node scenarios.js ../YAMLTool.html` — drives the form for every guild
- `node migrate.js` — deprecated settings removed on import and from every output: each rule, plus all sample profiles (needs dr-scripts next to YAML-Tool)
- `node roundtrip.js` — imports every dr-scripts sample profile and compares with its deprecated settings converted (needs a dr-scripts clone next to the YAML-Tool folder; checks.js uses it for the live-data checks too)

`gen/` holds the scripts that produced the bundled data and the settings index:
`gen_data.rb` (base.yaml defaults, towns, lockpicks, immortals), `bundle.js` (offline snapshots via the live transforms),
`scan_settings.rb` + `patch_settings.py` (lich-yaml-settings.html), `scan_known_keys.rb` (KNOWN_SCRIPT_KEYS for the unknown-setting check: `ruby scan_known_keys.rb ../../dr-scripts ../../lich-5`), `guild_tags.js` (guild tags on the settings index; run it last), `changelog.py`.
