// Aturan rasa dan karier dipisahkan dari rendering agar mudah diuji.
export const LEVELS = [
  { name: 'Penjara', strictness: .5, comeback: 10 },
  { name: 'Warung', strictness: .75, reputation: 65, streak: 4, servings: 6 },
  { name: 'Kafe', strictness: .9, reputation: 70, streak: 5, servings: 8 },
  { name: 'Bistro', strictness: 1, reputation: 75, streak: 6, servings: 10 },
  { name: 'Fine Dining', strictness: 1.2, reputation: 85, streak: 8, servings: 14 },
  { name: 'Bintang 5', strictness: 1.5 }
];
export const INGREDIENTS = {
  chicken: { name:'Ayam', grams:100, umami:.3, spicy:0, salty:0, sweet:0, toxic:0, cookable:true, rawRisk:true, seconds:28, color:0xe8b77a, expired:false },
  chili: { name:'Cabai', grams:5, umami:0, spicy:15, salty:0, sweet:0, toxic:0, cookable:false, rawRisk:false, seconds:0, color:0xe34b35 },
  salt: { name:'Garam', grams:2, umami:0, spicy:0, salty:12, sweet:0, toxic:0, cookable:false, rawRisk:false, seconds:0, color:0xf2eee0 },
  sugar: { name:'Gula', grams:3, umami:0, spicy:0, salty:0, sweet:8, toxic:0, cookable:false, rawRisk:false, seconds:0, color:0xffffff },
  usedOil: { name:'Minyak jelantah', grams:5, umami:0, spicy:0, salty:0, sweet:0, toxic:2, cookable:false, rawRisk:false, seconds:0, color:0x6d4c20 },
  expiredChicken: { name:'Ayam kedaluwarsa', grams:100, umami:.3, spicy:0, salty:0, sweet:0, toxic:0, cookable:true, rawRisk:true, seconds:28, color:0x77804b, expired:true }
};
export function flavorProfile(items) {
  const out={umami:0,spicy:0,salty:0,sweet:0,doneness:0,toxicity:0,totalGrams:0};
  let cookGrams=0,doneSum=0,rawRisk=0,burnt=0;
  for(const item of items){const d=INGREDIENTS[item.type]; if(!d)continue; const g=item.grams; out.totalGrams+=g;
    for(const k of ['umami','spicy','salty','sweet'])out[k]+=d[k]*g;
    out.toxicity+=d.toxic*g+(d.expired?.8*g:0);
    if(d.cookable){cookGrams+=g;doneSum+=item.doneness*g;if(d.rawRisk&&item.doneness<30)rawRisk+=g;if(item.doneness>85)burnt+=g;}
  }
  const dilution=250/Math.max(out.totalGrams,50); for(const k of ['umami','spicy','salty','sweet'])out[k]=clamp(out[k]*dilution);
  out.doneness=cookGrams?doneSum/cookGrams:0;out.toxicity=clamp(out.toxicity*dilution+80*rawRisk/Math.max(out.totalGrams,1)+25*burnt/Math.max(out.totalGrams,1));return out;
}
export function evaluateDish(items, target={umami:30,spicy:20,salty:25,sweet:10,doneness:55,tolerance:18,price:12000},strictness=1){
 const f=flavorProfile(items); if(f.toxicity>=40)return {reaction:'POISONED',score:0,payment:0,fatal:true,flavor:f};
 if(f.spicy>=Math.max(85,target.spicy+45))return {reaction:'TOO SPICY',score:5,payment:0,fatal:true,flavor:f};
 if(!f.totalGrams||(f.salty<target.salty*.3&&f.umami<target.umami*.5))return {reaction:'BLAND',score:10,payment:0,fatal:true,flavor:f};
 const err=(Math.abs(f.umami-target.umami)+Math.abs(f.spicy-target.spicy)+Math.abs(f.salty-target.salty)+Math.abs(f.sweet-target.sweet)+Math.abs(f.doneness-target.doneness)*2)/6;
 const score=Math.round(clamp(100-Math.max(0,err-target.tolerance/Math.max(.1,strictness))*3*strictness,0,100));
 const reaction=score>=85?'PERFECT':score>=60?'GOOD':'POOR';return {reaction,score,payment:reaction==='PERFECT'?Math.floor(target.price*1.5):reaction==='GOOD'?target.price:Math.floor(target.price/4),fatal:false,flavor:f};
}
export function initialCareer(){return {level:1,strikes:0,reputation:40,goodStreak:0,servedAtLevel:0,totalServed:0,money:0,contractPending:false,highestLevel:1};}
export function applyCareerDish(s,dish){s.totalServed++;s.servedAtLevel++;s.money+=Math.max(0,dish.payment);if(s.level===0){if(s.servedAtLevel>=10)s.contractPending=true;return 'PENJARA';}
 if(dish.fatal){s.strikes++;s.goodStreak=0;s.contractPending=false;s.reputation=Math.max(0,s.reputation-15);if(s.strikes>=3){s.level=Math.max(0,s.level-1);resetLevel(s);return 'DEMOSI';}return 'TEGURAN';}
 if(dish.reaction==='PERFECT'){s.reputation=Math.min(100,s.reputation+6);s.goodStreak++;}else if(dish.reaction==='GOOD'){s.reputation=Math.min(100,s.reputation+3);s.goodStreak++;}else{s.reputation=Math.max(0,s.reputation-5);s.goodStreak=0;}
 const n=LEVELS[s.level];if(n&&s.level<5&&!s.contractPending&&s.reputation>=n.reputation&&s.goodStreak>=n.streak&&s.servedAtLevel>=n.servings){s.contractPending=true;return 'KONTRAK BARU';}return dish.reaction;
}
function resetLevel(s){s.strikes=0;s.reputation=40;s.goodStreak=0;s.servedAtLevel=0;s.contractPending=false;}
function clamp(v,min=0,max=100){return Math.max(min,Math.min(max,v));}
