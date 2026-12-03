// list.tsv for the fifth wave of lives (women, Dec 2026): slug (toSlug of the name) TAB Wikipedia title TAB name TAB region
const fs=require('fs'),path=require('path'),R=process.cwd();
const SD=new Function(fs.readFileSync(path.join(R,'shared-data.js'),'utf8').replace(/^\s*const /gm,'var ').replace(/\nif \(typeof module[\s\S]*$/,'')+'\n;return {toSlug,EMPIRES}')();
const PICK=[
['Taytu Betul','Taytu Betul','Sub-Saharan Africa'],['Wangari Maathai','Wangari Maathai','Sub-Saharan Africa'],['Funmilayo Ransome-Kuti','Funmilayo Ransome-Kuti','Sub-Saharan Africa'],
['Nefertiti','Nefertiti','Egypt & North Africa'],['Shajar al-Durr','Shajar al-Durr','Egypt & North Africa'],
['Enheduanna','Enheduanna','Ancient Near East'],['Zenobia','Zenobia','Ancient Near East'],
['Hürrem Sultan','Hurrem Sultan','Islamic Caliphates & Middle East'],
['Sorghaghtani Beki','Sorghaghtani Beki','Central & East Asia'],['Seondeok of Silla','Queen Seondeok of Silla','Central & East Asia'],['Li Qingzhao','Li Qingzhao','Central & East Asia'],['Ban Zhao','Ban Zhao','Central & East Asia'],
['Razia Sultan','Razia Sultana','South & Southeast Asia'],['Ahilyabai Holkar','Ahilyabai Holkar','South & Southeast Asia'],['Nur Jahan','Nur Jahan','South & Southeast Asia'],['Indira Gandhi','Indira Gandhi','South & Southeast Asia'],['Kartini','Kartini','South & Southeast Asia'],
['Sacagawea','Sacagawea','Americas'],['Sojourner Truth','Sojourner Truth','Americas'],['Eva Perón','Eva Perón','Americas'],
['Hildegard of Bingen','Hildegard of Bingen','Europe'],['Eleanor of Aquitaine','Eleanor of Aquitaine','Europe'],['Mary Wollstonecraft','Mary Wollstonecraft','Europe'],['Florence Nightingale','Florence Nightingale','Europe'],
['Kaʻahumanu','Kaahumanu','Oceania'],['Kate Sheppard','Kate Sheppard','Oceania'],['Sālote Tupou III','Sālote Tupou III','Oceania']];
const out=['# Great lives, fifth wave: women (2 Dec 2026). slug TAB Wikipedia title TAB the profile\'s name TAB region'];
for(const [n,t,r] of PICK){if(SD.EMPIRES.some(e=>e.name===n))throw new Error('profile exists: '+n);out.push([SD.toSlug(n),t,n,r].join('\t'));}
fs.writeFileSync(path.join(process.argv[2],'list.tsv'),out.join('\n')+'\n');console.log(out.slice(1).map(l=>l.split('\t')[0]).join(' '));
