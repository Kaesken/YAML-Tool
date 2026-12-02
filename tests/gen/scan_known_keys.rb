# Lists the top-level settings scripts read that base.yaml doesn't declare,
# the same way dr-scripts' validate.lic builds its known-key list
# (base.yaml + base-empty.yaml + every settings reference in the code).
# Usage: ruby scan_known_keys.rb <dr-scripts> <lich-5>   -> JSON array on stdout
require 'yaml'; require 'json'
drs, lich = ARGV
ref = /settings(?:\([^()]*\))?(?:\.dig\(\s*['":]|\[\s*['":]|\.)([A-Za-z_]\w*)/
methods = %w[respond_to to_h to_hash each keys values dig fetch merge send freeze dup each_pair has_key method_missing
             select map to_a class instance_variable_get public_send key include nil empty any is_a respond_to_missing]
base = YAML.unsafe_load_file(File.join(drs, 'profiles/base.yaml')).keys
empty = (YAML.unsafe_load_file(File.join(drs, 'profiles/base-empty.yaml')) || {}).keys
files = Dir[File.join(drs, '*.lic')] + Dir[File.join(lich, 'lib/**/*.rb')]
seen = files.flat_map { |f| File.read(f, encoding: 'UTF-8').scrub.scan(ref).flatten }
puts JSON.generate(((empty + seen).uniq - base - methods).sort)
