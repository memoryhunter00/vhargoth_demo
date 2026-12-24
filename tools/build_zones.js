const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), dir = path.join(root, 'data/zones');
const all = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
fs.writeFileSync(path.join(root, 'js/data/zones.js'), '// GENERATO da tools/build_zones.js: non modificare\n' + all.map(z => `Zones.add(${JSON.stringify(z)});`).join('\n') + '\n');
console.log(all.length + ' zone compilate');
