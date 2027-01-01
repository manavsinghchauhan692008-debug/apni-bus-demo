/**
 * Apni Bus Uttarakhand — Shared Core Engine & Algorithms
 * Cross-interface real-time state sync via localStorage + BroadcastChannel
 * Implements all algorithms from the Apni Bus Uttarakhand specification.
 */

(function (global) {
  const STORAGE_KEY = "apni_bus_uttarakhand_state_v2";
  const CHANNEL_NAME = "apni_bus_uttarakhand_sync";
  const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

  // Pilot Route Graph — Haridwar ⇄ Rishikesh (5-bus Haridwar Depot pilot, 24 km)
  // The Rudraprayag hill corridor is a later scale-up, not part of this demo.
  const ROUTE_STOPS = [
    { id: "HDW", name: "Haridwar ISBT", km: 0, lat: 29.9457, lng: 78.1642, elevation: 314, network: true, haat: false },
    { id: "BHP", name: "Bhupatwala", km: 6, lat: 29.9806, lng: 78.1838, elevation: 300, network: true, haat: true },
    { id: "RAI", name: "Motichur / Raiwala (Forest Zone)", km: 14, lat: 30.0174, lng: 78.2284, elevation: 330, network: false, haat: true, slowZone: true },
    { id: "NEP", name: "Nepali Farm", km: 18, lat: 30.0428, lng: 78.2551, elevation: 340, network: true, haat: true },
    { id: "RSK", name: "Rishikesh Bus Stand", km: 24, lat: 30.1033, lng: 78.2948, elevation: 372, network: true, haat: true }
  ];

  // Vocal for Local — Pahadi Utpaad Geo-Store Catalog (SHGs along route)
  const PAHADI_PRODUCTS = [
    { id: "P1", name: "Buransh (Rhododendron) Juice 500ml", shg: "Ganga Mahila Mangal Dal", stopId: "RSK", stopName: "Rishikesh Haat", price: 180 },
    { id: "P2", name: "Organic Pahadi Rajma (1 kg)", shg: "Raiwala Gramin SHG", stopId: "RAI", stopName: "Raiwala Pahadi Haat", price: 220 },
    { id: "P3", name: "Mandua (Finger Millet) Atta 1 kg", shg: "Sapt Rishi Mahila Samuh", stopId: "BHP", stopName: "Bhupatwala Haat", price: 110 },
    { id: "P4", name: "Jhangora (Barnyard Millet) 1 kg", shg: "Garhwal Shakti SHG", stopId: "NEP", stopName: "Nepali Farm Haat", price: 140 }
  ];


  // Stop History, Cultural Importance & Local Highlights (Haridwar -> Rishikesh)
  const STOP_GUIDE = {
    HDW: {
      title: "Haridwar ISBT (Gateway to Devbhoomi)",
      history: "Prachin kal me Mayapuri aur Gangadwar ke naam se prasiddh — yahin Maa Ganga pahadon se utar kar maidan me pravesh karti hain. Char Dham Yatra ka mukhya prarambh sthal.",
      historyHi: "प्राचीन काल में मायापुरी और गंगाद्वार के नाम से प्रसिद्ध — यहीं माँ गंगा पहाड़ों से उतरकर मैदान में प्रवेश करती हैं। चार धाम यात्रा का मुख्य प्रारंभ स्थल।",
      tip: "Har Ki Pauri Ganga Aarti (shaam 6:00–7:00 PM) aur Mansa Devi Ropeway sirf 15 min door hain."
    },
    BHP: {
      title: "Bhupatwala (Haridwar's Spiritual Corridor)",
      history: "Haridwar ka shaant adhyatmik corridor — Shantikunj (Akhil Vishwa Gayatri Pariwar), Sapt Rishi Ashram (manyata hai ki yahan Ganga saat dharaon me bati) aur Bharat Mata Mandir yahin hain.",
      historyHi: "हरिद्वार का शांत आध्यात्मिक कॉरिडोर — शांतिकुंज (अखिल विश्व गायत्री परिवार), सप्त ऋषि आश्रम (मान्यता है कि यहाँ गंगा सात धाराओं में बँटी) और भारत माता मंदिर यहीं हैं।",
      tip: "Sapt Sarovar ke ghat subah sabse shaant rehte hain — Har Ki Pauri ki bheed se door."
    },
    RAI: {
      title: "Motichur / Raiwala (Rajaji Forest Stretch)",
      history: "Rajaji National Park ke Motichur aur Chilla forest range se sata hara-bhara stretch — haathi corridor ki wajah se yahan bus dheere chalti hai aur mobile network kamzor rehta hai, isliye offline mode yahin kaam aata hai.",
      historyHi: "राजाजी नेशनल पार्क के मोतीचूर और चीला वन क्षेत्र से सटा हरा-भरा हिस्सा — हाथी कॉरिडोर के कारण यहाँ बस धीरे चलती है और नेटवर्क कमज़ोर रहता है, इसलिए यहीं ऑफ़लाइन मोड काम आता है।",
      tip: "Chilla Range ki jungle safari (Nov–June) yahin se paas hai."
    },
    NEP: {
      title: "Nepali Farm (Haridwar–Rishikesh–Dehradun Crossroads)",
      history: "Haridwar, Rishikesh aur Dehradun (Jolly Grant Airport) ko jodne wala mukhya tiraha — Rishikesh se pehle ka aakhri bada junction.",
      historyHi: "हरिद्वार, ऋषिकेश और देहरादून (जॉली ग्रांट एयरपोर्ट) को जोड़ने वाला मुख्य तिराहा — ऋषिकेश से पहले का आख़िरी बड़ा जंक्शन।",
      tip: "Dehradun / Jolly Grant Airport ki taraf yahin se rasta mudta hai."
    },
    RSK: {
      title: "Rishikesh Bus Stand (Yoga Capital of the World)",
      history: "Skanda Purana me Hrishikesh (Lord Vishnu) ki tapobhoomi — 1968 me Beatles ke Maharishi Mahesh Yogi Ashram aane ke baad poori duniya me Yoga Capital bana.",
      historyHi: "स्कंद पुराण में ऋषिकेश (भगवान विष्णु) की तपोभूमि — आज विश्व की योग राजधानी और गंगा आरती (त्रिवेणी घाट) के लिए प्रसिद्ध।",
      tip: "Triveni Ghat Aarti, Ram Jhula aur Beatles Ashram bus stand se 10–15 min e-rickshaw par hain."
    }
  };

  // Curated Underrated & Hidden Gems Along the Haridwar -> Rishikesh Pilot Route
  const UNDERRATED_PLACES = [
    { name: "Sapt Rishi Ashram & Sapt Sarovar", nearStop: "Bhupatwala", dist: "1 km", vibe: "Quiet ghats where tradition says the Ganga split into seven streams — far from Har Ki Pauri crowds." },
    { name: "Chilla Range, Rajaji National Park", nearStop: "Motichur / Raiwala", dist: "7 km", vibe: "Elephant corridor, jungle safari (Nov–June) and calm Ganga canal views." },
    { name: "Chaurasi Kutia (Beatles Ashram)", nearStop: "Rishikesh", dist: "4 km", vibe: "Historic meditation domes at the Rajaji forest edge, made famous by the Beatles in 1968." },
    { name: "Neer Garh Waterfall", nearStop: "Rishikesh", dist: "7 km", vibe: "Short hill walk to natural pools — best in the morning." },
    { name: "Vashishta Gufa & Phool Chatti Beach", nearStop: "Beyond Rishikesh (outside the pilot route)", dist: "22 km from Rishikesh", vibe: "Serene ancient meditation cave & peaceful white-sand Ganga bank." }
  ];


  // Interstate Destinations (Outside UK Intrastate Pilot — Honest Handoff Lookup)
  const INTERSTATE_DESTINATIONS = {
    varanasi: { city: "Varanasi (Banaras)", state: "UP", hub: "Bareilly / Moradabad / Delhi ISBT", bay: "Haridwar ISBT Interstate Bay 1", note: "No direct intrastate pilot bus. Leg 1: UTC to Bareilly/Delhi ISBT, then leg 2: UPSRTC / ONDC Mobility." },
    banaras:  { city: "Varanasi (Banaras)", state: "UP", hub: "Bareilly / Moradabad / Delhi ISBT", bay: "Haridwar ISBT Interstate Bay 1", note: "No direct intrastate pilot bus. Leg 1: UTC to Bareilly/Delhi ISBT, then leg 2: UPSRTC / ONDC Mobility." },
    kashi:    { city: "Varanasi (Banaras)", state: "UP", hub: "Bareilly / Moradabad / Delhi ISBT", bay: "Haridwar ISBT Interstate Bay 1", note: "No direct intrastate pilot bus. Leg 1: UTC to Bareilly/Delhi ISBT, then leg 2: UPSRTC / ONDC Mobility." },
    delhi:    { city: "Delhi ISBT (Anand Vihar / Kashmere Gate)", state: "DL", hub: "Direct UTC Interstate Permit Corridor (Phase-2)", bay: "Haridwar ISBT Interstate Bay 2", note: "Reciprocal UK–UP–DL interstate tariff & toll applies. Available on official UTC Interstate counter/portal." },
    lucknow:  { city: "Lucknow (Alambagh / Kaiserbagh)", state: "UP", hub: "Bareilly / Moradabad Junction", bay: "Haridwar ISBT Interstate Bay 1", note: "Interstate UK–UP reciprocal permit route. Book via UTC Interstate counter or Phase-2 ONDC handoff." },
    bareilly: { city: "Bareilly", state: "UP", hub: "Najibabad / Moradabad Border", bay: "Haridwar ISBT Interstate Bay 1", note: "Interstate UK–UP border route. Check UTC Interstate Bay 1 at Haridwar ISBT." },
    chandigarh: { city: "Chandigarh ISBT-43", state: "CH", hub: "Roorkee / Saharanpur / Ambala", bay: "Haridwar ISBT Interstate Bay 3", note: "Interstate UK–UP–HR–CH reciprocal permit corridor. Book via UTC Interstate counter/portal." }
  };

  // Turns a saved status such as ON_ROUTE into words for the screen
  function statusText(v) {
    if (v === "DEPOT_IDLE") return "At depot";
    const t = String(v || "").replace(/_/g, " ").toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  // Strip characters that could inject HTML when user-typed text is shown on the other screens
  function clean(v, max = 160) {
    return String(v == null ? "" : v).replace(/[<>"`]/g, "").slice(0, max);
  }

  // Fare matrix (approx ₹2.1/km hill fare)
  function calculateFare(fromId, toId) {
    const a = ROUTE_STOPS.find(s => s.id === fromId);
    const b = ROUTE_STOPS.find(s => s.id === toId);
    if (!a || !b) return 75;
    const dist = Math.abs(b.km - a.km);
    return Math.max(25, Math.round(dist * 2.1));
  }

  // Haversine distance in km
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // ETA from the distance left and the speed, with extra time on slow stretches
  function calculateDynamicETA(currentKm, targetKm, currentSpeedKmh, isHillZone) {
    const remKm = Math.max(0, targetKm - currentKm);
    if (remKm === 0) return { remKm: 0, etaMin: 0 };
    const effectiveSpeed = Math.max(18, currentSpeedKmh || (isHillZone ? 32 : 48));
    const terrainFactor = isHillZone ? 1.22 : 1.0;
    const etaMin = Math.round((remKm / effectiveSpeed) * 60 * terrainFactor);
    return { remKm: Number(remKm.toFixed(1)), etaMin };
  }

  // Carbon Credit Treasury Algorithm
  // Private car ~ 0.192 kg CO2/p-km; Public bus ~ 0.027 kg CO2/p-km -> Net saved = 0.165 kg/p-km
  function computeCarbonMetrics(totalPassengerKm) {
    const co2SavedKg = totalPassengerKm * 0.165;
    const tonnesCO2 = co2SavedKg / 1000;
    const creditValueINR = Math.round(tonnesCO2 * 1250); // ~₹1,250 per verified carbon credit tonne
    return {
      co2SavedKg: Number(co2SavedKg.toFixed(1)),
      tonnesCO2: Number(tonnesCO2.toFixed(3)),
      creditValueINR
    };
  }

  // Draws a QR-like picture for the demo. It is not a real QR code and cannot be scanned.
  function renderQRSVG(payload, size = 128) {
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const cells = 15;
    const cellSize = Math.floor(size / cells);
    let rects = "";
    const isFinder = (r, c) =>
      (r < 4 && c < 4) || (r < 4 && c >= cells - 4) || (r >= cells - 4 && c < 4);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        let on = false;
        if (isFinder(r, c)) {
          const lr = r >= cells - 4 ? r - (cells - 4) : r;
          const lc = c >= cells - 4 ? c - (cells - 4) : c;
          on = lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2);
        } else {
          const bit = ((hash >>> ((r * cells + c) % 31)) ^ (r * 7 + c * 13 + payload.length)) & 1;
          on = bit === 1;
        }
        if (on) {
          rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#0f172a"/>`;
        }
      }
    }
    return `<svg width="${cellSize * cells}" height="${cellSize * cells}" viewBox="0 0 ${cellSize * cells} ${cellSize * cells}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#ffffff"/>${rects}</svg>`;
  }

  // Sample times and dates are counted from now, so the demo never looks out of date
  function minutesAgo(min) {
    return new Date(Date.now() - min * 60000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }
  function daysAhead(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  }

  // Each bus has its own seats, tickets and cash. These are the parts that change with the bus.
  const BOOK_KEYS = ["seats", "tickets", "cashHandover", "crowdLevel", "physicalPasses", "luggageTickets", "voidAudit",
    "bagTags", "offlineMeshQueue", "holdDoorUntil", "holdDoorName", "breakdownActive"];

  // rows: [seat, passenger, F or M, from, to, mode, PIN]
  function makeBook(busNo, conductor, firstId, cash, upi, rows) {
    const seats = [];
    for (let i = 1; i <= 20; i++) {
      const row = rows.find(x => x[0] === i);
      seats.push({
        num: i,
        isPink: i <= 4, // Seats 1-4 reserved for Mahila & Divyang
        status: row ? "booked" : "available",
        passengerName: row ? row[1] : null,
        gender: row ? (row[2] === "F" ? "Female" : "Male") : null,
        holdUntil: null,
        violation: false
      });
    }
    return {
      seats,
      tickets: rows.map(([seat, passenger, g, from, to, mode, pin], i) => ({
        id: "TKT-" + (firstId + rows.length - 1 - i),
        busNo,
        passenger,
        gender: g === "F" ? "Female" : "Male",
        seat,
        from,
        to,
        fare: calculateFare(from, to),
        mode,
        yatraReg: pin === "4821" ? "UK-CD-4412" : "",
        yatraVerified: pin === "4821",
        dbtScheme: null,
        backupPin: pin,
        verifiedByConductor: true,
        createdAt: minutesAgo(16 + i * 2)
      })),
      cashHandover: {
        busNo,
        conductor,
        cashCollected: cash,
        upiCollected: upi,
        dbtSubsidyTotal: 195,
        qrGenerated: false,
        qrToken: null,
        settled: false,
        receiptId: null,
        settledAt: null
      },
      crowdLevel: rows.length ? "HALF" : "EMPTY",
      physicalPasses: [],
      luggageTickets: [],
      voidAudit: [],
      bagTags: [],
      offlineMeshQueue: [],
      holdDoorUntil: null,
      holdDoorName: "",
      breakdownActive: false
    };
  }

  function createInitialState() {
    const book = makeBook("UK-08-PA-1234", "Mahesh Joshi", 9011, 5430, 3120, [
      [2, "Sunita Devi", "F", "HDW", "RSK", "UPI", "4821"],
      [7, "Ramesh Rawat", "M", "BHP", "RSK", "CASH", "7394"],
      [11, "Amit Bisht", "M", "HDW", "RSK", "UPI", "2650"],
      [5, "Pooja Semwal", "F", "HDW", "NEP", "CASH", "9073"],
      [6, "Kiran Semwal", "F", "HDW", "NEP", "CASH", "3318"],
      [9, "Deepak Rana", "M", "HDW", "RSK", "UPI", "6142"],
      [12, "Manoj Thapa", "M", "HDW", "RSK", "CASH", "5587"],
      [14, "Geeta Pant", "F", "HDW", "RSK", "UPI", "8206"],
      [15, "Harsh Pant", "M", "HDW", "RSK", "UPI", "1479"],
      [18, "Mohan Bhatt", "M", "BHP", "RSK", "CASH", "7025"]
    ]);
    const books = {
      "UK-07-PA-4590": makeBook("UK-07-PA-4590", "Deepak Nautiyal", 9111, 4860, 3940, [
        [3, "Rekha Joshi", "F", "HDW", "RSK", "UPI", "3904"],
        [5, "Sanjay Kothari", "M", "HDW", "RSK", "CASH", "8261"],
        [6, "Nisha Kothari", "F", "HDW", "RSK", "CASH", "4417"],
        [8, "Vivek Dobhal", "M", "BHP", "RSK", "UPI", "5039"],
        [10, "Asha Uniyal", "F", "HDW", "RSK", "UPI", "2786"],
        [13, "Rohit Saini", "M", "RAI", "RSK", "CASH", "9350"],
        [16, "Lata Gusain", "F", "BHP", "RSK", "UPI", "6612"],
        [17, "Naveen Gusain", "M", "BHP", "RSK", "UPI", "1845"],
        [20, "Bharat Panwar", "M", "NEP", "RSK", "CASH", "7793"]
      ]),
      "UK-08-PA-9102": makeBook("UK-08-PA-9102", "Ramesh Dobhal", 9211, 3720, 2980, [
        [4, "Usha Rawat", "F", "HDW", "RSK", "CASH", "2094"],
        [7, "Prakash Mehra", "M", "HDW", "NEP", "UPI", "6358"],
        [9, "Kavya Mehra", "F", "HDW", "NEP", "UPI", "8841"],
        [11, "Sunil Tamta", "M", "BHP", "RSK", "CASH", "3127"],
        [12, "Anil Chamoli", "M", "HDW", "RSK", "UPI", "5570"],
        [15, "Meena Bora", "F", "HDW", "RSK", "CASH", "4906"],
        [16, "Tarun Bora", "M", "HDW", "RSK", "CASH", "7263"],
        [19, "Gopal Nautiyal", "M", "BHP", "RSK", "UPI", "9418"]
      ]),
      "UK-08-PA-7781": makeBook("UK-08-PA-7781", "Vikas Gusain", 9311, 0, 0, []),
      "UK-08-PA-8820": makeBook("UK-08-PA-8820", "Nitin Semwal", 9411, 0, 0, [])
    };

    return {
      updatedAt: Date.now(),
      phase2Mode: false,
      activeBusIndex: 0,
      eveningQueue: { HDW: 14, BHP: 8 },
      dpdpStats: { optouts: 1, deleteReqs: 0, retentionDays: 90 },
      ...book,
      books,
      fleet: [
        {
          busNo: "UK-08-PA-1234",
          route: "Haridwar to Rishikesh",
          driver: "Rajendra Negi",
          conductor: "Mahesh Joshi",
          currentStopIndex: 1, // Bhupatwala
          currentKm: 8,
          speedKmh: 44,
          status: "ON_ROUTE", // ON_ROUTE | DEPOT_IDLE | ELECTION_DUTY | RESCUE_MODE | CRASH_ALERT
          safaiVerified: true,
          safaiScore: 92,
          tripStarted: true,
          networkOnline: true,
          deadZoneMinutes: 0,
          gForce: 1.0,
          tiltDeg: 2,
          rtoDocs: {
            rc: { valid: true, expiry: daysAhead(1637) },
            fitness: { valid: true, expiry: daysAhead(152) },
            puc: { valid: true, expiry: daysAhead(74) },
            insurance: { valid: true, expiry: daysAhead(217) }
          }
        },
        {
          busNo: "UK-07-PA-4590",
          route: "Haridwar to Rishikesh",
          driver: "Suresh Panwar",
          conductor: "Deepak Nautiyal",
          currentStopIndex: 3,
          currentKm: 19,
          speedKmh: 50,
          status: "ON_ROUTE",
          safaiVerified: true,
          safaiScore: 94,
          tripStarted: true,
          networkOnline: true,
          deadZoneMinutes: 0,
          gForce: 1.0,
          tiltDeg: 1,
          rtoDocs: {
            rc: { valid: true, expiry: daysAhead(1449) },
            fitness: { valid: true, expiry: daysAhead(113) },
            puc: { valid: true, expiry: daysAhead(89) },
            insurance: { valid: true, expiry: daysAhead(275) }
          }
        },
        {
          busNo: "UK-08-PA-7781",
          route: "Haridwar Depot (Standby)",
          driver: "Harish Rana",
          conductor: "Vikas Gusain",
          currentStopIndex: 0,
          currentKm: 0,
          speedKmh: 0,
          status: "DEPOT_IDLE",
          safaiVerified: true,
          safaiScore: 91,
          tripStarted: false,
          networkOnline: true,
          deadZoneMinutes: 0,
          gForce: 1.0,
          tiltDeg: 0,
          rtoDocs: {
            rc: { valid: true, expiry: daysAhead(1525) },
            fitness: { valid: true, expiry: daysAhead(175) },
            puc: { valid: true, expiry: daysAhead(136) },
            insurance: { valid: true, expiry: daysAhead(296) }
          }
        },
        {
          busNo: "UK-08-PA-8820",
          route: "Haridwar Depot (Standby)",
          driver: "Pankaj Bhandari",
          conductor: "Nitin Semwal",
          currentStopIndex: 0,
          currentKm: 0,
          speedKmh: 0,
          status: "DEPOT_IDLE",
          safaiVerified: true,
          safaiScore: 89,
          tripStarted: false,
          networkOnline: true,
          deadZoneMinutes: 0,
          gForce: 1.0,
          tiltDeg: 0,
          rtoDocs: {
            rc: { valid: true, expiry: daysAhead(1336) },
            fitness: { valid: true, expiry: daysAhead(225) },
            puc: { valid: true, expiry: daysAhead(125) },
            insurance: { valid: true, expiry: daysAhead(243) }
          }
        },
        {
          busNo: "UK-08-PA-9102",
          route: "Haridwar to Rishikesh",
          driver: "Dinesh Kandari",
          conductor: "Ramesh Dobhal",
          currentStopIndex: 2,
          currentKm: 14,
          speedKmh: 34,
          status: "ON_ROUTE",
          safaiVerified: true,
          safaiScore: 93,
          tripStarted: true,
          networkOnline: false,
          deadZoneMinutes: 4,
          gForce: 1.0,
          tiltDeg: 3,
          rtoDocs: {
            rc: { valid: true, expiry: daysAhead(1726) },
            fitness: { valid: true, expiry: daysAhead(100) },
            puc: { valid: true, expiry: daysAhead(180) },
            insurance: { valid: true, expiry: daysAhead(318) }
          }
        }
      ],
      dbtLedger: [
        { id: "DBT-101", passenger: "Kavita Chauhan", scheme: "Kanya Vidya Yojana", ministry: "Education Dept UK", amount: 75, cardId: "KV-UK-8821", time: minutesAgo(31), status: "TRANSFERRED" },
        { id: "DBT-102", passenger: "Mohan Lal (AIIMS Rishikesh)", scheme: "Ayushman Bharat", ministry: "Health Ministry UK", amount: 120, cardId: "AB-PMJAY-4490", time: minutesAgo(16), status: "TRANSFERRED" }
      ],
      pahadiOrders: [
        { id: "ORD-301", item: "Buransh Juice 500ml", shg: "Ganga Mahila Mangal Dal", stopName: "Rishikesh Haat", seat: 2, passenger: "Sunita Devi", price: 180, status: "PENDING_DELIVERY" }
      ],
      sdrfAlerts: [],
      daggamarReports: [],
      amberAlerts: [],
      haltRequests: [
        { id: "HLT-01", village: "Raiwala Gram Panchayat", sarpanch: "Pradhan Balbir Singh", passengers: 12, stopId: "RAI", status: "ACTIVE", time: minutesAgo(20) }
      ],
      dutyRoster: [
        { crew: "Rajendra Negi (Driver)", tomorrowBus: "UK-08-PA-1234", route: "Haridwar to Rishikesh", shift: "06:00 AM", status: "ASSIGNED" },
        { crew: "Mahesh Joshi (Conductor)", tomorrowBus: "UK-08-PA-1234", route: "Haridwar to Rishikesh", shift: "06:00 AM", status: "ASSIGNED" }
      ],
      leaveRequests: [],
      disasterMode: {
        active: false,
        zone: "Haridwar–Rishikesh Ganga corridor (flood alert)",
        activatedBy: null,
        activatedAt: null
      },
      electionMode: {
        active: false,
        busesRequisitioned: 0,
        destination: "Haridwar Police Line",
        authorizedBy: null,
        activatedAt: null
      },
      whatsappAlerts: [
        { id: "WA-1", time: minutesAgo(11), text: "Apni Bus UK-08-PA-1234 Haridwar ISBT se Rishikesh ke liye nikal chuki hai. Agla stop Bhupatwala." }
      ],
      totalPassengerKm: 48200 // Across Haridwar depot today for Carbon Credit Treasury
    };
  }

  // Sample data from an earlier day is dropped, so a visitor who returns starts fresh
  try {
    localStorage.removeItem("apni_bus_uttarakhand_state_v1");
    const old = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (old && Date.now() - old.updatedAt > 12 * 3600000) localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}

  let lastKnownUpdatedAt = 0;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = createInitialState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
        lastKnownUpdatedAt = init.updatedAt;
        return init;
      }
      const parsed = JSON.parse(raw);
      if (parsed && parsed.updatedAt) lastKnownUpdatedAt = parsed.updatedAt;
      return parsed;
    } catch (e) {
      return createInitialState();
    }
  }

  function saveState(state, reason = "update") {
    state.updatedAt = Date.now();
    lastKnownUpdatedAt = state.updatedAt;
    // Free seats whose 5-minute hold has ended
    const now = Date.now();
    state.seats.forEach(s => {
      if (s.status === "held" && s.holdUntil && s.holdUntil < now) {
        s.status = "available";
        s.holdUntil = null;
      }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (channel) {
      channel.postMessage({ type: "STATE_UPDATED", reason, updatedAt: state.updatedAt });
    }
    window.dispatchEvent(new CustomEvent("apnibus:update", { detail: { state, reason } }));
    if (reason !== "cloud_pull") {
      const activeBus = getActiveBus(state);
      const deferOffline = (reason === "conductor_ticket" || reason === "mesh_sos") && activeBus && !activeBus.networkOnline;
      if (!deferOffline) scheduleCloudPush(reason);
    }
  }

  function togglePhase2Mode(forceVal) {
    const state = loadState();
    state.phase2Mode = typeof forceVal === "boolean" ? forceVal : !state.phase2Mode;
    saveState(state, "phase2_toggle");
    return state.phase2Mode;
  }

  function getActiveBus(state) {
    const st = state || loadState();
    const idx = Number(st.activeBusIndex || 0);
    return (st.fleet && st.fleet[idx]) || (st.fleet && st.fleet[0]);
  }

  function setActiveBus(busNo) {
    const state = loadState();
    const idx = (state.fleet || []).findIndex(b => b.busNo === busNo);
    if (idx >= 0) {
      const from = getActiveBus(state).busNo;
      if (from !== busNo && state.books && state.books[busNo]) {
        // Put away this bus's seats, tickets and cash, and bring out the other bus's
        const mine = {};
        BOOK_KEYS.forEach(k => { mine[k] = state[k]; });
        Object.assign(state, state.books[busNo]);
        delete state.books[busNo];
        state.books[from] = mine;
      }
      state.activeBusIndex = idx;
      saveState(state, "bus_switched");
      return state.fleet[idx];
    }
    return getActiveBus(state);
  }

  function playTone(kind = "beep") {
    try {
      const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;
      const tone = (freq, start, dur, type = "sine", gainVal = 0.08) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(gainVal, now + start);
        g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur);
      };
      if (kind === "chime") {
        tone(660, 0, 0.12, "triangle", 0.09);
        tone(880, 0.11, 0.18, "triangle", 0.09);
      } else if (kind === "alert") {
        tone(440, 0, 0.14, "sawtooth", 0.07);
        tone(360, 0.16, 0.18, "sawtooth", 0.07);
      } else {
        tone(980, 0, 0.09, "sine", 0.07);
      }
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 600);
    } catch (e) {}
  }

  function resetState() {
    const init = createInitialState();
    saveState(init, "reset");
    return init;
  }

  function nowTime() {
    return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }

  // Listen for cross-tab updates + lightweight localStorage fallback for file:// iframes
  if (channel) {
    channel.onmessage = (e) => {
      const reason = (e.data && e.data.reason) || "broadcast";
      window.dispatchEvent(new CustomEvent("apnibus:update", { detail: { state: loadState(), reason } }));
    };
  }
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      window.dispatchEvent(new CustomEvent("apnibus:update", { detail: { state: loadState(), reason: "storage" } }));
    }
  });
  if (typeof window !== "undefined") {
    setInterval(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.updatedAt && parsed.updatedAt !== lastKnownUpdatedAt) {
          lastKnownUpdatedAt = parsed.updatedAt;
          window.dispatchEvent(new CustomEvent("apnibus:update", { detail: { state: parsed, reason: "poll" } }));
        }
      } catch (e) {}
    }, 450);
  }

  // =========================================================================
  // DOMAIN ALGORITHMS & ACTIONS
  // =========================================================================

  function releaseLocalSeatHold(seatNum) {
    const state = loadState();
    const seat = state.seats.find(s => s.num === Number(seatNum));
    if (seat && seat.status === "held") {
      seat.status = "available";
      seat.holdUntil = null;
      saveState(state, "seat_hold_released");
    }
  }

  // 1. Pink-Seat Auto-Lock + 5-Minute Seat Hold
  function holdSeat(seatNum, gender) {
    const state = loadState();
    const seat = state.seats.find(s => s.num === seatNum);
    if (!seat) return { ok: false, msg: "Seat not found." };
    if (seat.status === "booked") return { ok: false, msg: "Ye seat pehle se booked hai." };
    if (seat.isPink && gender === "Male") {
      return {
        ok: false,
        msg: "Seat 1 se 4 mahilao aur divyang yatriyon ke liye reserve hain. Koi aur seat chunein."
      };
    }
    // Release any previous holds from this flow
    state.seats.forEach(s => {
      if (s.status === "held") {
        s.status = "available";
        s.holdUntil = null;
      }
    });
    seat.status = "held";
    seat.holdUntil = Date.now() + 5 * 60 * 1000; // hold for 5 minutes
    saveState(state, "seat_hold");
    return { ok: true, msg: `Seat ${seatNum} aapke liye 5 minute hold hai.` };
  }

  // 2. Book Ticket + Char Dham Yatra e-Pass Sync + UPI Split + Carbon Update
  function bookPassengerTicket({ passenger, gender, seatNum, from, to, yatraReg, mode }) {
    passenger = clean(passenger, 60) || "Yatri";
    yatraReg = clean(yatraReg, 30);
    if (from === to) return { ok: false, msg: "From aur To stop alag-alag select karein." };
    if (!ROUTE_STOPS.some(s => s.id === to)) {
      return { ok: false, msg: "Yeh demo sirf Haridwar–Rishikesh route ke liye hai." };
    }
    const state = loadState();
    const seat = state.seats.find(s => s.num === Number(seatNum));
    if (!seat || seat.status === "booked") return { ok: false, msg: "Seat available nahi hai." };
    if (seat.isPink && gender === "Male") {
      return { ok: false, msg: "Seat 1 se 4 mahilao aur divyang yatriyon ke liye reserve hain. Koi aur seat chunein." };
    }
    const fare = calculateFare(from, to);
    const yatraVerified = Boolean(yatraReg && yatraReg.trim().length >= 5);
    const ticketId = "TKT-" + Math.floor(1000 + Math.random() * 9000);

    seat.status = "booked";
    seat.holdUntil = null;
    seat.passengerName = passenger;
    seat.gender = gender;

    const bus = getActiveBus(state);
    const ticket = {
      id: ticketId,
      busNo: bus.busNo,
      passenger,
      gender,
      seat: seat.num,
      from,
      to,
      fare,
      mode: mode || "UPI",
      yatraReg: yatraReg ? yatraReg.trim().toUpperCase() : "",
      yatraVerified,
      dbtScheme: null,
      backupPin: String(Math.floor(1000 + Math.random() * 9000)),
      verifiedByConductor: false,
      createdAt: nowTime()
    };

    state.tickets.unshift(ticket);
    if (ticket.mode === "UPI") {
      state.cashHandover.upiCollected += fare;
    } else {
      state.cashHandover.cashCollected += fare;
    }

    const fromStop = ROUTE_STOPS.find(s => s.id === from);
    const toStop = ROUTE_STOPS.find(s => s.id === to);
    const km = fromStop && toStop ? Math.abs(toStop.km - fromStop.km) : 40;
    state.totalPassengerKm += km;

    state.whatsappAlerts.unshift({
      id: "WA-" + Date.now(),
      time: nowTime(),
      text: `Ticket ${ticketId} confirm ho gaya: ${passenger}, seat ${seat.num}, ${from} se ${to}, ₹${fare} (${ticket.mode}).${yatraVerified ? " Char Dham Yatra number jud gaya hai." : ""}`
    });

    saveState(state, "ticket_booked");
    return { ok: true, ticket };
  }

  // 2b. Cancel Ticket + Release Seat + Instant Refund ID & Bank UTR
  function cancelPassengerTicket(ticketId) {
    const state = loadState();
    const tIdx = state.tickets.findIndex(x => x.id === ticketId);
    if (tIdx === -1) return { ok: false, msg: "Ticket not found." };
    const t = state.tickets[tIdx];
    if (t.verifiedByConductor) return { ok: false, msg: "Boarded ticket cancel nahi ho sakta." };
    const seat = state.seats.find(s => s.num === Number(t.seat));
    if (seat) {
      seat.status = "available";
      seat.passengerName = null;
      seat.gender = null;
      seat.violation = false;
    }
    if (t.mode === "UPI") state.cashHandover.upiCollected = Math.max(0, state.cashHandover.upiCollected - t.fare);
    else if (t.mode === "CASH") state.cashHandover.cashCollected = Math.max(0, state.cashHandover.cashCollected - t.fare);
    state.tickets.splice(tIdx, 1);
    const refundId = "RF-" + Math.floor(10000 + Math.random() * 90000);
    const utr = "UTR" + Date.now().toString().slice(-9);
    saveState(state, "ticket_cancelled");
    return { ok: true, ticket: t, refundId, utr };
  }

  // 3. Vocal for Local — Pahadi Utpaad Order
  function orderPahadiProduct(productId, passenger, seat) {
    const state = loadState();
    const p = PAHADI_PRODUCTS.find(x => x.id === productId);
    if (!p) return { ok: false, msg: "Product not found." };
    const order = {
      id: "ORD-" + Math.floor(100 + Math.random() * 900),
      item: p.name,
      shg: p.shg,
      stopName: p.stopName,
      seat: Number(seat) || 5,
      passenger: clean(passenger, 60) || "Yatri",
      price: p.price,
      status: "PENDING_DELIVERY"
    };
    state.pahadiOrders.unshift(order);
    saveState(state, "pahadi_order");
    return { ok: true, order };
  }

  // 4. Gram Panchayat Sarpanch 1-Tap Halt Request
  function addGramPanchayatHalt(village, sarpanch, passengers, stopId) {
    const state = loadState();
    state.haltRequests.unshift({
      id: "HLT-" + Math.floor(10 + Math.random() * 90),
      village: clean(village, 60),
      sarpanch: clean(sarpanch, 60),
      passengers: Number(passengers) || 5,
      stopId,
      status: "ACTIVE",
      time: nowTime()
    });
    saveState(state, "halt_request");
    return { ok: true };
  }

  // 5. Bus Safai check (simulated: the score comes from the demo button, not from a photo)
  function runAISafaiCheck(isCleanSample) {
    const state = loadState();
    const bus = getActiveBus(state);
    const score = isCleanSample ? Math.floor(89 + Math.random() * 9) : Math.floor(42 + Math.random() * 20);
    bus.safaiScore = score;
    bus.safaiVerified = score >= 85;
    saveState(state, "ai_safai");
    return { ok: bus.safaiVerified, score };
  }

  // 6. SDRF Crash & Drop Sensor ("Zero-Hour Rescue") Algorithm
  function evaluateSDRFSensor({ speedBefore, speedAfter, gForce, tiltDeg, deadZoneMinutes }) {
    const state = loadState();
    const bus = getActiveBus(state);
    bus.gForce = gForce;
    bus.tiltDeg = tiltDeg;
    bus.deadZoneMinutes = deadZoneMinutes;
    bus.speedKmh = speedAfter;

    const suddenDropCrash = (speedBefore - speedAfter >= 45 && gForce >= 3.5) || tiltDeg >= 40;
    const deadZoneTimeout = !bus.networkOnline && deadZoneMinutes >= 20;

    if (suddenDropCrash || deadZoneTimeout) {
      bus.status = "CRASH_ALERT";
      const reason = suddenDropCrash
        ? `Sudden deceleration (${speedBefore} to ${speedAfter} km/h, ${gForce}G, Tilt ${tiltDeg}°)`
        : `No-Network Zone stationary > ${deadZoneMinutes} min`;
      const sms = `${bus.busNo} Last Location: near ${(ROUTE_STOPS[bus.currentStopIndex] || ROUTE_STOPS[0]).name} - Possible Accident (${reason})`;
      const alert = {
        id: "SDRF-" + Math.floor(1000 + Math.random() * 9000),
        busNo: bus.busNo,
        time: nowTime(),
        reason,
        smsPayload: sms,
        dispatchedTo: "SDRF Uttarakhand & 108 Ambulance",
        resolved: false
      };
      state.sdrfAlerts.unshift(alert);
      saveState(state, "sdrf_crash");
      return { triggered: true, alert };
    }
    saveState(state, "sdrf_telemetry");
    return { triggered: false };
  }

  // 7. Conductor Issue Ticket + Ayushman / Kanya Vidya DBT Sync + Offline Queue
  function issueConductorTicket({ passenger, gender, from, to, paymentMode, dbtScheme, cardId }) {
    if (from === to) return { ok: false, msg: "From aur To stop alag-alag select karein." };
    passenger = clean(passenger, 60);
    cardId = clean(cardId, 30);
    const state = loadState();
    const bus = getActiveBus(state);
    const fare = calculateFare(from, to);
    const ticketId = "ETM-" + Math.floor(1000 + Math.random() * 9000);
    const isDBT = paymentMode === "DBT";

    const ticket = {
      id: ticketId,
      clientTxId: `TX-${bus.busNo}-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      busNo: bus.busNo,
      passenger: passenger || "Walk-in Yatri",
      gender: gender || "Male",
      seat: "Standing/Open",
      from,
      to,
      fare: isDBT ? 0 : fare,
      subsidyAmount: isDBT ? fare : 0,
      mode: paymentMode,
      yatraReg: "",
      yatraVerified: false,
      dbtScheme: isDBT ? dbtScheme : null,
      backupPin: String(Math.floor(1000 + Math.random() * 9000)),
      verifiedByConductor: true,
      synced: bus.networkOnline,
      createdAt: nowTime()
    };

    state.tickets.unshift(ticket);
    if (paymentMode === "CASH") state.cashHandover.cashCollected += fare;
    if (paymentMode === "UPI") state.cashHandover.upiCollected += fare;
    if (isDBT) {
      state.cashHandover.dbtSubsidyTotal += fare;
      state.dbtLedger.unshift({
        id: "DBT-" + Math.floor(200 + Math.random() * 700),
        passenger: ticket.passenger,
        scheme: dbtScheme,
        ministry: dbtScheme.includes("Ayushman") ? "Health Ministry UK" : "Education Dept UK",
        amount: fare,
        cardId: cardId || "UK-ID-VERIFIED",
        time: nowTime(),
        status: bus.networkOnline ? "TRANSFERRED" : "QUEUED_OFFLINE"
      });
    }

    if (!bus.networkOnline) {
      state.offlineMeshQueue.unshift({
        id: "SQL-" + Date.now(),
        clientTxId: ticket.clientTxId,
        type: "OFFLINE_TICKET",
        detail: `${ticketId}, ${ticket.passenger}, ${from} to ${to}, ₹${fare} ${paymentMode}`,
        time: nowTime(),
        synced: false
      });
    }

    state.totalPassengerKm += 35;
    saveState(state, "conductor_ticket");
    return { ok: true, ticket };
  }

  // Send everything that waited while the bus had no network
  function syncWaiting(state, bus) {
    const sent = state.offlineMeshQueue.filter(q => !q.synced).map(q => ({ ...q }));
    state.offlineMeshQueue.forEach(item => {
      if (item.synced) return;
      item.synced = true;
      if (item.type === "SOS_MESH") {
        state.sdrfAlerts.unshift({
          id: "MESH-" + Math.floor(100 + Math.random() * 900),
          busNo: bus.busNo,
          time: nowTime(),
          reason: "Village SOS, sent after network came back",
          smsPayload: item.detail,
          dispatchedTo: "SDRF Control Room (Auto-Uploaded at Network Zone)",
          resolved: false
        });
      }
    });
    state.dbtLedger.forEach(d => {
      if (d.status === "QUEUED_OFFLINE") d.status = "TRANSFERRED";
    });
    state.tickets.forEach(t => { t.synced = true; });
    return sent;
  }

  // Put the bus at a distance: sets the last stop and the network, and tells passengers before the forest
  function placeBus(state, bus, km) {
    const wasOnline = bus.networkOnline;
    bus.currentKm = km;
    for (let i = ROUTE_STOPS.length - 1; i >= 0; i--) {
      if (km >= ROUTE_STOPS[i].km) { bus.currentStopIndex = i; break; }
    }
    bus.networkOnline = !(km >= 12 && km <= 16);
    if (wasOnline && !bus.networkOnline) {
      state.whatsappAlerts.unshift({
        id: "WA-DEADZONE-" + Date.now(),
        time: nowTime(),
        text: "Motichur ka jungle aane wala hai, kareeb 10 minute network nahi rahega. Aapka QR ticket aur 4-digit PIN bina network ke bhi chalega."
      });
    }
    return bus.networkOnline ? syncWaiting(state, bus) : [];
  }

  function beginTrip(state, bus) {
    bus.tripStarted = true;
    bus.status = "ON_ROUTE";
    bus.speedKmh = 42;
    state.whatsappAlerts.unshift({
      id: "WA-START-" + Date.now(),
      time: nowTime(),
      text: `Apni Bus ${bus.busNo} Haridwar ISBT se Rishikesh ke liye nikal chuki hai. Agla stop Bhupatwala.`
    });
  }

  // The bus is back at Haridwar with empty seats, and needs a new cleaning check
  function closeTrip(state, bus) {
    placeBus(state, bus, 0);
    bus.tripStarted = false;
    bus.status = "DEPOT_IDLE";
    bus.speedKmh = 0;
    bus.safaiVerified = false;
    bus.safaiScore = 0;
    state.crowdLevel = "EMPTY";
    state.holdDoorUntil = null;
    state.seats.forEach(s => Object.assign(s, { status: "available", passengerName: null, gender: null, holdUntil: null, violation: false }));
  }

  function startTrip() {
    const state = loadState();
    const bus = getActiveBus(state);
    if (bus.tripStarted) return { ok: false, msg: "The trip is already running." };
    if (!bus.safaiVerified) return { ok: false, msg: "Do the cleaning check first." };
    beginTrip(state, bus);
    saveState(state, "trip_started");
    return { ok: true, bus };
  }

  function endTrip() {
    const state = loadState();
    const bus = getActiveBus(state);
    closeTrip(state, bus);
    saveState(state, "trip_ended");
    return bus;
  }

  // Move the bus 4 km. With autoStart, a bus that is standing at Haridwar starts its trip by itself.
  function moveBus(autoStart) {
    const state = loadState();
    const bus = getActiveBus(state);
    let sent = [];
    if (bus.tripStarted && bus.currentKm >= 24) {
      closeTrip(state, bus);
    } else if (!bus.tripStarted && !autoStart) {
      return { ok: false, msg: "Do the cleaning check and start the trip first." };
    } else {
      if (!bus.tripStarted) {
        bus.safaiVerified = true;
        bus.safaiScore = bus.safaiScore || 92;
        beginTrip(state, bus);
      }
      if (bus.status === "BREAKDOWN_SHIFT") {
        bus.status = "ON_ROUTE";
        state.breakdownActive = false;
      }
      sent = placeBus(state, bus, Math.min(24, bus.currentKm + 4));
      bus.speedKmh = bus.currentKm >= 24 ? 0 : bus.speedKmh || 44;
    }
    saveState(state, bus.tripStarted ? "bus_moved" : "trip_ended");
    if (sent.length) flushCloudOutbox(sent).catch(() => {});
    return { ok: true, bus };
  }

  // 8. Offline Mesh Sync (Pahadi Data-Dak-Ghar)
  function toggleNetworkMode(isOnline) {
    const state = loadState();
    const bus = getActiveBus(state);
    bus.networkOnline = isOnline;
    const toFlush = isOnline ? syncWaiting(state, bus) : [];
    const syncedCount = toFlush.length;
    saveState(state, "network_toggle");
    if (isOnline && toFlush.length) {
      flushCloudOutbox(toFlush).catch(() => {});
    }
    return { isOnline, syncedCount };
  }

  function addOfflineMeshSOS(village, pradhanName, message) {
    village = clean(village, 60);
    pradhanName = clean(pradhanName, 60);
    message = clean(message, 200);
    const state = loadState();
    const bus = getActiveBus(state);
    const entryId = "MESH-" + Math.floor(1000 + Math.random() * 9000);
    const entry = {
      id: entryId,
      clientTxId: `TX-${bus.busNo}-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      type: "SOS_MESH",
      detail: `[${village} | Pradhan ${pradhanName}] ${message}`,
      time: nowTime(),
      synced: bus.networkOnline
    };
    state.offlineMeshQueue.unshift(entry);
    if (bus.networkOnline) {
      state.sdrfAlerts.unshift({
        id: entry.id,
        busNo: bus.busNo,
        time: nowTime(),
        reason: "Village SOS",
        smsPayload: entry.detail,
        dispatchedTo: "SDRF Control Room",
        resolved: false
      });
    }
    saveState(state, "mesh_sos");
    return { ok: true, synced: entry.synced };
  }

  // 9. Daggamar (Illegal Taxi) Report — sent to RTO, who verifies and decides any challan
  function reportDaggamar(plateNo, location) {
    const state = loadState();
    const bus = getActiveBus(state);
    const reportId = "UK-RTO-" + Math.floor(10000 + Math.random() * 90000);
    const report = {
      id: reportId,
      plateNo: clean(plateNo, 20).toUpperCase(),
      location: clean(location, 80),
      reportedBy: `${bus.conductor} (${bus.busNo})`,
      fineINR: 0, // no automatic fine: the RTO verifies the report and decides
      status: "SENT_TO_RTO_FOR_VERIFICATION",
      time: nowTime()
    };
    state.daggamarReports.unshift(report);
    saveState(state, "daggamar_report");
    return { ok: true, report };
  }

  // 10. Depot Cash Settlement QR
  function generateCashQR() {
    const state = loadState();
    state.cashHandover.qrGenerated = true;
    state.cashHandover.settled = false;
    state.cashHandover.qrToken = `UTC-CASH|${state.cashHandover.busNo}|INR-${state.cashHandover.cashCollected}|${Date.now().toString().slice(-5)}`;
    saveState(state, "cash_qr");
    return state.cashHandover;
  }

  function settleCashAtDepot() {
    const state = loadState();
    state.cashHandover.settled = true;
    state.cashHandover.receiptId = "RCPT-HDW-" + Math.floor(10000 + Math.random() * 90000);
    state.cashHandover.settledAt = nowTime();
    saveState(state, "cash_settled");
    return state.cashHandover;
  }

  // 11. Amber Alert (Kumbh Khoya-Paya Radar)
  function broadcastAmberAlert(name, age, lastSeen, desc) {
    const state = loadState();
    const alert = {
      id: "AMB-" + Math.floor(100 + Math.random() * 900),
      name: clean(name, 60),
      age: clean(age, 10),
      lastSeen: clean(lastSeen, 80),
      desc: clean(desc, 200),
      status: "ACTIVE",
      foundBy: null,
      time: nowTime()
    };
    state.amberAlerts.unshift(alert);
    saveState(state, "amber_broadcast");
    return alert;
  }

  function markAmberFound(alertId, busNo, conductor) {
    const state = loadState();
    const a = state.amberAlerts.find(x => x.id === alertId);
    if (a) {
      a.status = "FOUND";
      a.foundBy = `${conductor} on ${busNo} at ${nowTime()}`;
      saveState(state, "amber_found");
    }
  }

  // 12. Chunav & Kumbh Adhigrahan Mode (DM / SSP Master Access Code)
  function triggerElectionRequisition(masterCode, count, destination) {
    if (masterCode.trim().toUpperCase() !== "UK-DM-2029") {
      return { ok: false, msg: "Invalid Master Access Code — sirf DM / SSP office ka code chalega." };
    }
    const state = loadState();
    let assigned = 0;
    state.fleet.forEach(b => {
      if (assigned < count && (b.status === "DEPOT_IDLE" || b.status === "ON_ROUTE")) {
        b.status = "ELECTION_DUTY";
        assigned++;
      }
    });
    state.electionMode = {
      active: true,
      busesRequisitioned: assigned,
      destination,
      authorizedBy: "DM / SSP Haridwar",
      activatedAt: nowTime()
    };
    state.whatsappAlerts.unshift({
      id: "WA-" + Date.now(),
      time: nowTime(),
      text: `[DEMO] DM/SSP notice: ${assigned} buses police duty (${destination}) par bheji gayi hain. Kripya doosra time check karein.`
    });
    saveState(state, "election_mode");
    return { ok: true, assigned };
  }

  // 13. Aapda Prabhandhan (State Disaster Management Master-Switch)
  function toggleDisasterMasterSwitch(activate, zone) {
    const state = loadState();
    state.disasterMode = {
      active: activate,
      zone: zone || "Haridwar–Rishikesh Ganga corridor (flood alert)",
      activatedBy: activate ? "Chief Secretary / SDMA Uttarakhand" : null,
      activatedAt: activate ? nowTime() : null
    };
    state.fleet.forEach(b => {
      if (activate && b.status === "ON_ROUTE" && b.route.includes("Rishikesh")) {
        b.status = "RESCUE_MODE";
      } else if (!activate && b.status === "RESCUE_MODE") {
        b.status = "ON_ROUTE";
      }
    });
    if (activate) {
      state.whatsappAlerts.unshift({
        id: "WA-" + Date.now(),
        time: nowTime(),
        text: `[DEMO] SDMA alert: ${state.disasterMode.zone}. Aaj ki regular trips cancel hain, buses rescue ke kaam mein lagi hain.`
      });
    }
    saveState(state, "disaster_mode");
    return state.disasterMode;
  }


  // --- Phase-1 UTC Ground-Proof Helpers ---
  function shiftBusStop(delta) {
    const state = loadState();
    const bus = getActiveBus(state);
    const nextIdx = Math.max(0, Math.min(ROUTE_STOPS.length - 1, (bus.currentStopIndex || 0) + delta));
    placeBus(state, bus, ROUTE_STOPS[nextIdx].km);
    saveState(state, "stop_override");
    return ROUTE_STOPS[nextIdx];
  }

  function issuePhysicalPass(kindLabel) {
    const state = loadState();
    state.physicalPasses = state.physicalPasses || [];
    const bus = getActiveBus(state);
    const stop = ROUTE_STOPS[bus.currentStopIndex || 0] || ROUTE_STOPS[0];
    const entry = {
      id: "PP-" + String(Date.now()).slice(-4),
      kind: clean(kindLabel),
      stop: stop.name,
      time: nowTime(),
      synced: Boolean(bus.networkOnline)
    };
    state.physicalPasses.unshift(entry);
    saveState(state, "physical_pass");
    return entry;
  }

  function issueLuggageTicket(amount, label) {
    const state = loadState();
    state.luggageTickets = state.luggageTickets || [];
    const bus = getActiveBus(state);
    const stop = ROUTE_STOPS[bus.currentStopIndex || 0] || ROUTE_STOPS[0];
    const amt = Number(amount) || 20;
    const entry = {
      id: "BG-" + String(Date.now()).slice(-4),
      label: clean(label || "Roof Bag"),
      fare: amt,
      stop: stop.name,
      time: nowTime(),
      mode: "CASH",
      synced: Boolean(bus.networkOnline)
    };
    state.luggageTickets.unshift(entry);
    if (state.cashHandover) {
      state.cashHandover.cashCollected = (state.cashHandover.cashCollected || 0) + amt;
    }
    saveState(state, "luggage_ticket");
    return entry;
  }

  function computeEPKM(state) {
    const ch = state.cashHandover || { cashCollected: 0, upiCollected: 0 };
    const cash = ch.cashCollected ?? ch.expectedCash ?? 0;
    const upi = ch.upiCollected ?? ch.digitalRevenue ?? 0;
    const totalRev = cash + upi;
    const bus = getActiveBus(state) || { currentKm: 8 };
    const runKm = Math.max(1, 192 + (bus.currentKm || 0));
    return { totalRev, runKm, epkm: (totalRev / runKm).toFixed(1) };
  }


  // --- Full Parity Helpers (Synced from gemini final) ---
  function setCrowdLevel(level) {
    const state = loadState();
    state.crowdLevel = level;
    saveState(state, "crowd_update");
    return level;
  }

  function lookupTicketByPinOrPhone(query) {
    const q = String(query || "").trim();
    if (!q) return null;
    const state = loadState();
    const tks = state.tickets || [];
    return tks.find(t => {
      if (t.voided) return false;
      const pin = String(t.backupPin || t.pin || String(t.id || "").replace(/\D/g, "").slice(-4).padStart(4, "0"));
      const last4 = String(t.phone || "3210").slice(-4);
      return q === pin || q === last4 || String(t.id || "").toLowerCase() === q.toLowerCase();
    }) || null;
  }

  function voidTicket(ticketId, reason) {
    const state = loadState();
    state.voidAudit = state.voidAudit || [];
    const tk = (state.tickets || []).find(t => t.id === ticketId && !t.voided);
    if (!tk) return null;
    tk.voided = true;
    const seat = state.seats.find(s => s.num === Number(tk.seat));
    if (seat) Object.assign(seat, { status: "available", passengerName: null, gender: null, violation: false });
    if (state.cashHandover) {
      if (tk.mode === "CASH") {
        state.cashHandover.cashCollected = Math.max(0, (state.cashHandover.cashCollected || 0) - (tk.fare || 0));
      } else if (tk.mode === "UPI") {
        state.cashHandover.upiCollected = Math.max(0, (state.cashHandover.upiCollected || 0) - (tk.fare || 0));
      }
    }
    const entry = { id: "VD-" + String(Date.now()).slice(-4), ticketId: tk.id, fare: tk.fare || 0, mode: tk.mode, reason: clean(reason || "Wrong stop"), time: nowTime(), by: "Conductor" };
    state.voidAudit.unshift(entry);
    saveState(state, "ticket_void");
    return entry;
  }

  // The backup is a bus that is standing at the depot
  function spareBusFor(busNo) {
    return busNo === "UK-08-PA-7781" ? "UK-08-PA-8820" : "UK-08-PA-7781";
  }

  function triggerBreakdownShift(reason) {
    const state = loadState();
    state.breakdownActive = true;
    const bus = getActiveBus(state);
    bus.status = "BREAKDOWN_SHIFT";
    const spare = spareBusFor(bus.busNo);
    bus.speedKmh = 0;
    const stop = ROUTE_STOPS[bus.currentStopIndex || 0] || ROUTE_STOPS[0];
    const cleanReason = clean(reason || "Engine / Tyre halt");
    state.sdrfAlerts = state.sdrfAlerts || [];
    state.sdrfAlerts.unshift({
      id: "BD-" + String(Date.now()).slice(-4),
      busNo: bus.busNo,
      type: "BREAKDOWN",
      reason: `Breakdown (${cleanReason}) near ${stop.name}`,
      smsPayload: `Breakdown: ${bus.busNo} at ${bus.currentKm} km, ${stop.name}. Backup bus ${spare} sent. Tickets stay valid.`,
      dispatchedTo: `Haridwar Depot Control + Backup Bus ${spare}`,
      time: nowTime(),
      resolved: false
    });
    state.whatsappAlerts = state.whatsappAlerts || [];
    state.whatsappAlerts.unshift({
      id: "WA-" + Date.now(),
      time: nowTime(),
      text: "Bus " + bus.busNo + " kharab ho gayi hai. Doosri bus " + spare + " aa rahi hai. Aapka ticket usmein bhi chalega."
    });
    saveState(state, "breakdown_shift");
    return true;
  }

  function requestHoldDoor(passengerName) {
    const state = loadState();
    state.holdDoorUntil = Date.now() + 120000;
    state.holdDoorName = clean(passengerName || "Paid Yatri");
    saveState(state, "hold_door");
    return state.holdDoorUntil;
  }

  function joinEveningQueue(stopId) {
    const state = loadState();
    state.eveningQueue = state.eveningQueue || { HDW: 14, BHP: 8 };
    const k = stopId || "HDW";
    state.eveningQueue[k] = (state.eveningQueue[k] || 0) + 1;
    saveState(state, "evening_queue");
    return state.eveningQueue[k];
  }

  function registerRoofBag(desc) {
    const state = loadState();
    state.bagTags = state.bagTags || [];
    const tag = { id: "#BAG-" + String(Date.now()).slice(-4), desc: clean(desc || "Roof Suitcase"), time: nowTime() };
    state.bagTags.unshift(tag);
    saveState(state, "bag_tag");
    return tag;
  }

  function speakHindi(text) {
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "hi-IN";
        u.rate = 1.0;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function buildDailyReportCSV(state) {
    const ch = state.cashHandover || { cashCollected: 0, upiCollected: 0 };
    const upi = ch.upiCollected ?? ch.digitalRevenue ?? 0;
    const cash = ch.cashCollected ?? ch.expectedCash ?? 0;
    const ep = computeEPKM(state);
    const rows = [
      ["Metric", "Value"],
      ["Corridor", "Haridwar - Rishikesh (5-Bus Pilot)"],
      ["Total Direct UPI (INR)", upi],
      ["Total Cash Waybill (INR)", cash],
      ["Live EPKM (INR/km)", ep.epkm],
      ["App Tickets Issued", (state.tickets || []).length],
      ["Physical Passes Logged", (state.physicalPasses || []).length],
      ["Luggage Tickets Logged", (state.luggageTickets || []).length],
      ["Voided Tickets (Audit)", (state.voidAudit || []).length],
      ["Evening Queue Tokens (HDW+BHP)", ((state.eveningQueue || {}).HDW || 0) + ((state.eveningQueue || {}).BHP || 0)]
    ];
    return rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
  }

  const CLOUD_CFG_KEY = "apnibus_cloud_cfg_v1";
  const YATRI_KEY_STORAGE = "apnibus_yatri_client_id_v1";
  let cloudHealthCache = { checked: false, ok: false, region: "local", storageMode: "local" };
  let cloudPushTimer = null;
  let cloudPollTimer = null;
  let lastCloudSyncedAt = 0;

  function isHttpOrigin() {
    return typeof window !== "undefined" && /^https?:$/.test(window.location.protocol);
  }

  function getYatriClientKey() {
    try {
      let id = localStorage.getItem(YATRI_KEY_STORAGE);
      if (!id) {
        id = "yatri-" + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(YATRI_KEY_STORAGE, id);
      }
      return id;
    } catch (e) {
      return "yatri-session";
    }
  }

  // GitHub Pages only serves files. There is no /api there, so cloud sync must stay off.
  function hasNoServer(endpoint) {
    return typeof window !== "undefined" &&
      /\.github\.io$/.test(window.location.hostname) &&
      !/^https?:/.test(endpoint || "/api");
  }

  function getCloudConfig() {
    try {
      const cfg = JSON.parse(localStorage.getItem(CLOUD_CFG_KEY) || "null");
      return cfg && hasNoServer(cfg.endpoint) ? null : cfg;
    } catch (e) {
      return null;
    }
  }

  function emitCloudStatus() {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("apnibus:cloud", { detail: getCloudStatus() }));
  }

  function recordOverspeedViolation(kmh) {
    const state = loadState();
    const bus = getActiveBus(state);
    bus.speedKmh = Number(kmh) || 0;
    if (bus.speedKmh > 50) {
      const stop = ROUTE_STOPS[bus.currentStopIndex || 0] || ROUTE_STOPS[0];
      const dup = (state.sdrfAlerts || []).find(a => !a.resolved && a.busNo === bus.busNo && String(a.id || "").startsWith("SPD-"));
      if (!dup) {
        state.sdrfAlerts.unshift({
          id: "SPD-" + Math.floor(100 + Math.random() * 900),
          busNo: bus.busNo,
          time: nowTime(),
          reason: `Over the 50 km/h limit (${bus.speedKmh} km/h)`,
          smsPayload: `${bus.busNo}, ${bus.driver}, ${bus.speedKmh} km/h near ${stop.name}`,
          dispatchedTo: "Haridwar Depot Safety Console",
          resolved: false
        });
      }
    }
    saveState(state, "speed_change");
    return bus.speedKmh;
  }

  /** Configure an optional serverless endpoint (e.g. Vercel /api) for real multi-device sync. */
  function configureCloudSync(cfg) {
    if (!cfg || !cfg.endpoint || cfg.enabled === false || hasNoServer(cfg.endpoint)) {
      try { localStorage.removeItem(CLOUD_CFG_KEY); } catch (e) {}
      stopCloudSyncLoop();
      emitCloudStatus();
      return { enabled: false };
    }
    const normalized = {
      enabled: true,
      endpoint: String(cfg.endpoint).replace(/\/+$/, ""),
      apiKey: cfg.apiKey || "",
      room: String(cfg.room || "haridwar-pilot").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "haridwar-pilot"
    };
    try { localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(normalized)); } catch (e) {}
    startCloudSyncLoop();
    emitCloudStatus();
    return normalized;
  }

  function setCloudSyncEnabled(enabled, opts = {}) {
    if (!enabled) return configureCloudSync({ enabled: false });
    const prev = getCloudConfig() || {};
    return configureCloudSync({
      enabled: true,
      endpoint: opts.endpoint || prev.endpoint || "/api",
      apiKey: opts.apiKey != null ? opts.apiKey : (prev.apiKey || ""),
      room: opts.room || prev.room || "haridwar-pilot"
    });
  }

  function updateNavCloudButton() {
    if (typeof document === "undefined") return;
    const btn = document.getElementById("btnNavCloud");
    if (!btn) return;
    const cs = getCloudStatus();
    if (cs.enabled) {
      btn.textContent = cs.storageMode === "cloud_connected" ? "☁ Sync: ON (DB)" : "☁ Sync: ON";
      btn.classList.add("active");
    } else if (cs.apiReachable) {
      btn.textContent = `☁ Cloud (${cs.region || "bom1"})`;
      btn.classList.remove("active");
    } else {
      btn.textContent = "☁ Local";
      btn.classList.remove("active");
    }
  }

  function toggleCloudPill() {
    const cs = getCloudStatus();
    setCloudSyncEnabled(!cs.enabled, { endpoint: "/api" });
    updateNavCloudButton();
  }

  if (typeof window !== "undefined") {
    window.addEventListener("apnibus:cloud", updateNavCloudButton);
    window.addEventListener("DOMContentLoaded", updateNavCloudButton);
    window.addEventListener("DOMContentLoaded", () => {
      // The pages start with this button hidden, so nothing moves while loading
      if (hasNoServer()) return;
      ["btnNavCloud", "btnCloudToggle", "btnDepotCloud"].forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) btn.style.display = "";
      });
    });
  }

  function getCloudStatus() {
    const cfg = getCloudConfig();
    return {
      enabled: Boolean(cfg && cfg.enabled && cfg.endpoint),
      endpoint: (cfg && cfg.endpoint) || "/api",
      room: (cfg && cfg.room) || "haridwar-pilot",
      apiReachable: cloudHealthCache.ok,
      region: cloudHealthCache.region || "local",
      storageMode: cloudHealthCache.storageMode || "local",
      lastCloudSyncedAt
    };
  }

  function cloudHeaders(cfg) {
    const headers = { "Content-Type": "application/json" };
    if (cfg && cfg.apiKey) headers["Authorization"] = `Bearer ${cfg.apiKey}`;
    return headers;
  }

  async function syncSeatHoldRemote(seatNum, gender, release = false) {
    const cfg = getCloudConfig();
    if (!cfg || !cfg.enabled || !cfg.endpoint || !isHttpOrigin() || typeof fetch !== "function") {
      return { ok: true, mode: "local" };
    }
    const state = loadState();
    const bus = getActiveBus(state);
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;
      const res = await fetch(`${cfg.endpoint}/seat-hold`, {
        method: "POST",
        headers: cloudHeaders(cfg),
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          action: release ? "release" : "hold",
          busNo: bus.busNo,
          seatNum: Number(seatNum),
          gender,
          userKey: getYatriClientKey()
        })
      });
      if (timer) clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      return { ...data, httpStatus: res.status, mode: "cloud" };
    } catch (e) {
      return { ok: true, mode: "offline_fallback" };
    }
  }

  async function pushCloudState(reason = "sync") {
    const cfg = getCloudConfig();
    if (!cfg || !cfg.enabled || !cfg.endpoint || !isHttpOrigin() || typeof fetch !== "function") {
      return { ok: false, mode: "local" };
    }
    const state = loadState();
    try {
      const res = await fetch(`${cfg.endpoint}/state`, {
        method: "POST",
        headers: cloudHeaders(cfg),
        body: JSON.stringify({ room: cfg.room || "haridwar-pilot", reason, state })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.accepted === false && data.state && data.updatedAt > (state.updatedAt || 0)) {
          lastKnownUpdatedAt = data.updatedAt;
          lastCloudSyncedAt = data.updatedAt;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.state));
          window.dispatchEvent(new CustomEvent("apnibus:update", { detail: { state: data.state, reason: "cloud_pull" } }));
        } else {
          lastCloudSyncedAt = data.updatedAt || state.updatedAt || Date.now();
        }
        emitCloudStatus();
      }
      if (res.ok && (reason === "ticket_booked" || reason === "cash_settled" || reason === "sdrf_crash")) {
        const bus = getActiveBus(state);
        const outboxItem =
          reason === "ticket_booked" && state.tickets[0]
            ? { clientTxId: `PAX-${state.tickets[0].id}`, type: "PASSENGER_TICKET", detail: `${state.tickets[0].id} Seat #${state.tickets[0].seat}`, ticket: state.tickets[0] }
            : reason === "cash_settled"
              ? { clientTxId: `CASH-${state.cashHandover.receiptId}`, type: "CASH_SETTLED", detail: `${state.cashHandover.receiptId} ₹${state.cashHandover.cashCollected}`, cashHandover: state.cashHandover }
              : state.sdrfAlerts[0]
                ? { clientTxId: `SDRF-${state.sdrfAlerts[0].id}`, id: state.sdrfAlerts[0].id, type: "SDRF_ALERT", detail: state.sdrfAlerts[0].smsPayload, reason: state.sdrfAlerts[0].reason, dispatchedTo: state.sdrfAlerts[0].dispatchedTo }
                : null;
        if (outboxItem) {
          fetch(`${cfg.endpoint}/sync-outbox`, {
            method: "POST",
            headers: cloudHeaders(cfg),
            body: JSON.stringify({ busNo: bus.busNo, items: [outboxItem] })
          }).catch(() => {});
        }
      }
      return data;
    } catch (e) {
      return { ok: false, mode: "offline" };
    }
  }

  async function pullCloudState() {
    const cfg = getCloudConfig();
    if (!cfg || !cfg.enabled || !cfg.endpoint || !isHttpOrigin() || typeof fetch !== "function") return null;
    const local = loadState();
    const since = Math.max(lastCloudSyncedAt || 0, local.updatedAt || 0);
    try {
      const res = await fetch(`${cfg.endpoint}/state?room=${encodeURIComponent(cfg.room || "haridwar-pilot")}&since=${since}`);
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (!data || !data.ok) return null;
      if (data.state === null) {
        return pushCloudState("seed");
      }
      if (!data.unchanged && data.state && (data.updatedAt || 0) > (local.updatedAt || 0)) {
        lastKnownUpdatedAt = data.updatedAt;
        lastCloudSyncedAt = data.updatedAt;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.state));
        if (channel) {
          channel.postMessage({ type: "STATE_UPDATED", reason: "cloud_pull", updatedAt: data.updatedAt });
        }
        window.dispatchEvent(new CustomEvent("apnibus:update", { detail: { state: data.state, reason: "cloud_pull" } }));
        emitCloudStatus();
      }
      return data;
    } catch (e) {
      return null;
    }
  }

  function scheduleCloudPush(reason) {
    const cfg = getCloudConfig();
    if (!cfg || !cfg.enabled || !isHttpOrigin()) return;
    if (cloudPushTimer) clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => {
      pushCloudState(reason).catch(() => {});
    }, 280);
  }

  function stopCloudSyncLoop() {
    if (cloudPollTimer) {
      clearInterval(cloudPollTimer);
      cloudPollTimer = null;
    }
  }

  function startCloudSyncLoop() {
    stopCloudSyncLoop();
    const cfg = getCloudConfig();
    if (!cfg || !cfg.enabled || !isHttpOrigin()) return;
    pullCloudState().catch(() => {});
    cloudPollTimer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState !== "hidden") {
        pullCloudState().catch(() => {});
      }
    }, 3500);
  }

  /** Flush unsynced offline outbox records idempotently (by clientTxId) to a configured serverless endpoint. */
  async function flushCloudOutbox(overrideItems) {
    const cfg = getCloudConfig();
    const state = loadState();
    const pending = Array.isArray(overrideItems) && overrideItems.length
      ? overrideItems
      : (state.offlineMeshQueue || []).filter(q => !q.synced);
    if (!cfg || !cfg.endpoint || !pending.length || typeof fetch !== "function" || !isHttpOrigin()) {
      return { ok: true, mode: "local", flushed: 0 };
    }
    const bus = getActiveBus(state);
    const enriched = pending.map(item => {
      if (item.type === "OFFLINE_TICKET" && !item.ticket) {
        const matched = (state.tickets || []).find(t => t.clientTxId && t.clientTxId === item.clientTxId);
        return matched ? { ...item, ticket: matched } : item;
      }
      return item;
    });
    const res = await fetch(`${cfg.endpoint}/sync-outbox`, {
      method: "POST",
      headers: cloudHeaders(cfg),
      body: JSON.stringify({ busNo: bus.busNo, items: enriched })
    });
    if (!res.ok) return { ok: false, status: res.status };
    const st = loadState();
    st.offlineMeshQueue.forEach(item => { item.synced = true; });
    saveState(st, "cloud_outbox_sync");
    return { ok: true, mode: "cloud", flushed: pending.length };
  }

  async function checkCloudHealth(endpoint) {
    let target = endpoint;
    if (!target) {
      const cfg = getCloudConfig();
      target = (cfg && cfg.endpoint) || "/api";
    }
    if (!isHttpOrigin()) {
      cloudHealthCache = { checked: true, ok: false, region: "file", storageMode: "local" };
      emitCloudStatus();
      return { ok: false, storageMode: "local" };
    }
    try {
      const res = await fetch(`${String(target).replace(/\/+$/, "")}/health`);
      const data = await res.json();
      cloudHealthCache = {
        checked: true,
        ok: Boolean(data && data.ok),
        region: (data && data.region) || "local",
        storageMode: (data && data.storageMode) || "memory_fallback"
      };
      emitCloudStatus();
      return data;
    } catch (e) {
      cloudHealthCache = { checked: true, ok: false, region: "offline", storageMode: "local" };
      emitCloudStatus();
      return { ok: false, storageMode: "local" };
    }
  }

  try {
    if (typeof window !== "undefined" && window.location && window.location.search) {
      const sp = new URLSearchParams(window.location.search);
      const cq = sp.get("cloud");
      const rq = sp.get("room");
      if (cq === "0") {
        configureCloudSync({ enabled: false });
      } else if (cq) {
        configureCloudSync({ enabled: true, endpoint: cq === "1" || cq === "auto" ? "/api" : cq, room: rq || "haridwar-pilot" });
      }
    }
    if (isHttpOrigin()) {
      if (!hasNoServer()) checkCloudHealth().catch(() => {});
      const existingCfg = getCloudConfig();
      if (existingCfg && existingCfg.enabled) startCloudSyncLoop();
    }
  } catch (e) {}

  /** Register offline Service Worker on HTTP/HTTPS origins (safely skipped on file://). */
  function registerPWA() {
    try {
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
        navigator.serviceWorker.register("sw.js").catch(() => {});
      }
    } catch (e) {}
  }

  global.ApniBus = {
    ROUTE_STOPS,
    PAHADI_PRODUCTS,
    STOP_GUIDE,
    UNDERRATED_PLACES,
    INTERSTATE_DESTINATIONS,
    loadState,
    saveState,
    togglePhase2Mode,
    getActiveBus,
    setActiveBus,
    playTone,
    resetState,
    nowTime,
    clean,
    statusText,
    calculateFare,
    haversineKm,
    calculateDynamicETA,
    computeCarbonMetrics,
    renderQRSVG,
    holdSeat,
    releaseLocalSeatHold,
    bookPassengerTicket,
    cancelPassengerTicket,
    orderPahadiProduct,
    addGramPanchayatHalt,
    runAISafaiCheck,
    evaluateSDRFSensor,
    issueConductorTicket,
    toggleNetworkMode,
    startTrip,
    endTrip,
    moveBus,
    spareBusFor,
    addOfflineMeshSOS,
    reportDaggamar,
    generateCashQR,
    settleCashAtDepot,
    broadcastAmberAlert,
    markAmberFound,
    triggerElectionRequisition,
    toggleDisasterMasterSwitch,
    shiftBusStop,
    issuePhysicalPass,
    issueLuggageTicket,
    computeEPKM,
    setCrowdLevel,
    lookupTicketByPinOrPhone,
    voidTicket,
    triggerBreakdownShift,
    requestHoldDoor,
    joinEveningQueue,
    registerRoofBag,
    speakHindi,
    buildDailyReportCSV,
    recordOverspeedViolation,
    configureCloudSync,
    setCloudSyncEnabled,
    toggleCloudPill,
    getCloudStatus,
    syncSeatHoldRemote,
    pushCloudState,
    pullCloudState,
    flushCloudOutbox,
    checkCloudHealth,
    registerPWA
  };
})(window);
