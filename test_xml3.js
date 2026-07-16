const fs = require('fs');
const xml = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item_back.xml', 'utf8');

const sectionMap = {};
let currentSection = -1;

const sectionMatches = xml.matchAll(/<Section Index="(\d+)">/g);
const sections = [];
for (const m of sectionMatches) sections.push(parseInt(m[1]));

const itemMatches = xml.matchAll(/<Item Index="(\d+)"[^>]*Name="([^"]*)"[^>]*(?:Model="([^"]*)")?[^>]*\/?>/g);
for (const m of itemMatches) {
  const idx = parseInt(m[1]);
  const name = m[2];
  const model = m[3] || '';
  if (!sectionMap[currentSection]) sectionMap[currentSection] = {};
  sectionMap[currentSection][idx] = { name, model };
}

const sectionRe = /<Section Index="(\d+)">[\s\S]*?(?=<Section|<\/ItemList)/g;
let sm;
while ((sm = sectionRe.exec(xml)) !== null) {
  const sec = parseInt(sm[1]);
  const block = sm[0];
  const items = block.matchAll(/<Item Index="(\d+)"[^>]*Name="([^"]*)"[^>]*Model="([^"]*)"[^>]*\/?>/g);
  sectionMap[sec] = {};
  for (const item of items) {
    sectionMap[sec][parseInt(item[1])] = { name: item[2], model: item[3] };
  }
}

console.log('Sections encontradas:', Object.keys(sectionMap).join(', '));
const sec0 = sectionMap[0];
if (sec0) {
  Object.entries(sec0).slice(0, 10).forEach(([k,v]) => console.log('Section=0 Item=' + k + ' Name=' + v.name + ' Model=' + v.model));
}
