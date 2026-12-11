/* REVIEW's starting bank: Claude's first pass, 2026-12-11.

   Read only. The app shows these as a base layer and any row in the store
   with the same key wins over them, so an edit Tom makes is a row and this
   file is never written back to (the way CHECK IN's default fields work).
   Deleting one of these writes the row and then its tombstone, so the
   deletion travels like any other.

   Found through Consensus (its search over Semantic Scholar, OpenAlex and
   PubMed), read from each paper's abstract. `find` is what the abstract
   reports, `limits` are the shortcomings worth saying out loud, and an evid
   row's `why` is Claude's reason for the direction. Nothing here was read
   from a full text: check a figure against the paper before putting it on a
   slide. `ind: 1` marks a study that bears on the claim only indirectly;
   it counts half.

   Weight of a study (review/index.html, WEIGHT): meta-analysis 4, RCT 3,
   other trial 2, cohort 2, review 1. Halved when indirect.               */
window.MB_REVIEW = {
made: '2026-12-11',
beliefs: {
  'failure-proximity': {
    claim: 'Proximity to failure is the key driver of hypertrophy: sets have to end close to failure, about 0 to 3 reps in reserve, to grow muscle.',
    area: 'training', q: 'proximity to failure repetitions in reserve hypertrophy', ord: 1, made: '2026-12-11',
    sum: 'Supported in its useful form. Ending sets close to failure (about 0 to 3 RIR) grows as much muscle as going all the way, and the one dose-response analysis says growth rises as RIR falls. What the evidence does not support is "key": when training to failure is compared with stopping short, most meta-analyses find little or no difference, because "non-failure" in those studies was usually still close. Nobody has yet run a large trial of 0 vs 3 vs 6 RIR with RIR measured rather than estimated.',
    grade: 'moderate',
  },
  'age-decline': {
    claim: 'Age-related decline in training response is negligible if you train properly.',
    area: 'training', q: 'resistance training older versus young adults hypertrophy response', ord: 2, made: '2026-12-11',
    sum: 'Half supported. Strength gains, relative to where people start, are close to equal between young and older adults, and older adults, even past 80, grow muscle and get stronger. Muscle GROWTH is the problem: most direct young-versus-old comparisons, and the fibre-level meta-analysis, find older adults grow less from the same program (Brook 2016: +3.5% vs +11% thickness in 6 weeks). Two studies found no age difference. "Negligible" overstates it for hypertrophy; "still very trainable" is what the evidence will carry.',
    grade: 'mixed',
  },
  'protein-safe': {
    claim: 'A high protein intake is safe for healthy kidneys.',
    area: 'nutrition', q: 'high protein diet kidney function healthy adults', ord: 3, made: '2026-12-11',
    sum: 'Supported for healthy people, short to medium term. Three meta-analyses of RCTs find GFR rises a little (a normal response to protein) with no sign of kidney injury, and a meta-analysis of cohorts links more protein with LESS chronic kidney disease. The gaps are length and method: most trials ran under six months, kidney function was mostly estimated from creatinine, and nobody has followed people eating 2+ g/kg for decades. People with kidney disease, or at high risk of it, are a different question.',
    grade: 'strong',
  },
  'creatine-safe': {
    claim: 'Creatine monohydrate is safe at normal doses for healthy people.',
    area: 'supplements', q: 'creatine monohydrate supplementation safety kidney', ord: 4, made: '2026-12-11',
    sum: 'Strongly supported. Across 685 trials side effects were as common on placebo as on creatine, and three meta-analyses find no change in kidney function once it is measured without creatinine (creatine raises serum creatinine by itself, which reads as a falling eGFR and is the usual source of the scare). The one study behind the hair-loss worry (DHT up 56% in 20 rugby players) has not been replicated, and a 12-week RCT that measured hair found nothing. Pre-existing kidney disease and pregnancy are untested.',
    grade: 'strong',
  },
},
papers: {
  /* ── proximity to failure ── */
  'c:robinson2024': {
    title: 'Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions',
    authors: 'Robinson ZP et al.', year: 2024, journal: 'Sports Medicine', kind: 'meta', cites: 106,
    url: 'https://consensus.app/papers/details/w:b71390bf-906e-45d8-9b83-692d93fec25e/',
    find: 'Hypertrophy rose as sets ended closer to failure (the slope for RIR was negative and its interval excluded zero). Strength was similar across a wide range of RIR.',
    limits: ['RIR was not measured: it was estimated after the fact from how each study described its training', 'The authors call it exploratory; the best models fit only modestly', 'The exact shape of the curve (where the gains flatten) is unclear'],
  },
  'c:refalo2022ma': {
    title: 'Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis',
    authors: 'Refalo MC et al.', year: 2022, journal: 'Sports Medicine', kind: 'meta', cites: 115, n: '15 studies',
    url: 'https://consensus.app/papers/details/w:cf78f61b-dc37-49d5-a2dd-67a1bef0d333/',
    find: 'A trivial edge for training to set failure (ES 0.19, CI 0.00 to 0.37). No edge for momentary failure over non-failure (ES 0.12, CI -0.13 to 0.37). Points to a non-linear relationship.',
    limits: ['Only 15 studies, with different definitions of "failure"', 'How far from failure the non-failure groups were is often unknown', 'Confidence intervals run from no effect to a small one'],
  },
  'c:grgic2021': {
    title: 'Effects of resistance training performed to repetition failure or non-failure on muscular strength and hypertrophy: A systematic review and meta-analysis',
    authors: 'Grgic J et al.', year: 2021, journal: 'Journal of Sport and Health Science', kind: 'meta', cites: 303, n: '15 studies',
    url: 'https://consensus.app/papers/details/w:31cf8b67-68fc-4ce8-92a0-ad2775ea91d7/',
    find: 'No significant difference in hypertrophy overall (ES 0.22, CI -0.11 to 0.55). In trained people failure came out ahead (ES 0.15, CI 0.03 to 0.26).',
    limits: ['Young adults only', 'Failure vs not-failure, not a range of RIR, so it cannot show a dose-response', 'Non-failure groups were often only a rep or two short of failure'],
  },
  'c:vieira2021': {
    title: 'Effects of Resistance Training Performed to Failure or Not to Failure on Muscle Strength, Hypertrophy, and Power Output: A Systematic Review With Meta-Analysis',
    authors: 'Vieira AF et al.', year: 2021, journal: 'Journal of Strength and Conditioning Research', kind: 'meta', cites: 112, n: '13 studies',
    url: 'https://consensus.app/papers/details/w:82c4d139-039c-4330-a464-f0a0e8836bbc/',
    find: 'Failure grew more muscle overall (SMD 0.75), but not when training volume was equal between groups.',
    limits: ['Mixes randomized and non-randomized studies', 'The overall advantage disappears when volume is matched, so volume, not failure, may explain it', '13 studies'],
  },
  'c:refalo2024': {
    title: 'Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals',
    authors: 'Refalo MC et al.', year: 2024, journal: 'Journal of Sports Sciences', kind: 'rct', cites: 51, n: 18, weeks: 8, pop: 'trained men and women',
    url: 'https://consensus.app/papers/details/w:d50a36a7-def6-44db-baea-ba758b1c2edf/',
    find: 'Quadriceps thickness grew the same with failure (+0.181 cm) as with 1 to 2 RIR (+0.182 cm), one leg each.',
    limits: ['18 people', '8 weeks', 'Quadriceps only (leg press and leg extension)', 'RIR was perceived, not checked'],
  },
  'c:hermann2025': {
    title: 'Without Fail: Muscular Adaptations in Single-Set Resistance Training Performed to Failure or with Repetitions-in-Reserve',
    authors: 'Hermann TM et al.', year: 2025, journal: 'Medicine & Science in Sports & Exercise', kind: 'rct', cites: 23, n: 42, weeks: 8, pop: 'trained men and women',
    url: 'https://consensus.app/papers/details/w:0bca1cff-f958-4311-ab35-acc0a4d6fdf4/',
    find: 'With one set per exercise, several hypertrophy measures leaned towards failure over 2 RIR; the differences were modest. Strength was the same.',
    limits: ['Single-set training only: the effect of the last reps may matter more when there is only one set', '8 weeks', 'No clear statistical support either way for most outcomes'],
  },
  'c:martikainen2025': {
    title: 'Influence of Varying Proximity-to-Failure on Muscular Adaptations and Repetitions-in-Reserve Estimation Accuracy in Resistance-Trained Individuals',
    authors: 'Martikainen O et al.', year: 2025, journal: 'Journal of Science in Sport and Exercise', kind: 'rct', cites: 6, n: 31, weeks: 10, pop: 'trained',
    url: 'https://consensus.app/papers/details/w:4e21f1a8-6b2d-4f1a-8cd3-354d541cffa8/',
    find: 'Stepping RIR down from 4 to 1 over the block gave the same strength and size as staying at 1 RIR throughout, with lower session RPE.',
    limits: ['31 people, 10 weeks', 'Both groups spent most of the block within 1 to 4 RIR, so it says little about sets stopped far from failure', 'Underpowered for small differences'],
  },
  'c:robinson2025': {
    title: 'The Effect of Resistance Training Proximity to Failure on Muscular Adaptations and Longitudinal Fatigue in Trained Men',
    authors: 'Robinson ZP et al.', year: 2025, journal: 'International Journal of Strength and Conditioning', kind: 'rct', cites: 4, n: 38, weeks: 8, pop: 'trained men',
    url: 'https://consensus.app/papers/details/w:d39971dd-17aa-40e1-bcf8-e3edbd70b8d1/',
    find: 'Four groups from 4-6 RIR to 0 RIR. Hypertrophy was too variable to call. Strength was as good at 4-6 RIR as at 1-3, and slightly worse with sets to failure.',
    limits: ['38 men split four ways, about 9 a group', 'The failure protocols were hard to complete as written', 'Self-reported RIR'],
  },
  'c:vasconcelos2026': {
    title: 'Elbow Flexor Adaptations to Failure Versus Repetitions-in-Reserve Training: A Unilateral Within-Participant Study in Resistance-Trained Adults',
    authors: 'Vasconcelos T et al.', year: 2026, journal: 'Muscles', kind: 'rct', cites: 1, n: 19, weeks: 8, pop: 'trained adults',
    url: 'https://consensus.app/papers/details/w:73674420-809f-4bc3-ad5a-bddb83f84880/',
    find: '1 to 3 RIR and failure grew the elbow flexors the same (difference 0.032 cm, interval spanning zero).',
    limits: ['19 people', 'One exercise (preacher curl), one muscle', '8 weeks'],
  },
  'c:wu2026': {
    title: 'Effects of resistance training performed to repetition non-failure on exercise performance in healthy adults: a systematic review and meta-analysis',
    authors: 'Wu S et al.', year: 2026, journal: 'BMC Sports Science, Medicine and Rehabilitation', kind: 'meta', cites: 1, n: '20 RCTs, 556 people',
    url: 'https://consensus.app/papers/details/w:0d2f40a0-e3a8-4271-be90-76138ddb2abd/',
    find: 'Non-failure training grew as much muscle as failure training, and gave slightly more dynamic strength (SMD 0.24).',
    limits: ['Compares failure with non-failure, not how far from failure', 'Non-failure groups were not described by RIR'],
  },
  'c:acsm2026': {
    title: 'American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews',
    authors: 'Currier BS et al.', year: 2026, journal: 'Medicine & Science in Sports & Exercise', kind: 'meta', cites: 174, n: '137 reviews, 30,000+ people',
    url: 'https://consensus.app/papers/details/w:064d78ae-991d-4007-9a31-55261c4ebf86/',
    find: 'Hypertrophy was enhanced by higher volume (10+ sets a week) and eccentric overload. Training to momentary failure did not consistently change outcomes.',
    limits: ['An overview of reviews: it inherits every review\'s failure-vs-not framing', 'Says nothing about sets stopped far from failure', 'Volume dominates the hypertrophy findings'],
  },
  'c:lopez2020': {
    title: 'Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis',
    authors: 'Lopez P et al.', year: 2020, journal: 'Medicine & Science in Sports & Exercise', kind: 'meta', cites: 478, n: '28 studies, 747 people',
    url: 'https://consensus.app/papers/details/w:c774622a-cf9f-4fde-a604-c2b5bc78007f/',
    find: 'With every set taken to failure, low, moderate and high loads grew the same muscle.',
    limits: ['About load, not proximity: it only included sets to failure', 'Supports the claim only by inference (effort held high, load stopped mattering)'],
  },
  'c:refalo2022scope': {
    title: 'Towards an improved understanding of proximity-to-failure in resistance training and its influence on skeletal muscle hypertrophy, neuromuscular fatigue, muscle damage, and perceived discomfort: A scoping review',
    authors: 'Refalo MC et al.', year: 2022, journal: 'Journal of Sports Sciences', kind: 'review', cites: 65,
    url: 'https://consensus.app/papers/details/w:e5c1c56b-e87d-43d8-bf44-0b5777d6b62e/',
    find: 'Set failure is likely not better than non-failure for hypertrophy, and costs more fatigue, muscle damage and discomfort.',
    limits: ['A scoping review: it maps the studies, it does not pool them', 'Found no agreed definition of failure in the literature'],
  },

  /* ── age ── */
  'c:ivey2000': {
    title: 'Effects of Age, Gender, and Myostatin Genotype on the Hypertrophic Response to Heavy Resistance Strength Training',
    authors: 'Ivey FM et al.', year: 2000, journal: 'Journals of Gerontology A', kind: 'trial', cites: 345, n: 45, weeks: 9, pop: 'young 21-29 and older 65-75',
    url: 'https://consensus.app/papers/details/w:85bdbc88-d976-47c6-8c77-9e9e4542f854/',
    find: 'Quadriceps volume (MRI) grew no differently in young and older people. Sex mattered: men grew about twice as much as women.',
    limits: ['One exercise (knee extension), one leg', '9 weeks', 'About 11 people per age-sex group'],
  },
  'c:letocart2021': {
    title: 'Muscles adaptation to aging and training: architectural changes - a randomised trial',
    authors: 'Letocart A et al.', year: 2021, journal: 'BMC Geriatrics', kind: 'rct', cites: 64, n: 38, weeks: 12, pop: 'young and older men',
    url: 'https://consensus.app/papers/details/w:95a3752e-7a31-4517-86d4-231ec10f863b/',
    find: 'On the same volume, older men gained as much or more quadriceps volume (+6.7% at 55% 1RM) as young men (+4.3%).',
    limits: ['11 young men', '12 weeks', 'The young group was not randomised against the old: age cannot be randomised'],
  },
  'c:walker2014': {
    title: 'Similar Increases in Strength After Short-Term Resistance Training Due to Different Neuromuscular Adaptations in Young and Older Men',
    authors: 'Walker S et al.', year: 2014, journal: 'Journal of Strength and Conditioning Research', kind: 'trial', cites: 55, n: 49, weeks: 10, pop: 'young ~29 and older ~64 men',
    url: 'https://consensus.app/papers/details/w:58b563be-9335-4161-861d-6b6ef40e6da9/',
    find: 'Leg press 1RM rose the same (13% young, 14% older), but only the young men gained lower-limb lean mass (+2.4%). The older men got stronger through the nervous system.',
    limits: ['10 weeks, twice a week', 'Lean mass by DXA, which is a blunt measure of muscle'],
  },
  'c:phillips2017': {
    title: 'Physiological adaptations to resistance exercise as a function of age',
    authors: 'Phillips BE et al.', year: 2017, journal: 'JCI Insight', kind: 'trial', cites: 124, n: 48, weeks: 20, pop: 'young, middle-aged and older (65-75)',
    url: 'https://consensus.app/papers/details/w:6a5ad1b1-88cc-48b0-903e-a65df14157b5/',
    find: 'After 20 weeks of fully supervised training, only the young group gained muscle mass, and growth fell with age. Muscle quality rose at every age.',
    limits: ['11 young people', 'One program for everyone: it was not tuned to older adults', 'Muscle mass by DXA'],
  },
  'c:brook2016': {
    title: 'Synchronous deficits in cumulative muscle protein synthesis and ribosomal biogenesis underlie age-related anabolic resistance to exercise in humans',
    authors: 'Brook MS et al.', year: 2016, journal: 'Journal of Physiology', kind: 'trial', cites: 249, n: 20, weeks: 6, pop: 'young ~23 and older ~69 men',
    url: 'https://consensus.app/papers/details/w:6efbd9c9-d01e-4e4d-9ec8-7316ca674426/',
    find: 'Muscle thickness rose 11% in young men and 3.5% in older men on the same training. Older men had lower muscle protein synthesis, ribosome building and testosterone.',
    limits: ['10 people per group', '6 weeks: older muscle may simply be slower to start', 'One leg, one exercise'],
  },
  'c:kosek2006': {
    title: 'Efficacy of 3 days/wk resistance training on myofiber hypertrophy and myogenic mechanisms in young vs. older adults',
    authors: 'Kosek DJ et al.', year: 2006, journal: 'Journal of Applied Physiology', kind: 'trial', cites: 625, n: 49, weeks: 16, pop: 'young 20-35 and older 60-75',
    url: 'https://consensus.app/papers/details/w:00b28e45-42fa-4a8f-b1b2-ee1451542a98/',
    find: 'Both ages grew type II fibres (older +23%, young +32%), but only the young grew type I fibres, and young men grew most.',
    limits: ['The older group was described as sarcopenic, so not "trained properly" people', 'Fibre size from biopsies, not whole muscle'],
  },
  'c:welle1996': {
    title: 'Effect of Age on Muscle Hypertrophy Induced by Resistance Training',
    authors: 'Welle S et al.', year: 1996, journal: 'Journals of Gerontology A', kind: 'trial', cites: 294, n: 17, weeks: 12, pop: 'young 22-31 and older 62-72',
    url: 'https://consensus.app/papers/details/w:c69c4c65-8a29-44ed-bbee-b6d001e71992/',
    find: 'Older people grew less in the elbow flexors (9% vs 22%) and knee flexors (1% vs 8%), but the same in the knee extensors (6% vs 4%).',
    limits: ['17 people', '12 weeks', 'Mixed results across muscles'],
  },
  'c:straight2020': {
    title: 'Improvements in skeletal muscle fiber size with resistance training are age-dependent in older adults: a systematic review and meta-analysis',
    authors: 'Straight CR et al.', year: 2020, journal: 'Journal of Applied Physiology', kind: 'meta', cites: 55, n: '35 studies, ages 59-88',
    url: 'https://consensus.app/papers/details/w:340513fd-f795-44a9-b95e-c5af4013c658/',
    find: 'Training grew both fibre types in older adults (ES +0.51 type I, +0.81 type II), but less the older the group was.',
    limits: ['Compares across studies, not people within one study', 'Age explained only about 10% of the variation', 'Fibre size, not whole muscle'],
  },
  'c:lewis2026': {
    title: 'Aging concomitantly reduces skeletal muscle proteome plasticity and hypertrophic responses to resistance training in male adults',
    authors: 'Lewis DT et al.', year: 2026, journal: 'Physiological Reports', kind: 'trial', cites: 0, n: 32, weeks: 12, pop: 'untrained men ~22 and ~57',
    url: 'https://consensus.app/papers/details/w:4f863dc9-9684-4389-9c52-b330f96c07e1/',
    find: 'On the same volume, younger men gained more lean mass (+2.73 vs +1.18 kg) and vastus lateralis thickness (+0.49 vs +0.20 cm).',
    limits: ['Untrained men', '10-12 weeks', 'The older group averaged 57, middle-aged rather than old'],
  },
  'c:grgic2020': {
    title: 'Effects of Resistance Training on Muscle Size and Strength in Very Elderly Adults: A Systematic Review and Meta-Analysis of Randomized Controlled Trials',
    authors: 'Grgic J et al.', year: 2020, journal: 'Sports Medicine', kind: 'meta', cites: 280, n: '22 RCTs, 75+',
    url: 'https://consensus.app/papers/details/w:1ed744e1-f309-4094-904f-39e238270414/',
    find: 'People over 75 gained strength (ES 0.97) and muscle (ES 0.30) from training; over 80, strength still rose (ES 1.28).',
    limits: ['Compares training with no training, not old with young', 'Shows trainability, not that the response matches a young person\'s'],
  },
  'c:polito2021': {
    title: 'Moderators of strength gains and hypertrophy in resistance training: A systematic review and meta-analysis',
    authors: 'Polito MD et al.', year: 2021, journal: 'Journal of Sports Sciences', kind: 'meta', cites: 24,
    url: 'https://consensus.app/papers/details/w:af479e23-5045-4358-92aa-0b8e74371022/',
    find: 'Young and older untrained adults both improved. In older adults, 3+ days a week, 12+ weeks and non-failure sets gave more; more than 3 sets per exercise gave less.',
    limits: ['Untrained people only', 'Moderators compared across studies', 'Supports "train properly" more than "negligible decline"'],
  },
  'c:negaresh2017': {
    title: 'The effect of resistance training on quadriceps muscle volume and some growth factors in elderly and young men',
    authors: 'Negaresh R et al.', year: 2017, journal: 'Advances in Gerontology', kind: 'trial', cites: 18, n: 31, weeks: 8, pop: 'young and elderly men',
    url: 'https://consensus.app/papers/details/w:8f72e64b-a705-4a3a-ac28-1c4938cca72d/',
    find: 'Quadriceps volume grew more in young men; strength rose more in the elderly men.',
    limits: ['31 people', '8 weeks', 'Small journal, low citation count'],
  },

  /* ── protein ── */
  'c:devries2018': {
    title: 'Changes in Kidney Function Do Not Differ between Healthy Adults Consuming Higher- Compared with Lower- or Normal-Protein Diets: A Systematic Review and Meta-Analysis',
    authors: 'Devries MC et al.', year: 2018, journal: 'Journal of Nutrition', kind: 'meta', cites: 133, n: '28 trials, 1358 people',
    url: 'https://consensus.app/papers/details/w:fe587374-5b9e-4e51-b38b-fb1ee2fffce8/',
    find: 'The CHANGE in GFR did not differ between higher protein (1.5+ g/kg) and normal intakes (SMD 0.11, CI -0.05 to 0.27).',
    limits: ['Trials as short as 4 days', 'Unclear risk of selection bias in the included trials', 'GFR mostly estimated, not measured'],
  },
  'c:silva2026': {
    title: 'Effects of High-Protein Diets on Renal Function and Body Composition in Adults Without Chronic Kidney Disease: A Systematic Review and Meta-Analysis of Randomised Trials',
    authors: 'Silva PRT et al.', year: 2026, journal: 'Diabetes, Obesity and Metabolism', kind: 'meta', cites: 5, n: '22 RCTs',
    url: 'https://consensus.app/papers/details/w:c3721543-8f19-4519-b210-b2ee3a8bf719/',
    find: 'eGFR rose on high protein (SMD 0.39) and serum creatinine did not change; no consistent sign of kidney injury. Body fat fell.',
    limits: ['Mostly short trials', 'eGFR from creatinine, which protein intake itself changes', 'High heterogeneity (I2 75%)'],
  },
  'c:vanelswyk2018': {
    title: 'A Systematic Review of Renal Health in Healthy Individuals Associated with Protein Intake above the US Recommended Daily Allowance in Randomized Controlled Trials and Observational Studies',
    authors: 'Van Elswyk ME et al.', year: 2018, journal: 'Advances in Nutrition', kind: 'meta', cites: 58, n: '26 studies',
    url: 'https://consensus.app/papers/details/w:ca9a1786-ec94-4281-b746-767c52d6da9d/',
    find: 'Higher protein usually raised GFR, always within normal range, with little or no effect on blood markers or blood pressure.',
    limits: ['All studies at moderate to high risk of bias', 'Nearly all under 6 months', 'Upper intake capped at 35% of energy'],
  },
  'c:remer2023': {
    title: 'Protein intake and risk of urolithiasis and kidney diseases: an umbrella review of systematic reviews for the evidence-based guideline of the German Nutrition Society',
    authors: 'Remer T et al.', year: 2023, journal: 'European Journal of Nutrition', kind: 'meta', cites: 40, n: '9 systematic reviews',
    url: 'https://consensus.app/papers/details/w:4513d83d-f5d8-43be-a74c-886294eb7124/',
    find: 'No evidence that higher protein triggers kidney stones or kidney disease; the changes seen look like normal regulation, not damage.',
    limits: ['Certainty graded only "possible" or "probable"', 'The authors say decades-long data are missing'],
  },
  'c:cheng2024': {
    title: 'Association between dietary protein intake and risk of chronic kidney disease: a systematic review and meta-analysis',
    authors: 'Cheng Y et al.', year: 2024, journal: 'Frontiers in Nutrition', kind: 'cohort', cites: 28, n: '6 cohorts, 148,051 people',
    url: 'https://consensus.app/papers/details/w:6352c445-a2b7-42be-b4b5-23c05ac10b71/',
    find: 'More protein went with LESS chronic kidney disease (RR 0.82), plant and animal alike.',
    limits: ['Observational: healthier eaters may differ in other ways', 'Intake mostly from food questionnaires', 'Only 6 studies'],
  },
  'c:schwingshackl2014': {
    title: 'Comparison of High vs. Normal/Low Protein Diets on Renal Function in Subjects without Chronic Kidney Disease: A Systematic Review and Meta-Analysis',
    authors: 'Schwingshackl L et al.', year: 2014, journal: 'PLoS ONE', kind: 'meta', cites: 152, n: '30 studies, 2160 people',
    url: 'https://consensus.app/papers/details/w:443fd718-d4ae-430f-97b3-55d77c823146/',
    find: 'High protein raised GFR (+7.2 ml/min), serum urea, urinary calcium and uric acid. The authors urge caution for obese people on high-protein weight loss diets.',
    limits: ['Measures markers, not kidney disease', 'Higher GFR on protein is a known normal response, and whether it harms is the open question', 'Many participants were obese'],
  },
  'c:ko2020': {
    title: 'The Effects of High-Protein Diets on Kidney Health and Longevity',
    authors: 'Ko GJ et al.', year: 2020, journal: 'Journal of the American Society of Nephrology', kind: 'review', cites: 449,
    url: 'https://consensus.app/papers/details/w:11cf286e-1011-4988-bd0c-1cc7fde6c6e2/',
    find: 'Argues that high protein raises pressure inside the glomeruli and may lead to new kidney disease over the long term; links animal protein with kidney failure in observational studies.',
    limits: ['A narrative review: the authors chose the studies', 'The harm shown is mostly in people who already had kidney disease, or from observational data', 'The authors call for long-term trials, which do not exist yet'],
  },
  'c:juraschek2012': {
    title: 'Effect of a High-Protein Diet on Kidney Function in Healthy Adults: Results From the OmniHeart Trial',
    authors: 'Juraschek SP et al.', year: 2012, journal: 'American Journal of Kidney Diseases', kind: 'rct', cites: 131, n: 164, weeks: 6, pop: 'adults with prehypertension',
    url: 'https://consensus.app/papers/details/w:25c2983d-939e-4045-994e-44f7da93259c/',
    find: 'A protein-rich diet (25% of energy) raised cystatin C-based eGFR by about 4 ml/min.',
    limits: ['6 weeks per diet', '25% of energy is moderate, not the 2+ g/kg lifters eat', 'Whether a higher GFR helps or harms long term is not tested'],
  },

  /* ── creatine ── */
  'c:kreider2025': {
    title: 'Safety of creatine supplementation: analysis of the prevalence of reported side effects in clinical trials and adverse event reports',
    authors: 'Kreider RB et al.', year: 2025, journal: 'Journal of the International Society of Sports Nutrition', kind: 'meta', cites: 47, n: '685 trials, 26,291 people',
    url: 'https://consensus.app/papers/details/w:d32776ab-0b3b-4b51-9660-20534ae898e5/',
    find: 'Side effects were reported in 13.2% of studies on placebo and 13.7% on creatine (no difference), at about 12.5 g a day, in studies up to 14 years long.',
    limits: ['Counts side effects as each trial reported them, and many trials report them loosely', 'Not a formal meta-analysis of risk', 'Check the paper\'s conflict-of-interest statement: the lead author has disclosed creatine-industry ties in earlier papers'],
  },
  'c:gonzalez2026': {
    title: 'Creatine Supplementation Dose and Duration Are Not Associated with Increased Side Effects: A Structured Review and Study-Level Dose-Response Analysis of Randomized Controlled Trials',
    authors: 'Gonzalez DE et al.', year: 2026, journal: 'Sports', kind: 'meta', cites: 3, n: '684 RCTs, 12,800+ on creatine',
    url: 'https://consensus.app/papers/details/w:7457b113-edbd-4514-adcc-eaef254cb5cf/',
    find: 'Higher doses and longer use did not bring more side effects in any consistent way.',
    limits: ['The same trial set as Kreider 2025, so not independent evidence', 'Study-level, not person-level, data'],
  },
  'c:kabiri2025': {
    title: 'Effect of creatine supplementation on kidney function: a systematic review and meta-analysis',
    authors: 'Kabiri Naeini E et al.', year: 2025, journal: 'BMC Nephrology', kind: 'meta', cites: 49, n: '21 studies',
    url: 'https://consensus.app/papers/details/w:c66b3118-0f8c-41c7-9ac3-c43713196b73/',
    find: 'Serum creatinine rose a little; GFR did not change.',
    limits: ['Only 440 people in the creatinine analysis', 'Creatinine-based measures'],
  },
  'c:almeida2026': {
    title: 'Impact of creatine supplementation on kidney health: a systematic review and meta-analysis',
    authors: 'de Souza Almeida A et al.', year: 2026, journal: 'International Urology and Nephrology', kind: 'meta', cites: 4, n: '26 RCTs, 1036 people',
    url: 'https://consensus.app/papers/details/w:173c1f21-6dd4-49d6-a9cf-3d65c243ebab/',
    find: 'Creatinine-based GFR FELL by 10.75 ml/min, but GFR measured with Cr-EDTA (which creatine does not affect) did not change. No change in urea, albuminuria or proteinuria.',
    limits: ['Includes people with kidney disease and on dialysis alongside healthy people', 'Very high heterogeneity for creatinine (I2 94%)', 'Read alone, the headline number looks like harm: it is the test, not the kidney'],
  },
  'c:tsiaras2026': {
    title: 'The Effect of Creatine Supplementation on Kidney Function: A Systematic Review and Meta-Analysis of Randomized Controlled Trials',
    authors: 'Tsiaras A et al.', year: 2026, journal: 'Journal of Renal Nutrition', kind: 'meta', cites: 10, n: '20 trials',
    url: 'https://consensus.app/papers/details/w:e5cc5802-446c-4151-927d-db2c86618934/',
    find: 'Serum creatinine rose (+0.13 mg/dL); urea and eGFR did not change, under or over a month.',
    limits: ['eGFR in only 8 trials', 'The authors ask for trials longer than a year'],
  },
  'c:lak2025': {
    title: 'Does creatine cause hair loss? A 12-week randomized controlled trial',
    authors: 'Lak M et al.', year: 2025, journal: 'Journal of the International Society of Sports Nutrition', kind: 'rct', cites: 6, n: 38, weeks: 12, pop: 'trained men 18-40',
    url: 'https://consensus.app/papers/details/w:6ca35f2b-858c-4873-a5ad-f2298229d55a/',
    find: '5 g a day for 12 weeks changed neither DHT, the DHT:testosterone ratio, nor hair density, follicle count or thickness, compared with placebo.',
    limits: ['38 finished', '12 weeks: hair loss takes longer to show', 'No loading phase, unlike the study that raised the worry'],
  },
  'c:vandermerwe2009': {
    title: 'Three Weeks of Creatine Monohydrate Supplementation Affects Dihydrotestosterone to Testosterone Ratio in College-Aged Rugby Players',
    authors: 'van der Merwe J et al.', year: 2009, journal: 'Clinical Journal of Sport Medicine', kind: 'rct', cites: 39, n: 20, weeks: 3, pop: 'college rugby players',
    url: 'https://consensus.app/papers/details/w:6c06b32a-38cd-4b3a-8164-82b0384f6f74/',
    find: 'DHT rose 56% after a week of loading (25 g/day) and stayed 40% up on 5 g/day; testosterone did not change.',
    limits: ['20 people, 3 weeks', 'Hair was never measured', 'Not replicated: the 2025 RCT found no DHT change'],
  },
  'c:antonio2021': {
    title: 'Common questions and misconceptions about creatine supplementation: what does the scientific evidence really show?',
    authors: 'Antonio J et al.', year: 2021, journal: 'Journal of the International Society of Sports Nutrition', kind: 'review', cites: 425,
    url: 'https://consensus.app/papers/details/w:ebe3ec7f-1a13-4580-bfaf-df7b4dbe4523/',
    find: 'An expert panel finds creatine well tolerated at 3-5 g/day, and the kidney, hair, cramping and dehydration claims unsupported.',
    limits: ['A narrative review by creatine researchers', 'Check the conflict-of-interest statement for creatine-industry ties'],
  },
  'c:kasznicki2026': {
    title: 'Creatine supplementation and renal safety: The nephron reserve hypothesis',
    authors: 'Kasznicki M et al.', year: 2026, journal: 'Quality in Sport', kind: 'review', cites: 0,
    url: 'https://consensus.app/papers/details/w:5c21b083-221b-4ec3-8343-b7c96bc09efe/',
    find: 'Safe where kidney reserve is normal; case reports and animal models suggest creatine may unmask problems in kidneys that are already compromised.',
    limits: ['A narrative review proposing a hypothesis', 'The harm evidence is case reports and animals'],
  },
},
/* belief | paper -> Claude's read. dir: 1 for, -1 against, 0 mixed. */
evid: {
  'failure-proximity|c:robinson2024': { dir: 1, by: 'claude', why: 'The only analysis that treats proximity as a dose: growth rises as RIR falls.' },
  'failure-proximity|c:refalo2024': { dir: 1, by: 'claude', why: 'Stopping at 1-2 RIR grew the same as failure: "close" is enough, as the claim says.' },
  'failure-proximity|c:vasconcelos2026': { dir: 1, by: 'claude', why: '1-3 RIR matched failure, again inside the 0-3 range the claim names.' },
  'failure-proximity|c:hermann2025': { dir: 1, by: 'claude', why: 'With one set, taking it to failure grew a little more than 2 RIR, consistent with proximity mattering.' },
  'failure-proximity|c:lopez2020': { dir: 1, by: 'claude', ind: 1, why: 'Holding effort at failure made load irrelevant, which points to effort as the driver. Indirect.' },
  'failure-proximity|c:refalo2022ma': { dir: 0, by: 'claude', why: 'Only a trivial edge for failure, and none for true momentary failure: supports "close", not "closer is always better".' },
  'failure-proximity|c:grgic2021': { dir: 0, by: 'claude', why: 'No overall difference between failure and non-failure; a small edge for failure in trained people.' },
  'failure-proximity|c:vieira2021': { dir: 0, by: 'claude', why: 'Failure won only when it also meant more volume.' },
  'failure-proximity|c:martikainen2025': { dir: 0, by: 'claude', why: 'Starting a block at 4 RIR cost nothing, so the exact RIR may matter less than the claim implies.' },
  'failure-proximity|c:robinson2025': { dir: 0, by: 'claude', why: 'Too variable to say anything about hypertrophy across 0 to 6 RIR.' },
  'failure-proximity|c:wu2026': { dir: 0, by: 'claude', why: 'Non-failure matched failure, which fits 0-3 RIR but does not test sets stopped far from failure.' },
  'failure-proximity|c:acsm2026': { dir: -1, by: 'claude', why: 'The ACSM overview finds volume, not training to failure, moves hypertrophy: against proximity being "the key".' },
  'failure-proximity|c:refalo2022scope': { dir: 0, by: 'claude', why: 'Failure is no better and costs more fatigue: a reason to stop just short, not evidence about distance.' },

  'age-decline|c:ivey2000': { dir: 1, by: 'claude', why: 'No difference in quadriceps growth between 25 and 69 year olds.' },
  'age-decline|c:letocart2021': { dir: 1, by: 'claude', why: 'Older men gained as much or more muscle volume than young men on the same volume.' },
  'age-decline|c:grgic2020': { dir: 1, by: 'claude', ind: 1, why: 'Even past 75 and 80, training builds strength and muscle. Shows trainability, not equality.' },
  'age-decline|c:polito2021': { dir: 0, by: 'claude', why: 'Both ages respond, and the older group needs frequency and duration: supports "if trained properly", not "negligible".' },
  'age-decline|c:walker2014': { dir: 0, by: 'claude', why: 'Same strength gain, but only the young added muscle.' },
  'age-decline|c:welle1996': { dir: 0, by: 'claude', why: 'Older people grew less in two muscle groups and the same in one.' },
  'age-decline|c:phillips2017': { dir: -1, by: 'claude', why: 'After 20 supervised weeks only the young gained muscle, and growth fell with age.' },
  'age-decline|c:brook2016': { dir: -1, by: 'claude', why: 'Muscle thickness grew three times as much in young men (11% vs 3.5%).' },
  'age-decline|c:kosek2006': { dir: -1, by: 'claude', why: 'Young adults grew more, type I fibres only in the young.' },
  'age-decline|c:straight2020': { dir: -1, by: 'claude', why: 'Fibre growth falls with each year of age among older adults.' },
  'age-decline|c:lewis2026': { dir: -1, by: 'claude', why: 'Younger men gained more than twice the lean mass and thickness on equal volume.' },
  'age-decline|c:negaresh2017': { dir: -1, by: 'claude', why: 'Young men grew more quadriceps volume; the elderly gained more strength.' },

  'protein-safe|c:devries2018': { dir: 1, by: 'claude', why: 'Change in GFR did not differ between high and normal protein.' },
  'protein-safe|c:silva2026': { dir: 1, by: 'claude', why: 'GFR up, creatinine unchanged, no consistent sign of injury across 22 RCTs.' },
  'protein-safe|c:vanelswyk2018': { dir: 1, by: 'claude', why: 'Function stayed normal at intakes above the RDA.' },
  'protein-safe|c:remer2023': { dir: 1, by: 'claude', why: 'An umbrella review for a national guideline found no evidence of stones or kidney disease.' },
  'protein-safe|c:cheng2024': { dir: 1, by: 'claude', why: 'More protein went with less chronic kidney disease in 148,051 people.' },
  'protein-safe|c:juraschek2012': { dir: 0, by: 'claude', why: 'GFR rose, which is expected; whether that matters long term was not tested.' },
  'protein-safe|c:schwingshackl2014': { dir: 0, by: 'claude', why: 'Markers changed (GFR, urea, urinary calcium) but no disease was shown; the caution is aimed at obese dieters.' },
  'protein-safe|c:ko2020': { dir: -1, by: 'claude', why: 'The main argument against: hyperfiltration might cause kidney disease over decades. Mostly theory and observational data.' },

  'creatine-safe|c:kreider2025': { dir: 1, by: 'claude', why: 'Side effects as common on placebo as on creatine across 685 trials.' },
  'creatine-safe|c:gonzalez2026': { dir: 1, by: 'claude', why: 'No dose or duration effect on side effects.' },
  'creatine-safe|c:kabiri2025': { dir: 1, by: 'claude', why: 'Creatinine rises, GFR does not change.' },
  'creatine-safe|c:almeida2026': { dir: 1, by: 'claude', why: 'The fall in GFR vanishes when GFR is measured without creatinine: the test is fooled, the kidney is fine.' },
  'creatine-safe|c:tsiaras2026': { dir: 1, by: 'claude', why: 'No change in urea or eGFR under or over a month.' },
  'creatine-safe|c:lak2025': { dir: 1, by: 'claude', why: 'Hair and DHT measured directly for 12 weeks: no change.' },
  'creatine-safe|c:antonio2021': { dir: 1, by: 'claude', why: 'Expert review answering each safety claim.' },
  'creatine-safe|c:vandermerwe2009': { dir: -1, by: 'claude', why: 'The source of the hair-loss worry: DHT up 56% on loading. Small, short and not replicated.' },
  'creatine-safe|c:kasznicki2026': { dir: 0, by: 'claude', why: 'Safe with healthy kidneys; possibly not with compromised ones.' },
},
};
