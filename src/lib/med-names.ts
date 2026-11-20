/**
 * Reference list of medication names used to check and correct OCR readings (OCR post-correction):
 * a reading is only "corrected" to a name here when it is already very close to it in spelling.
 * Brand names common in Saudi pharmacies + international generic (INN) names, English and Arabic.
 * This is a spelling aid — not a formulary, and not clinical validation.
 */

export const BRANDS = `
Panadol Adol Fevadol Tylenol Solpadeine Panadol-Extra Panadol-Night Panadol-Cold Brufen Profinal Nurofen Advil Voltaren Cataflam Rapidus Olfen Dolo-Neurobion
Celebrex Arcoxia Mobic Ponstan Feldene Tramal Ultracet Lyrica Neurontin Myolgin Norgesic Muscadol Relaxon
Augmentin Amoxil Klavox Curam Moxclav Zithromax Azomax Klacid Ciprobay Cipro Tavanic Levoxin Flagyl Ceftin Zinnat Suprax Keflex Ospamox Dalacin Bactrim Septrin Macrobid Unasyn
Glucophage Glucophage-XR Diamicron Amaryl Januvia Janumet Galvus Galvusmet Jardiance Forxiga Trajenta Xigduo Synjardy Victoza Ozempic Trulicity Lantus Toujeo Levemir Novorapid Humalog Mixtard Actrapid Tresiba
Concor Tenormin Inderal Coversyl Tritace Zestril Capoten Diovan Exforge Co-Diovan Micardis Aprovel Cozaar Hyzaar Atacand Blopress Norvasc Amlor Adalat Lasix Aldactone Natrilix Moduretic
Lipitor Crestor Zocor Pravachol Lescol Ezetrol Vytorin Tricor Lipanthyl
Plavix Aspocid Aspirin Jusprin Xarelto Eliquis Pradaxa Coumadin Marevan Clexane Brilinta
Nexium Losec Controloc Pariet Zantac Gaviscon Maalox Motilium Primperan Buscopan Duspatalin Colospasmin Imodium Dulcolax Duphalac Mebeverine Spasmo-Canulase
Zyrtec Claritin Clarinase Aerius Lorinase Lorinase-D Telfast Xyzal Histop Allerfin Zaditen Singulair Ventolin Seretide Symbicort Pulmicort Flixotide Atrovent Berodual Foradil Spiriva
Otrivin Sinutab Actifed Coldrex Flutab Rhinofed Prospan Mucosolvan Bisolvon Tusskan Sedofan
Prednisolone Predo Medrol Solu-Medrol Dexamethasone Betnesol Celestone Hydrocortisone
Eltroxin Euthyrox Thyrox Neo-Mercazole Carbimazole
Zovirax Valtrex Tamiflu Diflucan Canesten Daktarin Nizoral Lamisil Fucidin Fucicort Bactroban Betadine Elocon Dermovate Betnovate Locoid
Cipralex Lexapro Prozac Zoloft Seroxat Cymbalta Effexor Remeron Wellbutrin Xanax Lexotanil Rivotril Valium Stilnox Seroquel Risperdal Zyprexa Abilify Depakine Tegretol Lamictal Keppra Topamax Concerta Ritalin Strattera
Viagra Cialis Proscar Avodart Xatral Omnic Betmiga Vesicare Detrusitol
Fosamax Calcium-Sandoz Caltrate Osteocare Ossofortin Devarol Vidrop Neurobion Ferro-Sanol Ferrograd Feroglobin Folic Centrum Pregnacare Supradyn
Duphaston Primolut Utrogestan Clomid Yasmin Yaz Diane-35 Cerazette Microgynon
Cardura Minipress Aldomet Apresoline
Allopurinol Zyloric Colchicine Febuxostat Adenuric
Methotrexate Plaquenil Arava Humira Enbrel Remicade
Lantus-Solostar Glucagen Strattera
Pycnogenol Omega-3 Omegaven Centrum Berocca Redoxon Solgar Nature-Made Jamieson Seven-Seas Wellwoman Wellman Perfectil Osteocare Biotin Collagen Melatonin Glucosamine Coenzyme-Q10 Multivitamin
`.split(/\s+/).filter(Boolean);

