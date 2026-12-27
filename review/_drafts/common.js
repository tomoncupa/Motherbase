/* Draft data for the LORE view: gym lore against the research.
   v: myth (research says no), half (half right), ahead (lore ahead of the
   research), agreed (lore and research agree). c: GRADE-style certainty.  */
window.LORE = [
 {t:'Anabolic window', bro:'Get protein in within 30 minutes of training or the session is wasted.', sci:'Daily protein matters far more; a few hours either side makes little difference.', v:'myth', c:'M', key:'Schoenfeld 2013', share:12, area:'Nutrition'},
 {t:'30 g protein cap', bro:'The body can only use about 30 g of protein a meal; the rest is wasted.', sci:'100 g gave a bigger and longer anabolic response than 25 g, over about 12 hours.', v:'myth', c:'L', key:'Trommelen 2023', share:18, area:'Nutrition'},
 {t:'The hypertrophy zone', bro:'8 to 12 reps builds size; heavy is for strength, light is for tone.', sci:'Anything from about 30% to 85% of 1RM grows the same when sets end close to failure.', v:'myth', c:'M', key:'Lopez 2020', share:15, area:'Training'},
 {t:'Train to failure', bro:'No pain, no gain: every set to failure.', sci:'Within 1 to 3 reps of failure grows the same; the last reps mostly add fatigue.', v:'half', c:'M', key:'Refalo 2024', share:50, area:'Training'},
 {t:'Muscle confusion', bro:'Change the workout constantly so the muscle never adapts.', sci:'Not needed; some exercise variation helps growth in different regions of a muscle.', v:'myth', c:'L', key:'Costa 2021', share:20, area:'Training'},
 {t:'Eat every 2 to 3 hours', bro:'Small frequent meals stoke the metabolism.', sci:'Meal frequency does not change energy expenditure.', v:'myth', c:'M', key:'Bellisle 1997', share:10, area:'Nutrition'},
 {t:'Cardio kills gains', bro:'Running eats your muscle.', sci:'Little or no cost to size or maximal strength; a real cost to explosive power.', v:'half', c:'M', key:'Schumann 2022', share:35, area:'Training'},
 {t:'Train the stretch', bro:'Feel the stretch at the bottom; that is where it grows.', sci:'Overhead triceps work grew about 40% more; lengthened partials matched or beat full range.', v:'ahead', c:'L', key:'Maeo 2023', share:70, area:'Training'},
 {t:'20+ sets a muscle', bro:'Volume, volume, volume: 20 sets a body part.', sci:'Growth keeps rising past 10 sets a week, with diminishing returns.', v:'ahead', c:'L', key:'Pelland 2024', share:65, area:'Training'},
 {t:'Mind-muscle connection', bro:'Squeeze and feel the muscle working.', sci:'Biceps grew 12.4% against 6.9% with an internal focus; no difference for the quads.', v:'ahead', c:'L', key:'Schoenfeld 2018', share:55, area:'Training'},
 {t:'1 g per pound', bro:'Eat a gram of protein per pound of bodyweight.', sci:'Benefit levels off around 1.6 g/kg, interval to 2.2; more is defensible in a diet.', v:'half', c:'M', key:'Morton 2018', share:60, area:'Nutrition'},
 {t:'Muscle memory', bro:'Lost muscle comes back faster.', sci:'Fast regain is well observed; the mechanism is clear in mice, mixed in humans.', v:'ahead', c:'L', key:'Seaborne 2018', share:70, area:'Training'},
 {t:'Progressive overload', bro:'Add weight or reps over time.', sci:'The basis of every program that works; agreed.', v:'agreed', c:'H', key:'ACSM 2026', share:92, area:'Training'},
 {t:'Creatine works', bro:'Creatine is the one supplement that works.', sci:'Effective and safe in healthy people.', v:'agreed', c:'M', key:'Kreider 2025', share:83, area:'Supplements'},
 {t:'Growth happens in sleep', bro:'You grow when you sleep, not in the gym.', sci:'One night without sleep cut muscle protein synthesis by 18%.', v:'ahead', c:'L', key:'Lamon 2021', share:60, area:'Recovery'}
];
window.VERD = {myth:{w:'Myth',say:'The research says no',col:'var(--danger)'}, half:{w:'Half right',say:'Right about part of it',col:'var(--warn)'}, ahead:{w:'Lore ahead',say:'Gyms knew first; research is catching up',col:'var(--info)'}, agreed:{w:'Agreed',say:'Lore and research agree',col:'var(--success)'}};
window.CERTW = {H:'High',M:'Moderate',L:'Low',VL:'Very low'};
window.esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
window.boot = fn => Skins.load('../../shared/skins.json').then(() => { Skins.restore('review'); fn(); });
