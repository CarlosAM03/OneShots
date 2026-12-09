const fs=require('node:fs'),path=require('node:path');
const prev=fs.readFileSync(path.resolve(__dirname,'../qa-onesimo/browser-test.cjs'),'utf8');
let prefix=prev.slice(0,prev.indexOf("await check('Inicialización"));
prefix=prefix.replace("../HojaDeJuego_Onesimo","../../PersonajesNvl5v1/HojaDeJuego_PogVladimira").replace('hoja-dnd:onesimo-ranger5-deathsleep-2014:v1','hoja-dnd:pog-vladimira-bard3-rogue2-2024:v1');
const suffix=prev.slice(prev.indexOf('}catch(e){if(socket?.readyState'));
fs.writeFileSync(path.join(__dirname,'browser-test.cjs'),prefix+fs.readFileSync(path.join(__dirname,'browser-body.txt'),'utf8')+suffix);