export const GENERICS = `
Paracetamol Acetaminophen Ibuprofen Diclofenac Diclofenac-Potassium Diclofenac-Sodium Naproxen Ketoprofen Mefenamic-Acid Celecoxib Etoricoxib Meloxicam Piroxicam Tramadol Codeine Pregabalin Gabapentin Orphenadrine Chlorzoxazone Methocarbamol Tizanidine Baclofen
Amoxicillin Amoxicillin-Clavulanate Clavulanic-Acid Azithromycin Clarithromycin Erythromycin Ciprofloxacin Levofloxacin Moxifloxacin Metronidazole Cefuroxime Cefixime Cephalexin Ceftriaxone Clindamycin Doxycycline Trimethoprim Sulfamethoxazole Nitrofurantoin Penicillin Ampicillin Linezolid Vancomycin
Metformin Gliclazide Glimepiride Glibenclamide Sitagliptin Vildagliptin Linagliptin Empagliflozin Dapagliflozin Canagliflozin Pioglitazone Liraglutide Semaglutide Dulaglutide Insulin Insulin-Glargine Insulin-Aspart Insulin-Lispro Insulin-Detemir Insulin-Degludec
Bisoprolol Atenolol Propranolol Metoprolol Carvedilol Nebivolol Perindopril Ramipril Lisinopril Enalapril Captopril Valsartan Losartan Irbesartan Telmisartan Candesartan Olmesartan Amlodipine Nifedipine Diltiazem Verapamil Hydrochlorothiazide Indapamide Furosemide Spironolactone Torsemide Doxazosin Prazosin Methyldopa Hydralazine
Atorvastatin Rosuvastatin Simvastatin Pravastatin Fluvastatin Ezetimibe Fenofibrate Gemfibrozil
Clopidogrel Aspirin Acetylsalicylic-Acid Rivaroxaban Apixaban Dabigatran Warfarin Enoxaparin Ticagrelor Heparin
Esomeprazole Omeprazole Pantoprazole Rabeprazole Lansoprazole Ranitidine Famotidine Domperidone Metoclopramide Hyoscine Hyoscine-Butylbromide Mebeverine Loperamide Bisacodyl Lactulose Simethicone Ondansetron
Cetirizine Levocetirizine Loratadine Desloratadine Fexofenadine Chlorpheniramine Diphenhydramine Ketotifen Montelukast Salbutamol Albuterol Fluticasone Budesonide Formoterol Salmeterol Ipratropium Tiotropium Beclomethasone
Pseudoephedrine Pseudoephedrine-Sulfate Phenylephrine Xylometazoline Oxymetazoline Ambroxol Bromhexine Guaifenesin Dextromethorphan Carbocisteine
Prednisolone Prednisone Methylprednisolone Dexamethasone Hydrocortisone Betamethasone Mometasone Clobetasol
Levothyroxine Carbimazole Methimazole Propylthiouracil
Acyclovir Valacyclovir Oseltamivir Fluconazole Clotrimazole Miconazole Ketoconazole Terbinafine Fusidic-Acid Mupirocin Povidone-Iodine
Escitalopram Citalopram Fluoxetine Sertraline Paroxetine Duloxetine Venlafaxine Mirtazapine Bupropion Alprazolam Bromazepam Clonazepam Diazepam Lorazepam Zolpidem Quetiapine Risperidone Olanzapine Aripiprazole Valproate Sodium-Valproate Carbamazepine Lamotrigine Levetiracetam Topiramate Methylphenidate Atomoxetine
Sildenafil Tadalafil Finasteride Dutasteride Alfuzosin Tamsulosin Mirabegron Solifenacin Tolterodine
Alendronate Calcium Cholecalciferol Vitamin-D Vitamin-D3 Vitamin-B12 Cyanocobalamin Folic-Acid Ferrous-Sulfate Iron Zinc Magnesium Omega-3
Dydrogesterone Norethisterone Progesterone Clomiphene Drospirenone Ethinylestradiol Desogestrel Levonorgestrel
Allopurinol Colchicine Febuxostat Methotrexate Hydroxychloroquine Leflunomide Adalimumab Etanercept Infliximab
Digoxin Amiodarone Nitroglycerin Isosorbide Ivabradine Ranolazine Sacubitril
`.split(/\s+/).filter(Boolean).map((s) => s.replace(/-/g, " "));

/** Arabic spellings as printed on Saudi packs (brand and generic). */
export const ARABIC = `
بانادول أدول فيفادول بروفين بروفينال فولتارين كتافلام رابيدوس سيليبركس أركوكسيا ترامال ليريكا
أوجمنتين أموكسيل زيثروماكس كلاسيد سيبروباي فلاجيل زينات سوبراكس
جلوكوفاج دياميكرون أماريل جانوفيا جانوميت جالفس جارديانس فورسيجا لانتوس
كونكور كوفرسيل ديوفان إكسفورج نورفاسك لازكس ألداكتون
ليبيتور كريستور زوكور بلافيكس أسبوسيد زاريلتو إليكويس
نيكسيوم لوسك كونترولوك زانتاك موتيليوم بوسكوبان دوسباتالين إيموديوم
زيرتك كلاريتين كلارينيز إيريوس لورينيز تلفاست زيزال سينجولير فنتولين سيريتايد سيمبيكورت
أوتريفين بروسبان ميوكوسولفان
إلتروكسين يوثيروكس زوفيراكس تاميفلو ديفلوكان فيوسيدين
سيبرالكس بروزاك زولوفت سيروكسات
باراسيتامول إيبوبروفين ديكلوفيناك ديكلوفيناك-البوتاسيوم ديكلوفيناك-الصوديوم نابروكسين ترامادول بريجابالين
أموكسيسيلين أزيثروميسين كلاريثروميسين سيبروفلوكساسين ميترونيدازول سيفوروكسيم
ميتفورمين جليكلازيد جليميبرايد سيتاجليبتين إمباجليفلوزين داباجليفلوزين إنسولين
بيسوبرولول أتينولول بيريندوبريل فالسارتان لوسارتان أملوديبين فوروسيميد سبيرونولاكتون
أتورفاستاتين روزوفاستاتين سيمفاستاتين كلوبيدوجريل أسبرين وارفارين ريفاروكسابان أبيكسابان
إيزوميبرازول أوميبرازول بانتوبرازول رانيتيدين دومبيريدون هيوسين
سيتريزين لوراتادين ديسلوراتادين فيكسوفينادين مونتيلوكاست سالبيوتامول فلوتيكازون بوديزونيد
سودوإفيدرين كبريتات-السودوإفيدرين ديسلوراتادين-وكبريتات-السودوإفيدرين زيلوميتازولين أمبروكسول
بريدنيزولون ديكساميثازون ليفوثيروكسين أسيكلوفير فلوكونازول
إسيتالوبرام فلوكسيتين سيرترالين
بيكنوجينول أوميغا-3 سنتروم بيروكا ريدوكسون فيتامين-د فيتامين-سي زنك مغنيسيوم كالسيوم حديد بيوتين كولاجين ميلاتونين
`.split(/\s+/).filter(Boolean).map((s) => s.replace(/-/g, " "));
