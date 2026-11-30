// ECHO · IRCTC journey agent.
// Understands spoken trip details ("from Bangalore to Kerala tomorrow, AC first class,
// ladies quota"), resolves cities and states to real IRCTC stations, fills the
// train-search form through the page's own widgets and presses Search Trains.
// It has no UI of its own: agent.js renders the conversation and runs the voice loop.
(() => {
  'use strict';
  if (globalThis.echoRail) return;

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const shown = el => !!el && el.isConnected && el.getClientRects().length > 0;
  const visible = selector => [...document.querySelectorAll(selector)].find(shown);
  const words = s => String(s || '').toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  const flat = s => words(s).join(' ');
  const squash = s => flat(s).replace(/\s+/g, '');
  const bare = s => flat(s).replace(/\b(?:jn|junction|jnc)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const L0 = '(?<![\\p{L}\\p{M}\\d])', R0 = '(?![\\p{L}\\p{M}\\d])';
  const rx = (body, flags = 'iu') => new RegExp(L0 + '(?:' + body + ')' + R0, flags);

  let lang = 'en';
  const L = (en, hi) => (lang === 'hi' && hi) ? hi : en;

  // ───────────────────────── Station knowledge ─────────────────────────
  // Each city: aliases, then 'CODE Display name' with the main station first.
  // Codes were checked against IRCTC's own station autocomplete.
  const CITIES = [
    [['bangalore', 'bengaluru', 'banglore', 'bangaluru', 'bengalore', 'majestic', 'ksr', 'bangalore city', 'bengaluru city', 'बेंगलुरु', 'बैंगलोर', 'बंगलौर', 'ಬೆಂಗಳೂರು'],
      'SBC KSR Bengaluru', 'SMVB SMVT Bengaluru', 'YPR Yesvantpur', 'BNC Bengaluru Cantt', 'KJM Krishnarajapuram'],
    [['mysore', 'mysuru', 'मैसूर', 'ಮೈಸೂರು'], 'MYS Mysuru Jn'],
    [['mangalore', 'mangaluru', 'ಮಂಗಳೂರು'], 'MAQ Mangaluru Central', 'MAJN Mangaluru Jn'],
    [['hubli', 'hubballi', 'ಹುಬ್ಬಳ್ಳಿ'], 'UBL Hubballi Jn'],
    [['belgaum', 'belagavi', 'ಬೆಳಗಾವಿ'], 'BGM Belagavi'],
    [['udupi', 'ಉಡುಪಿ'], 'UD Udupi'],
    [['hospet', 'hosapete', 'hampi'], 'HPT Hosapete Jn'],
    [['davangere', 'davanagere'], 'DVG Davangere'],
    [['karwar'], 'KAWR Karwar'],
    [['chennai', 'madras', 'चेन्नई', 'ಚೆನ್ನೈ', 'சென்னை'], 'MAS MGR Chennai Central', 'MS Chennai Egmore', 'TBM Tambaram'],
    [['coimbatore', 'kovai'], 'CBE Coimbatore Jn'],
    [['madurai'], 'MDU Madurai Jn'],
    [['trichy', 'tiruchirappalli', 'tiruchirapalli'], 'TPJ Tiruchchirappalli Jn'],
    [['salem'], 'SA Salem Jn'],
    [['erode'], 'ED Erode Jn'],
    [['katpadi', 'vellore'], 'KPD Katpadi Jn'],
    [['kanyakumari', 'cape'], 'CAPE Kanniyakumari'],
    [['rameswaram', 'rameshwaram'], 'RMM Rameswaram'],
    [['ooty', 'udhagamandalam'], 'UAM Udagamandalam'],
    [['trivandrum', 'thiruvananthapuram', 'tiruvananthapuram', 'तिरुवनंतपुरम'], 'TVC Thiruvananthapuram Central', 'TVCN Trivandrum North', 'KCVL Kochuveli'],
    [['kochi', 'cochin', 'ernakulam', 'कोच्चि', 'ಕೊಚ್ಚಿ'], 'ERS Ernakulam Jn', 'ERN Ernakulam Town', 'AWY Aluva'],
    [['aluva', 'alwaye'], 'AWY Aluva'],
    [['calicut', 'kozhikode'], 'CLT Kozhikode'],
    [['thrissur', 'trichur'], 'TCR Thrissur'],
    [['kollam', 'quilon'], 'QLN Kollam Jn'],
    [['kottayam'], 'KTYM Kottayam'],
    [['palakkad', 'palghat'], 'PGT Palakkad Jn'],
    [['kannur', 'cannanore'], 'CAN Kannur'],
    [['hyderabad', 'हैदराबाद', 'ಹೈದರಾಬಾದ್'], 'SC Secunderabad Jn', 'HYB Hyderabad Deccan', 'KCG Kacheguda'],
    [['secunderabad'], 'SC Secunderabad Jn'],
    [['warangal'], 'WL Warangal'],
    [['vizag', 'visakhapatnam', 'vishakhapatnam'], 'VSKP Visakhapatnam Jn'],
    [['vijayawada', 'bezawada'], 'BZA Vijayawada Jn'],
    [['tirupati', 'tirupathi'], 'TPTY Tirupati', 'RU Renigunta Jn'],
    [['guntur'], 'GNT Guntur Jn'],
    [['nellore'], 'NLR Nellore'],
    [['mumbai', 'bombay', 'मुंबई', 'ಮುಂಬೈ'], 'CSMT Mumbai CSMT', 'LTT Lokmanyatilak Terminus', 'MMCT Mumbai Central', 'BDTS Bandra Terminus', 'DR Dadar'],
    [['pune', 'poona', 'पुणे'], 'PUNE Pune Jn'],
    [['nagpur', 'नागपुर'], 'NGP Nagpur Jn'],
    [['nashik', 'nasik'], 'NK Nashik Road'],
    [['aurangabad', 'sambhajinagar', 'chhatrapati sambhajinagar'], 'AWB Chhatrapati Sambhajinagar'],
    [['kolhapur'], 'KOP Kolhapur'],
    [['solapur', 'sholapur'], 'SUR Solapur'],
    [['shirdi'], 'SNSI Sainagar Shirdi'],
    [['goa', 'madgaon', 'margao', 'गोवा', 'ಗೋವಾ'], 'MAO Madgaon Jn', 'KRMI Karmali', 'VSG Vasco Da Gama'],
    [['ahmedabad', 'amdavad', 'अहमदाबाद'], 'ADI Ahmedabad Jn'],
    [['surat'], 'ST Surat'],
    [['vadodara', 'baroda'], 'BRC Vadodara Jn'],
    [['rajkot'], 'RJT Rajkot Jn'],
    [['jaipur', 'जयपुर'], 'JP Jaipur Jn'],
    [['jodhpur'], 'JU Jodhpur Jn'],
    [['udaipur'], 'UDZ Udaipur City'],
    [['ajmer'], 'AII Ajmer Jn'],
    [['kota'], 'KOTA Kota Jn'],
    [['bikaner'], 'BKN Bikaner Jn'],
    [['delhi', 'new delhi', 'dilli', 'दिल्ली', 'नई दिल्ली', 'ದೆಹಲಿ'], 'NDLS New Delhi', 'DLI Delhi Jn', 'NZM Hazrat Nizamuddin', 'ANVT Anand Vihar Terminal'],
    [['agra', 'आगरा'], 'AGC Agra Cantt', 'AF Agra Fort'],
    [['mathura'], 'MTJ Mathura Jn'],
    [['lucknow', 'लखनऊ'], 'LKO Lucknow', 'LJN Lucknow Jn'],
    [['kanpur', 'कानपुर'], 'CNB Kanpur Central'],
    [['varanasi', 'banaras', 'benares', 'kashi', 'वाराणसी', 'बनारस'], 'BSB Varanasi Jn'],
    [['prayagraj', 'allahabad', 'प्रयागराज'], 'PRYJ Prayagraj Jn'],
    [['ayodhya', 'अयोध्या'], 'AYC Ayodhya Cantt', 'AY Ayodhya Dham Jn'],
    [['gorakhpur'], 'GKP Gorakhpur'],
    [['jhansi'], 'VGLJ Virangana Lakshmibai Jhansi'],
    [['bareilly'], 'BE Bareilly'],
    [['meerut'], 'MTC Meerut City'],
    [['patna', 'पटना'], 'PNBE Patna Jn', 'RJPB Rajendranagar Terminal'],
    [['gaya', 'bodh gaya'], 'GAYA Gaya Jn'],
    [['kolkata', 'calcutta', 'howrah', 'कोलकाता', 'हावड़ा'], 'HWH Howrah Jn', 'SDAH Sealdah', 'KOAA Kolkata'],
    [['siliguri', 'new jalpaiguri', 'njp'], 'NJP New Jalpaiguri'],
    [['bhubaneswar', 'bhubaneshwar'], 'BBS Bhubaneswar'],
    [['puri'], 'PURI Puri'],
    [['guwahati', 'gauhati'], 'GHY Guwahati'],
    [['ranchi'], 'RNC Ranchi'],
    [['dhanbad'], 'DHN Dhanbad Jn'],
    [['jamshedpur', 'tatanagar'], 'TATA Tatanagar Jn'],
    [['raipur'], 'R Raipur Jn'],
    [['bhopal', 'भोपाल'], 'BPL Bhopal Jn', 'RKMP Rani Kamlapati'],
    [['indore', 'इंदौर'], 'INDB Indore Jn'],
    [['jabalpur'], 'JBP Jabalpur'],
    [['gwalior'], 'GWL Gwalior Jn'],
    [['ujjain'], 'UJN Ujjain Jn'],
    [['chandigarh'], 'CDG Chandigarh'],
    [['amritsar'], 'ASR Amritsar Jn'],
    [['ludhiana'], 'LDH Ludhiana Jn'],
    [['jammu', 'jammu tawi'], 'JAT Jammu Tawi'],
    [['katra', 'vaishno devi'], 'SVDK Shri Mata Vaishno Devi Katra'],
    [['dehradun'], 'DDN Dehradun'],
    [['haridwar', 'hardwar'], 'HW Haridwar Jn'],
    [['rishikesh'], 'YNRK Yog Nagari Rishikesh'],
    [['shimla', 'simla'], 'SML Shimla'],
  ].map(([aliases, ...stations]) => ({aliases: aliases.map(flat), stations: stations.map(station)}));

  // States are never stations: offer the main stations and let the traveller choose.
  const STATES = [
    [['kerala', 'keralam', 'केरल', 'ಕೇರಳ', 'കേരളം'], 'Kerala', 'ERS Ernakulam Jn', 'TVC Thiruvananthapuram Central', 'CLT Kozhikode', 'TCR Thrissur', 'AWY Aluva', 'QLN Kollam Jn', 'KTYM Kottayam', 'PGT Palakkad Jn', 'CAN Kannur'],
    [['karnataka', 'कर्नाटक', 'ಕರ್ನಾಟಕ'], 'Karnataka', 'SBC KSR Bengaluru', 'MYS Mysuru Jn', 'UBL Hubballi Jn', 'MAQ Mangaluru Central', 'BGM Belagavi'],
    [['tamil nadu', 'tamilnadu', 'तमिलनाडु', 'ತಮಿಳುನಾಡು'], 'Tamil Nadu', 'MAS MGR Chennai Central', 'CBE Coimbatore Jn', 'MDU Madurai Jn', 'TPJ Tiruchchirappalli Jn', 'SA Salem Jn'],
    [['andhra', 'andhra pradesh', 'आंध्र प्रदेश'], 'Andhra Pradesh', 'VSKP Visakhapatnam Jn', 'BZA Vijayawada Jn', 'TPTY Tirupati', 'GNT Guntur Jn'],
    [['telangana', 'तेलंगाना'], 'Telangana', 'SC Secunderabad Jn', 'HYB Hyderabad Deccan', 'KCG Kacheguda', 'WL Warangal'],
    [['maharashtra', 'महाराष्ट्र'], 'Maharashtra', 'CSMT Mumbai CSMT', 'LTT Lokmanyatilak Terminus', 'PUNE Pune Jn', 'NGP Nagpur Jn', 'NK Nashik Road'],
    [['gujarat', 'गुजरात'], 'Gujarat', 'ADI Ahmedabad Jn', 'ST Surat', 'BRC Vadodara Jn', 'RJT Rajkot Jn'],
    [['rajasthan', 'राजस्थान'], 'Rajasthan', 'JP Jaipur Jn', 'JU Jodhpur Jn', 'UDZ Udaipur City', 'AII Ajmer Jn', 'KOTA Kota Jn'],
    [['uttar pradesh', 'up', 'उत्तर प्रदेश'], 'Uttar Pradesh', 'LKO Lucknow', 'CNB Kanpur Central', 'BSB Varanasi Jn', 'PRYJ Prayagraj Jn', 'AGC Agra Cantt', 'GKP Gorakhpur'],
    [['bihar', 'बिहार'], 'Bihar', 'PNBE Patna Jn', 'GAYA Gaya Jn', 'RJPB Rajendranagar Terminal'],
    [['west bengal', 'bengal', 'पश्चिम बंगाल'], 'West Bengal', 'HWH Howrah Jn', 'SDAH Sealdah', 'NJP New Jalpaiguri'],
    [['odisha', 'orissa', 'ओडिशा'], 'Odisha', 'BBS Bhubaneswar', 'PURI Puri'],
    [['madhya pradesh', 'mp', 'मध्य प्रदेश'], 'Madhya Pradesh', 'BPL Bhopal Jn', 'INDB Indore Jn', 'JBP Jabalpur', 'GWL Gwalior Jn'],
    [['punjab', 'पंजाब'], 'Punjab', 'ASR Amritsar Jn', 'LDH Ludhiana Jn'],
    [['jharkhand', 'झारखंड'], 'Jharkhand', 'RNC Ranchi', 'DHN Dhanbad Jn', 'TATA Tatanagar Jn'],
    [['chhattisgarh', 'छत्तीसगढ़'], 'Chhattisgarh', 'R Raipur Jn'],
    [['assam', 'असम'], 'Assam', 'GHY Guwahati'],
    [['uttarakhand', 'उत्तराखंड'], 'Uttarakhand', 'DDN Dehradun', 'HW Haridwar Jn', 'YNRK Yog Nagari Rishikesh'],
    [['himachal', 'himachal pradesh', 'हिमाचल'], 'Himachal Pradesh', 'SML Shimla'],
    [['kashmir', 'jammu and kashmir', 'jammu kashmir', 'कश्मीर'], 'Jammu and Kashmir', 'JAT Jammu Tawi', 'SVDK Shri Mata Vaishno Devi Katra'],
  ].map(([aliases, name, ...stations]) => ({aliases: aliases.map(flat), name, stations: stations.map(station)}));

  function station(entry) {
    const space = entry.indexOf(' ');
    return {code: entry.slice(0, space), name: entry.slice(space + 1)};
  }

  // ───────────────────────── Language understanding ─────────────────────────
  // Common Hindi words from hi-IN recognition, mapped to the English vocabulary below.
  const HINDI = [
    [/एसी|ए\.सी\./g, 'ac'], [/फर्स्ट|फ़र्स्ट|प्रथम/g, 'first'], [/सेकंड|सेकेंड|द्वितीय/g, 'second'], [/थर्ड|तृतीय/g, 'third'],
    [/क्लास|श्रेणी/g, 'class'], [/टियर|टायर/g, 'tier'], [/स्लीपर/g, 'sleeper'], [/चेयर\s*कार/g, 'chair car'],
    [/तत्काल/g, 'tatkal'], [/प्रीमियम/g, 'premium'], [/महिला|लेडीज़|लेडीज/g, 'ladies'], [/सामान्य|जनरल/g, 'general'],
    [/वरिष्ठ नागरिक|सीनियर सिटीजन/g, 'senior citizen'], [/कोटा/g, 'quota'], [/परसों/g, 'parson'], [/कल/g, 'kal'], [/आज/g, 'aaj'],
    [/से/g, ' se '], [/तक/g, ' tak '],
  ];
  function prepare(raw) {
    let t = String(raw || '').normalize('NFKC').toLowerCase();
    for (const [pattern, replacement] of HINDI) t = t.replace(pattern, replacement);
    return t.replace(/[“”"'’]/g, '').replace(/[,!?।;]/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const CLASSES = [
    ['1A', 'ac\\s*(?:1|one|first|1st)(?:\\s*class)?|(?:first|1st)\\s*ac|1\\s*a|ac\\s*first\\s*class'],
    ['2A', 'ac\\s*(?:2|two|second|2nd)(?:\\s*(?:tier|tire|tear|class))?|(?:second|2nd)\\s*ac|(?:2|two)\\s*(?:tier|tire|tear)|2\\s*a'],
    ['3E', '(?:ac\\s*)?(?:3|three|third)(?:\\s*tier)?\\s*economy|3\\s*e'],
    ['3A', 'ac\\s*(?:3|three|third|3rd)(?:\\s*(?:tier|tire|tear|class))?|(?:third|3rd)\\s*ac|(?:3|three)\\s*(?:tier|tire|tear)|3\\s*a'],
    ['EA', 'anubhuti(?:\\s*class)?'],
    ['EV', 'vistadome\\s*ac'],
    ['VS', 'vistadome\\s*non\\s*ac'],
    ['VC', 'vistadome(?:\\s*chair(?:\\s*car)?)?'],
    ['EC', '(?:executive|exec)(?:\\s*chair)?(?:\\s*car)?(?:\\s*class)?|ec'],
    ['CC', '(?:ac\\s*)?chair\\s*car|cc'],
    ['FC', 'first\\s*class|fc'],
    ['SL', 'sleeper(?:\\s*class)?|sl'],
    ['2S', 'second\\s*(?:sitting|seating)|2\\s*s|general\\s*(?:seat|seating|sitting)'],
    ['ALL', '(?:all|any)\\s*class(?:es)?|any|all|no\\s*preference|doesn\\s*t\\s*matter|anything'],
  ].map(([code, body]) => [code, rx('(?:' + body + ')(?:\\s*class)?')]);
  const CLASS_NAMES = {'1A': 'AC First Class (1A)', '2A': 'AC 2 Tier (2A)', '3A': 'AC 3 Tier (3A)', '3E': 'AC 3 Economy (3E)',
    EA: 'Anubhuti Class (EA)', EV: 'Vistadome AC (EV)', VS: 'Vistadome Non AC (VS)', VC: 'Vistadome Chair Car (VC)',
    EC: 'Exec. Chair Car (EC)', CC: 'AC Chair car (CC)', FC: 'First Class (FC)', SL: 'Sleeper (SL)', '2S': 'Second Sitting (2S)', ALL: 'All Classes'};

  const QUOTAS = [
    ['PREMIUM TATKAL', 'premium\\s*tat?ka+l|premium\\s*tatkhal|pt'],
    ['TATKAL', 'tat?ka+l|tatkhal|tatkall|tq'],
    ['LADIES', 'girl\\s*to\\s*girl|ladies|lady|women|woman|womens|female|girls?|mahila'],
    ['LOWER BERTH/SR.CITIZEN', 'senior(?:\\s*citizens?)?|sr\\s*citizen|elderly|old\\s*age|lower\\s*berth'],
    ['PERSON WITH DISABILITY', 'disab\\w*|divyang\\w*|handicap\\w*|wheel\\s*chair|pwd'],
    ['DUTY PASS', 'duty\\s*pass'],
    ['GENERAL', 'general(?!\\s*(?:seat|seating|sitting))|normal|regular|gn'],
  ].map(([label, body]) => [label, rx('(?:' + body + ')(?:\\s*quota)?')]);

  const MONTHS = ['jan(?:uary)?|जनवरी', 'feb(?:ruary)?|फ़रवरी|फरवरी', 'mar(?:ch)?|मार्च', 'apr(?:il)?|अप्रैल', 'may|मई', 'june?|जून',
    'july?|जुलाई', 'aug(?:ust)?|अगस्त', 'sep(?:t(?:ember)?)?|सितंबर|सितम्बर', 'oct(?:ober)?|अक्टूबर', 'nov(?:ember)?|नवंबर|नवम्बर', 'dec(?:ember)?|दिसंबर|दिसम्बर'];
  const MONTH = '(' + MONTHS.join('|') + ')';
  const monthIndex = name => MONTHS.findIndex(m => new RegExp('^(?:' + m + ')$', 'iu').test(name));
  const ORDINALS = {first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
    eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18,
    nineteenth: 19, twentieth: 20, thirtieth: 30};
  const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  // Returns {date, match} for the first date expression in the text, or null.
  function parseDate(text, slotIsDate) {
    let t = text.replace(/\b(twenty|thirty)[\s-](first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)\b/g,
      (_, tens, unit) => String((tens === 'twenty' ? 20 : 30) + ORDINALS[unit]));
    t = t.replace(new RegExp('\\b(' + Object.keys(ORDINALS).join('|') + ')\\b(?=\\s*(?:of\\s+)?' + MONTH + ')', 'giu'), w => String(ORDINALS[w.toLowerCase()]));
    const base = today();
    const relative = [
      [rx('day\\s+after\\s+tomorrow|parson|parso|parsoon|ನಾಡಿದ್ದು'), 2],
      [rx('tomorrow|tommorow|tomorow|kal|ನಾಳೆ'), 1],
      [rx('today|tonight|aaj|ಇಂದು|ಇವತ್ತು'), 0],
    ];
    for (const [pattern, days] of relative) {
      const m = t.match(pattern);
      if (m) return {date: addDays(base, days), match: m[0], text: t};
    }
    let m = t.match(rx('(?:in|after)\\s+(\\d{1,2})\\s+days?'));
    if (m) return {date: addDays(base, +m[1]), match: m[0], text: t};
    m = t.match(rx('(next|this|coming)?\\s*(' + WEEKDAYS.join('|') + ')'));
    if (m) {
      const diff = (WEEKDAYS.indexOf(m[2]) - base.getDay() + 7) % 7 || 7;
      return {date: addDays(base, diff), match: m[0], text: t};
    }
    const build = (day, month, year, match) => {
      let y = year ? +year < 100 ? 2000 + +year : +year : base.getFullYear();
      let d = new Date(y, month, day);
      if (d.getMonth() !== month || d.getDate() !== day) return {error: L('That date does not exist. Please say it again.', 'यह तारीख सही नहीं है। फिर से बताइए।'), match, text: t};
      if (!year && d < base) d = new Date(y + 1, month, day);
      return {date: d, match, text: t};
    };
    m = t.match(new RegExp(L0 + '(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?' + MONTH + '(?:\\s*(\\d{4}))?' + R0, 'iu'));
    if (m) return build(+m[1], monthIndex(m[2]), m[3], m[0]);
    m = t.match(new RegExp(L0 + MONTH + '\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*(\\d{4}))?' + R0, 'iu'));
    if (m) return build(+m[2], monthIndex(m[1]), m[3], m[0]);
    m = t.match(/(?<!\d)(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?(?!\d)/);
    if (m) return build(+m[1], +m[2] - 1, m[3], m[0]);
    if (slotIsDate) {
      m = t.match(/^(?:on\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?$/);
      if (m) {
        const day = +m[1];
        let d = new Date(base.getFullYear(), base.getMonth(), day);
        if (d < base) d = new Date(base.getFullYear(), base.getMonth() + 1, day);
        if (d.getDate() === day) return {date: d, match: m[0], text: t};
      }
    }
    return null;
  }

  function firstMatch(table, text) {
    for (const [value, pattern] of table) {
      const m = text.match(pattern);
      if (m) return {value, match: m[0]};
    }
    return null;
  }

  const FILLER = rx("i\\s+(?:want|would like|wanna|need|have)\\s+to\\s+(?:go|travel|book|reach)|i\\s*am\\s+(?:going|travelling|traveling|leaving)|i'?m\\s+(?:going|travelling|traveling|leaving)|book\\s+(?:a\\s+)?(?:train\\s+)?tickets?|search\\s+(?:for\\s+)?trains?|find\\s+(?:me\\s+)?(?:a\\s+)?trains?|please|kindly|quota|class|journey|travel\\s+date|date|on|in|for|by|the|a|and|with|ticket|tickets|train|trains|of|book|i\\s+want|my", 'giu');

  // "I want to go to Mumbai" → " to Mumbai": drop the verb phrase so only "to <place>" remains.
  const INTENT = rx("(?:i\\s+(?:want|would like|wanna|need|have|am planning)|i'?d like|we\\s+(?:want|need))\\s+to\\s+(?:go|travel|book|reach|leave)|(?:i\\s*am|i'?m|we\\s*are)\\s+(?:going|travelling|traveling|leaving|starting)|book\\s+(?:a\\s+|me\\s+a\\s+)?(?:train\\s+)?tickets?|search\\s+(?:for\\s+)?trains?|find\\s+(?:me\\s+)?(?:a\\s+)?trains?|(?:going|travelling|traveling|go|travel)(?=\\s+(?:to|from)\\s)", 'giu');

  // Pull every slot that the utterance mentions.
  function understand(raw, slot) {
    const text = prepare(raw);
    let rest = (' ' + text + ' ').replace(INTENT, ' ');
    const found = {};
    const cls = firstMatch(CLASSES, rest);
    // "any" and "all" only mean "any class" when the class question is being answered.
    if (cls && (cls.value !== 'ALL' || slot === 'cls' || /class/.test(cls.match))) { found.cls = cls.value; rest = rest.replace(cls.match, ' '); }
    const quota = firstMatch(QUOTAS, rest);
    if (quota) { found.quota = quota.value; rest = rest.replace(quota.match, ' '); }
    const date = parseDate(rest.trim(), slot === 'date');
    if (date) {
      if (date.error) found.dateError = date.error; else found.date = date.date;
      rest = ' ' + date.text.replace(date.match, ' ') + ' ';
    }
    rest = rest.replace(/\s+/g, ' ');
    const stop = '(?=\\s+(?:to|towards|till|until|upto|up to|from|se|on|in|for|by|tomorrow|today)\\s|\\s*$)';
    const from = rest.match(new RegExp('(?:^|\\s)from\\s+(.+?)' + stop, 'iu'));
    const to = rest.match(new RegExp('(?:^|\\s)(?:to|towards|till|until|upto|up to)\\s+(.+?)' + stop, 'iu'));
    if (from) { found.from = from[1]; rest = rest.replace(from[0], ' '); }
    if (to) { found.to = to[1]; rest = rest.replace(to[0], ' '); }
    if (!from && !to) {
      const hindi = rest.match(/^\s*(.+?)\s+se\s+(.+?)(?:\s+(?:tak|ko|jana|jaana|jaana hai|jana hai|ke liye))*\s*$/u);
      if (hindi) { found.from = hindi[1]; found.to = hindi[2]; rest = ''; }
    }
    const leftover = rest.replace(FILLER, ' ').replace(/\s+/g, ' ').trim();
    // A bare answer ("Kerala") fills the station being asked about; with "X to Y"
    // the unlabelled part is the other end of the journey.
    if (leftover && (slot === 'from' || slot === 'to')) {
      if (!found[slot]) found[slot] = leftover;
      else if (slot === 'to' && !found.from) found.from = leftover;
    }
    found.leftover = leftover;
    return found;
  }

  const PLACE_FILLER = rx("go(?:ing)?\\s+to|travel(?:ling)?\\s+to|reach|leaving|railway\\s+station|station|railway|stn|please|the|my|is|it'?s|its|quota|class|okay|ok|yes|yeah|um|uh|hmm|from|to|se|tak|ko|city\\s+is", 'giu');
  function cleanPlace(phrase) {
    return (' ' + prepare(phrase) + ' ').replace(PLACE_FILLER, ' ').replace(/\s+/g, ' ').trim();
  }

  // ───────────────────────── IRCTC page adapter ─────────────────────────
  const SLOT_INPUT = {from: 'origin', to: 'destination'};
  const inputFor = slot => {
    const el = document.getElementById(SLOT_INPUT[slot]);
    return el?.matches('input') ? el : el?.querySelector('input');
  };
  function setValue(el, value) {
    el.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new InputEvent('input', {bubbles: true, data: value, inputType: 'insertText'}));
  }
  function parseOption(li) {
    const text = li.textContent.replace(/\s+/g, ' ').trim();
    // "SBC ➨ AWY" rows are saved journeys that would fill both stations: never use them.
    if (/➨|→/.test(text)) return null;
    const m = /^(.*?) - ([A-Z0-9]+)\s*(?:\(([^)]*)\))?\s*(.*)$/.exec(text);
    return m ? {name: m[1].trim(), code: m[2], city: (m[3] || '').trim(), state: m[4].trim(), el: li} : null;
  }
  function listFor(el) {
    const list = document.getElementById(el.getAttribute('aria-controls') || '') || el.closest('p-autocomplete')?.querySelector('ul');
    return list ? [...list.querySelectorAll('li[role=option],li.ui-autocomplete-list-item,li.p-autocomplete-item')].map(parseOption).filter(Boolean) : [];
  }
  function closeLists() {
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  }
  // Type into the station box. Clearing it first stops IRCTC from searching, so when the
  // box already holds the same text, step back one letter to force a fresh search.
  async function typeQuery(el, text) {
    if (el.value === text) { setValue(el, text.slice(0, -1)); await wait(200); }
    setValue(el, text);
  }
  // Ask IRCTC's autocomplete for stations matching the text, waiting for a fresh list to settle.
  async function lookup(el, text) {
    const stale = listFor(el).map(o => o.code).join(',');
    await typeQuery(el, text);
    let last = '', settled = [];
    for (let i = 0; i < 24; i++) {
      await wait(150);
      const options = listFor(el);
      const key = options.map(o => o.code).join(',');
      if (key === stale && i < 6) continue;
      if (options.length && key === last) { settled = options; if (i > 3) break; }
      last = key;
    }
    return settled.length ? settled : listFor(el);
  }
  async function selectStation(slot, code) {
    const el = inputFor(slot);
    if (!el) throw Error(L('I cannot see the station box on this page.', 'इस पेज पर स्टेशन बॉक्स नहीं दिख रहा।'));
    for (let attempt = 0; attempt < 2; attempt++) {
      await typeQuery(el, attempt ? code.toLowerCase() : code);
      for (let i = 0; i < 25; i++) {
        await wait(150);
        const hit = listFor(el).find(o => o.code === code);
        if (!hit) continue;
        hit.el.click();
        await wait(250);
        // IRCTC shows "MYSURU JN. - MYS" on the search page and "... - MYS (MYSURU)" when modifying a search.
        if (new RegExp('-\\s*' + code + '(?:\\s*\\([^)]*\\))?\\s*$').test(el.value.trim())) {
          el.blur();
          return {code, name: titleCase(hit.name), text: el.value.trim()};
        }
        break;
      }
    }
    throw Error(L('IRCTC did not accept station ' + code + '. Please say the station again.', 'IRCTC ने स्टेशन ' + code + ' स्वीकार नहीं किया। फिर से बताइए।'));
  }
  // Title case for spoken names, keeping vowel-less abbreviations such as KSR or SMVT in capitals.
  const WORDS = /^(?:EXP|SPL|MAIL|ROAD|CITY|TOWN|EAST|WEST|HALT|CANT|PORT|PARK|FORT|NEW|OLD|JN)$/;
  const titleCase = s => String(s).split(/(\s+)/).map(w => /^[A-Z]{2,4}$/.test(w) && !WORDS.test(w) ? w :
    w.toLowerCase().replace(/(^|[(./-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())).join('');

  // Cities → main station, states → choices, everything else → IRCTC's own search.
  async function resolvePlace(slot, phrase) {
    const q = cleanPlace(phrase);
    if (!q) return {error: L('Please tell me the station or city name.', 'कृपया स्टेशन या शहर का नाम बताइए।')};
    const key = flat(q);
    const letters = words(q);
    const spelled = letters.length >= 2 && letters.length <= 5 && letters.every(w => w.length === 1) ? letters.join('').toUpperCase() : '';
    const upper = /^[A-Z]{2,5}$/.test(String(phrase).trim()) ? String(phrase).trim() : '';
    const code = spelled || upper;
    if (!code) {
      const city = CITIES.find(c => c.aliases.includes(key));
      if (city) return {pick: city.stations[0], alts: city.stations.slice(1)};
      const state = STATES.find(s => s.aliases.includes(key));
      if (state) return {state: state.name, choices: state.stations};
    }
    const el = inputFor(slot);
    const options = el ? await lookup(el, code || q) : [];
    closeLists();
    const scored = options.map(o => {
      let score = 0;
      if (code && o.code === code) score = 100;
      else if (bare(o.name) === bare(key) || squash(o.name) === squash(key)) score = 95;
      else if (flat(o.name).startsWith(key + ' ') || squash(o.name).startsWith(squash(key))) score = 80;
      else if (flat(o.city) === key) score = 60;
      else if (words(key).every(w => words(o.name).includes(w))) score = 50;
      return {...o, score};
    }).filter(o => o.score >= 50).sort((a, b) => b.score - a.score);
    const unique = [...new Map(scored.map(o => [o.code, o])).values()];
    const sameName = unique.length > 1 && bare(unique[0].name) === bare(unique[1].name) && unique[0].score >= 95;
    if (unique.length && (unique[0].score >= 95 && ((unique[1]?.score ?? 0) < 95 || sameName) || unique.length === 1)) {
      return {pick: {code: unique[0].code, name: titleCase(unique[0].name)}, alts: []};
    }
    if (unique.length > 1) return {choices: unique.slice(0, 5).map(o => ({code: o.code, name: titleCase(o.name)}))};
    // "Mumbai Central"-style phrases fall back to the city when IRCTC has no closer match.
    const partial = CITIES.find(c => c.aliases.some(a => (' ' + key + ' ').includes(' ' + a + ' ')));
    if (partial) return {pick: partial.stations[0], alts: partial.stations.slice(1)};
    const partialState = STATES.find(s => s.aliases.some(a => (' ' + key + ' ').includes(' ' + a + ' ')));
    if (partialState) return {state: partialState.name, choices: partialState.stations};
    return {error: L('I could not find a station called "' + q + '". Say the nearest big city, or spell the station code, like S B C.',
      '"' + q + '" नाम का स्टेशन नहीं मिला। पास का बड़ा शहर बताइए या स्टेशन कोड बोलिए, जैसे S B C।')};
  }

  async function setDate(date) {
    const el = document.getElementById('jDate')?.matches('input') ? document.getElementById('jDate') : document.querySelector('#jDate input');
    if (!el) throw Error(L('I cannot see the date box on this page.', 'तारीख का बॉक्स नहीं दिख रहा।'));
    const want = [String(date.getDate()).padStart(2, '0'), String(date.getMonth() + 1).padStart(2, '0'), date.getFullYear()].join('/');
    if (el.value === want) return want;
    const tooFar = L('IRCTC opens bookings about 60 days ahead, so ' + describeDate(date) + ' is not available yet. Please choose a nearer date.',
      describeDate(date) + ' की बुकिंग अभी उपलब्ध नहीं है। IRCTC लगभग 60 दिन पहले तक ही बुकिंग खोलता है। पास की तारीख चुनें।');
    if (date < today()) throw Error(L('That date has already passed. Please choose today or a later date.', 'वह तारीख बीत चुकी है। आज या बाद की तारीख चुनें।'));
    if (date > addDays(today(), 62)) throw Error(tooFar);
    await closeCalendar(el);
    el.click();
    el.focus();
    let cal;
    for (let i = 0; i < 10 && !cal; i++) { await wait(100); cal = visible('.ui-datepicker,.p-datepicker'); }
    if (!cal) throw Error(L('The calendar did not open. Please pick the date on the page.', 'कैलेंडर नहीं खुला। पेज पर तारीख चुनें।'));
    for (let i = 0; i < 24; i++) {
      const month = monthIndex(cal.querySelector('.ui-datepicker-month,.p-datepicker-month')?.textContent.trim() || '');
      const year = +cal.querySelector('.ui-datepicker-year,.p-datepicker-year')?.textContent.trim();
      const diff = (date.getFullYear() - year) * 12 + (date.getMonth() - month);
      if (!diff) break;
      const arrow = cal.querySelector(diff > 0 ? '.ui-datepicker-next,.p-datepicker-next' : '.ui-datepicker-prev,.p-datepicker-prev');
      if (!arrow || arrow.matches('.ui-state-disabled,.p-disabled,[disabled]')) { await closeCalendar(el); throw Error(tooFar); }
      arrow.click();
      await wait(180);
    }
    const cell = [...cal.querySelectorAll('td:not(.ui-datepicker-other-month):not(.p-datepicker-other-month)')]
      .find(td => td.textContent.trim() === String(date.getDate()));
    const link = cell?.querySelector('a:not(.ui-state-disabled),span:not(.ui-state-disabled):not(.p-disabled)');
    if (!link || cell.querySelector('.ui-state-disabled,.p-disabled')) { await closeCalendar(el); throw Error(tooFar); }
    link.click();
    await wait(300);
    await closeCalendar(el);
    if (el.value !== want) throw Error(L('The date did not stay on the form. Please pick it on the calendar.', 'तारीख फ़ॉर्म में नहीं रुकी। कैलेंडर से चुनें।'));
    return want;
  }
  // PrimeNG ignores the first outside click after a click inside the calendar, so repeat until it closes.
  async function closeCalendar(el) {
    el.blur();
    for (let i = 0; i < 6 && visible('.ui-datepicker,.p-datepicker'); i++) {
      document.body.click();
      await wait(200);
    }
  }

  async function chooseDropdown(id, test, spoken) {
    const host = document.getElementById(id);
    if (!host) throw Error(L('I cannot see the ' + spoken + ' list on this page.', spoken + ' की सूची नहीं दिख रही।'));
    const label = () => host.querySelector('.ui-dropdown-label,.p-dropdown-label')?.textContent.trim() || '';
    if (test(label())) return label();
    const items = () => [...host.querySelectorAll('li[role=option]')];
    if (!items().length) { host.querySelector('.ui-dropdown,.p-dropdown')?.click(); await wait(350); }
    const item = items().find(li => test(li.textContent.trim()));
    if (!item) {
      document.body.click();
      throw Error(L('That ' + spoken + ' is not offered on this page.', 'यह ' + spoken + ' इस पेज पर उपलब्ध नहीं है।'));
    }
    item.click();
    await wait(250);
    for (let i = 0; i < 3 && items().some(shown); i++) { document.body.click(); await wait(150); }
    if (!test(label())) throw Error(L('IRCTC did not keep that ' + spoken + '. Please try again.', spoken + ' नहीं चुना जा सका। फिर कोशिश करें।'));
    return label();
  }

  // The first visit shows a "choose your language" alert that blocks the form.
  function dismissWelcome() {
    const want = lang === 'hi' ? 'हिंदी' : 'English';
    const button = [...document.querySelectorAll('.ui-dialog button,p-dialog button,.p-dialog button')]
      .find(b => shown(b) && b.textContent.trim() === want);
    button?.click();
  }
  function pageMessage() {
    const boxes = [...document.querySelectorAll('.ui-dialog,.p-dialog,.ui-toast-message,.p-toast-message')].filter(shown);
    return boxes.map(b => b.innerText.replace(/\s+/g, ' ').replace(/^(Alert|Error|Warning)\s*/i, '').replace(/\s*(OK|Close)$/i, '').trim())
      .find(text => text.length > 6 && !/welcome to irctc/i.test(text)) || '';
  }

  async function searchTrains() {
    dismissWelcome();
    const button = visible('button.search_btn.train_Search') ||
      [...document.querySelectorAll('button')].find(b => shown(b) && /^\s*search(\s+trains?)?\s*$/i.test(b.textContent));
    if (!button) throw Error(L('I cannot find the Search Trains button.', 'सर्च ट्रेन्स बटन नहीं मिला।'));
    const before = (document.body.innerText.match(/\d+\s+Results?\s+for[^\n]*/i) || [''])[0];
    button.click();
    for (let i = 0; i < 50; i++) {
      await wait(300);
      const message = pageMessage();
      if (message) return {say: L('IRCTC says: ', 'IRCTC का संदेश: ') + message, ok: false};
      const line = (document.body.innerText.match(/\d+\s+Results?\s+for[^\n]*/i) || [''])[0];
      if (line && line !== before) return {say: summarise(line), ok: true};
    }
    return {say: L('Search submitted. The results should appear on the page shortly.', 'खोज भेज दी गई है। परिणाम जल्द ही पेज पर दिखेंगे।'), ok: true};
  }
  function summarise(line) {
    const count = +line.match(/\d+/)[0];
    const trains = [...document.querySelectorAll('app-train-avl-enq')].slice(0, 3).map(card => {
      const lines = card.innerText.split('\n').map(s => s.trim()).filter(Boolean);
      const name = lines.find(s => /\(\d{4,5}\)/.test(s)) || lines[0] || '';
      const times = lines.filter(s => /^\d{2}:\d{2}\s*\|/.test(s)).map(s => s.slice(0, 5));
      return titleCase(name.replace(/\s*\((\d+)\)/, ' $1')) + (times.length ? L(', leaves ' + times[0] + (times[1] ? ', arrives ' + times[1] : ''), ', ' + times[0] + ' बजे चलती है') : '');
    });
    if (!count) return L('No trains were found for this search. Try another date or station.', 'इस खोज के लिए कोई ट्रेन नहीं मिली। दूसरी तारीख या स्टेशन आज़माएँ।');
    return L('Found ' + count + (count === 1 ? ' train. ' : ' trains. ') + trains.join('. ') + '.',
      count + ' ट्रेन मिलीं। ' + trains.join('। ') + '।');
  }

  // ───────────────────────── Conversation state ─────────────────────────
  const ORDER = ['from', 'to', 'date', 'cls', 'quota'];
  const LABELS = {from: ['From', 'कहाँ से'], to: ['To', 'कहाँ तक'], date: ['Date', 'तारीख'], cls: ['Class', 'श्रेणी'], quota: ['Quota', 'कोटा']};
  const state = {done: {}, shown: {}, alts: {}, pending: null, busy: false, finished: false, last: null};
  const current = () => ORDER.find(k => !state.done[k]);
  const label = slot => L(...LABELS[slot]);
  function question(slot) {
    return {
      from: L('Where are you travelling from? Say a city or station, like Bangalore.', 'आप कहाँ से यात्रा करेंगे? शहर या स्टेशन का नाम बताइए, जैसे बेंगलुरु।'),
      to: L('Where are you going?', 'आप कहाँ जाना चाहते हैं?'),
      date: L('Which date? Say tomorrow, or a date like 5 December.', 'किस दिन? कल बोलिए, या कोई तारीख जैसे 5 दिसंबर।'),
      cls: L('Which class? For example AC first class, AC 3 tier or sleeper. Or say any class.', 'कौन सी श्रेणी? जैसे एसी फर्स्ट क्लास, एसी थ्री टियर या स्लीपर। या कहिए कोई भी।'),
      quota: L('Which quota? General, ladies, tatkal or senior citizen.', 'कौन सा कोटा? जनरल, लेडीज़, तत्काल या सीनियर सिटीजन।'),
    }[slot];
  }
  const describeDate = d => d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN',
    {weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() && {year: 'numeric'})});
  const choiceList = list => list.slice(0, 5).map((c, i) => (i + 1) + ', ' + c.name).join('; ');

  function pageValue(slot) {
    if (slot === 'from' || slot === 'to') return inputFor(slot)?.value.trim() || '';
    if (slot === 'date') return document.querySelector('#jDate input,input#jDate')?.value || '';
    const host = document.getElementById(slot === 'cls' ? 'journeyClass' : 'journeyQuota');
    return host?.querySelector('.ui-dropdown-label,.p-dropdown-label')?.textContent.trim() || '';
  }

  function pickChoice(text, choices) {
    const t = flat(prepare(text));
    const ordinals = [['first', '1', 'one', 'pehla', 'pahla', 'पहला', 'ಮೊದಲ', '1st'], ['second', '2', 'two', 'dusra', 'doosra', 'दूसरा', '2nd'],
      ['third', '3', 'three', 'teesra', 'tisra', 'तीसरा', '3rd'], ['fourth', '4', 'four', 'chautha', 'चौथा', '4th'], ['fifth', '5', 'five', 'paanchva', '5th']];
    const said = words(t);
    const byCode = choices.find(c => said.includes(c.code.toLowerCase()) || squash(t) === c.code.toLowerCase());
    if (byCode) return byCode;
    const byName = choices.filter(c => bare(c.name).includes(bare(t)) || bare(t).includes(bare(c.name)) ||
      CITIES.some(city => city.aliases.includes(t) && city.stations[0].code === c.code));
    if (byName.length === 1) return byName[0];
    const index = ordinals.findIndex(list => list.some(w => said.includes(w)));
    if (index >= 0 && index < choices.length && said.length <= 4) return choices[index];
    return null;
  }

  async function fillStation(slot, phrase) {
    const result = await resolvePlace(slot, phrase);
    if (result.error) return {say: result.error, failed: true};
    if (result.choices) {
      state.pending = {slot, choices: result.choices};
      const intro = result.state
        ? L(result.state + ' is a state, not a station. Which station in ' + result.state + '? ', result.state + ' एक राज्य है, स्टेशन नहीं। ' + result.state + ' में कौन सा स्टेशन? ')
        : L('I found several stations. Which one? ', 'कई स्टेशन मिले। कौन सा? ');
      return {say: intro + choiceList(result.choices) + '.', choices: result.choices, waiting: true};
    }
    return commitStation(slot, result.pick, result.alts);
  }
  async function commitStation(slot, pick, alts = []) {
    const other = slot === 'from' ? 'to' : 'from';
    if (state.done[other] && state.shown[other]?.code === pick.code) {
      return {say: L('From and To cannot be the same station. ', 'कहाँ से और कहाँ तक एक ही स्टेशन नहीं हो सकते। ') + question(slot), failed: true};
    }
    const got = await selectStation(slot, pick.code);
    if (pick.name) got.name = pick.name;
    state.done[slot] = true;
    state.shown[slot] = got;
    state.alts[slot] = alts;
    state.pending = null;
    const more = alts.length ? L(' Other stations here: ' + alts.slice(0, 3).map(a => a.name).join(', ') + '. Say "change ' + (slot === 'from' ? 'from' : 'to') + '" to switch.',
      ' यहाँ के दूसरे स्टेशन: ' + alts.slice(0, 3).map(a => a.name).join(', ') + '।') : '';
    return {say: label(slot) + ': ' + got.name + ' (' + got.code + ').' + more};
  }

  // Fill everything the traveller said. A station that needs a choice is asked last,
  // after the date, class and quota from the same sentence have been filled.
  async function applySlots(found, notes) {
    let ask = null;
    for (const slot of ['from', 'to']) {
      if (!found[slot] || ask) continue;
      const result = await fillStation(slot, found[slot]);
      if (result.waiting) ask = result;
      else notes.push(result.say);
    }
    await applyDetails(found, notes);
    if (ask) { notes.push(ask.say); return {choices: ask.choices}; }
    return {};
  }
  async function applyDetails(found, notes) {
    if (found.dateError) notes.push(found.dateError);
    if (found.date) {
      try {
        await setDate(found.date);
        state.done.date = true;
        state.shown.date = {text: describeDate(found.date)};
        notes.push(L('Date: ', 'तारीख: ') + describeDate(found.date) + '.');
      } catch (error) { notes.push(error.message); state.done.date = false; }
    }
    if (found.cls) {
      try {
        const name = CLASS_NAMES[found.cls];
        await chooseDropdown('journeyClass', text => text.replace(/\s+/g, ' ').trim().toLowerCase() === name.toLowerCase(), L('class', 'श्रेणी'));
        state.done.cls = true;
        state.shown.cls = {text: name};
        notes.push(L('Class: ', 'श्रेणी: ') + name.replace(/\s*\(.*\)/, '') + '.');
      } catch (error) { notes.push(error.message); }
    }
    if (found.quota) {
      try {
        await chooseDropdown('journeyQuota', text => text.trim().toUpperCase() === found.quota, L('quota', 'कोटा'));
        state.done.quota = true;
        state.shown.quota = {text: titleCase(found.quota)};
        notes.push(L('Quota: ', 'कोटा: ') + titleCase(found.quota) + '.');
      } catch (error) { notes.push(error.message); }
    }
  }

  async function finish(notes) {
    notes.push(L('Searching trains now.', 'अब ट्रेनें खोज रहा हूँ।'));
    try {
      const result = await searchTrains();
      notes.push(result.say);
      state.finished = result.ok;
      return reply(notes.join(' '), {finished: result.ok});
    } catch (error) {
      notes.push(error.message);
      return reply(notes.join(' '));
    }
  }

  function reply(say, extra = {}) {
    state.last = {say, ...extra};
    return state.last;
  }

  const COMMANDS = {
    stop: rx('stop|cancel|pause|quit|exit|ruko|bas|band karo|that is all|thats all'),
    reset: rx('start over|restart|reset|clear all|new search|shuru se'),
    search: rx('search(?:\\s+trains?)?|find trains?|show(?:\\s+me)?\\s+trains?|go ahead|submit|done|proceed|khojo|dhundo'),
    keep: rx('skip|keep(?:\\s+it)?|same|no change|leave it|as it is|default|fine|ok|okay|theek hai|thik hai'),
    change: rx('change|go back|back|wrong|edit|galat|badlo'),
  };
  const SLOT_WORDS = [['from', rx('from|source|origin|boarding|starting')], ['to', rx('to|destination|going')], ['date', rx('date|day')], ['cls', rx('class')], ['quota', rx('quota')]];

  async function handle(raw) {
    if (state.busy) return null;
    state.busy = true;
    try {
      dismissWelcome();
      const text = prepare(raw);
      if (!text) return reply(question(current() || 'from'));
      const whole = key => new RegExp('^\\s*(?:please\\s+)?(?:' + COMMANDS[key].source + ')\\s*$', 'iu').test(text);
      if (whole('stop')) return reply(L('Paused. Press Start talking when you are ready.', 'रोक दिया। तैयार हों तो बोलना शुरू करें दबाइए।'), {stop: true});
      if (whole('reset')) { reset(); return reply(L('Starting over. ', 'फिर से शुरू करते हैं। ') + question('from')); }
      if (whole('search')) {
        if (!state.done.from || !state.done.to) return reply(L('I still need the stations. ', 'स्टेशन अभी बाकी हैं। ') + question(!state.done.from ? 'from' : 'to'));
        return finish([]);
      }

      // Answering a "which station?" question.
      if (state.pending) {
        const choice = pickChoice(text, state.pending.choices);
        if (choice) {
          const {slot} = state.pending;
          const result = await commitStation(slot, choice);
          return proceed([result.say]);
        }
      }

      const slot = current();
      const found = understand(raw, slot);
      const any = ['from', 'to', 'date', 'cls', 'quota'].some(k => found[k]) || found.dateError;

      if (!any) {
        // "change to", "change from", "go back", "keep it" and friends.
        if (COMMANDS.change.test(text)) {
          const target = SLOT_WORDS.find(([, p]) => p.test(text.replace(COMMANDS.change, ' ')))?.[0] || [...ORDER].reverse().find(k => state.done[k]) || 'from';
          state.done[target] = false;
          state.finished = false;
          if ((target === 'from' || target === 'to') && state.alts[target]?.length) {
            const choices = [state.shown[target], ...state.alts[target]].filter(Boolean).map(s => ({code: s.code, name: s.name}));
            state.pending = {slot: target, choices};
            return reply(L('Which station instead? ', 'कौन सा स्टेशन चाहिए? ') + choiceList(choices) + '.', {choices});
          }
          return reply(question(target));
        }
        if (state.pending) {
          // Not one of the offered stations: treat it as a new place name.
          const result = await fillStation(state.pending.slot, raw);
          return result.waiting ? reply(result.say, {choices: result.choices}) : result.failed ? reply(result.say) : proceed([result.say]);
        }
        if (slot && COMMANDS.keep.test(text)) {
          if ((slot === 'from' || slot === 'to') && !/-\s*[A-Z0-9]+(?:\s*\([^)]*\))?$/.test(pageValue(slot))) return reply(L('This box is empty. ', 'यह बॉक्स खाली है। ') + question(slot));
          state.done[slot] = true;
          state.shown[slot] = {text: pageValue(slot)};
          return proceed([L('Keeping ', 'रखा: ') + pageValue(slot) + '.']);
        }
        const help = {
          date: L("Sorry, I didn't get the date. ", 'माफ़ कीजिए, तारीख समझ नहीं आई। '),
          cls: L("Sorry, I didn't get the class. ", 'माफ़ कीजिए, श्रेणी समझ नहीं आई। '),
          quota: L("Sorry, I didn't get the quota. ", 'माफ़ कीजिए, कोटा समझ नहीं आया। '),
        }[slot] || L("Sorry, I didn't catch that. ", 'माफ़ कीजिए, समझ नहीं आया। ');
        return reply(help + question(slot || 'from'), {missed: true});
      }

      state.pending = null;
      const notes = [];
      const outcome = await applySlots(found, notes);
      if (outcome.choices) return reply(notes.join(' '), {choices: outcome.choices});
      return proceed(notes);
    } catch (error) {
      return reply(error.message || L('Something went wrong. Please try again.', 'कुछ गड़बड़ हुई। फिर कोशिश करें।'));
    } finally {
      state.busy = false;
    }
  }

  function proceed(notes) {
    const next = current();
    if (next) return reply([...notes, question(next)].join(' '));
    return finish(notes);
  }

  function reset() {
    Object.assign(state, {done: {}, shown: {}, alts: {}, pending: null, finished: false, last: null});
  }

  function snapshot() {
    const next = current();
    return ORDER.map(key => ({
      key, label: label(key), done: !!state.done[key], current: key === next,
      value: state.shown[key]?.code ? state.shown[key].name + ' (' + state.shown[key].code + ')' : state.shown[key]?.text || '',
      page: pageValue(key),
    }));
  }

  globalThis.echoRail = {
    active: () => location.hostname.endsWith('irctc.co.in') && !!inputFor('from') && !!inputFor('to'),
    setLanguage(code) { lang = String(code || 'en').toLowerCase().startsWith('hi') ? 'hi' : 'en'; },
    prompt: () => state.pending ? L('Which station? ', 'कौन सा स्टेशन? ') + choiceList(state.pending.choices) + '.' : question(current() || 'from'),
    greeting: () => L('Hi, I am ECHO. I will fill this train search for you. You can say everything at once, like: from Bangalore to Kerala tomorrow, AC first class, ladies quota. ',
      'नमस्ते, मैं ECHO हूँ। मैं ट्रेन खोज भर दूँगा। आप एक साथ भी बोल सकते हैं, जैसे: बेंगलुरु से केरल, कल, एसी फर्स्ट क्लास, लेडीज़ कोटा। ') + question(current() || 'from'),
    choices: () => state.pending?.choices || [],
    finished: () => state.finished,
    handle, reset, snapshot, dismissWelcome,
    whenReady(callback) {
      let fired = false;
      const check = () => {
        if (fired || !this.active()) return;
        fired = true;
        observer.disconnect();
        callback();
      };
      const observer = new MutationObserver(check);
      observer.observe(document.body, {childList: true, subtree: true});
      queueMicrotask(check);
    },
    // Exposed for automated checks of the language layer.
    _test: {understand, parseDate, resolvePlace, pickChoice, cleanPlace},
  };
})();
