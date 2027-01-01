// Все ответы во всех упражнениях учебников на каждом открытом родном языке, см. lessons.js
const js=require('fs').readFileSync('js/grammar.js','utf8');
process.argv[3]=[...js.matchAll(/^  (\w+):\{id:'[\w-]+',langs:'([\w ]+)'/gm)].flatMap(m=>m[2].split(' ').map(n=>m[1]+' '+n)).join();
require('./lessons.js');
