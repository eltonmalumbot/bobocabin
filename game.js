(() => {
  "use strict";

  // =========================================================================
  // KONFIGURASI EKONOMI TERPUSAT (BOBOCABIN CIKOLE)
  // Prinsip keseimbangan (1 hari = 24 detik = 24 jam game, ~2,5 tamu/hari/kabin):
  // - Pendapatan penuh 1 kabin: ~2,5 x 45 = ~112,5/hari
  // - Biaya rutin 2-3 kabin + 1 housekeeping: 31% - 37% dari pendapatan penuh
  // - Balik modal kabin (biaya 250): ~2,8 - 3,5 hari game
  // =========================================================================
  const ECONOMY = {
    startingBalance: 5000,
    dayDurationSec: 42, // 1 hari = 42 detik pada kecepatan 1x (lebih santai & nyaman)
    effectiveBonusHoursPerDay: 3, // jam efektif bonus fasilitas/hari agar seimbang
    manualCleanSeconds: 3,
    winTotalProfit: 20000,
    cabin: {
      cost: 250,
      incomePerHour: 10,
      guestPayment: 45, // 10/jam x rata-rata 4,5 jam menginap
      maintenancePerDay: 22,
      deluxeUpgradeCost: 200,
      deluxeIncomePerHour: 40,
      deluxeGuestPayment: 90, // 2x pendapatan Standard (40/jam dari 20/jam)
      hottubUpgradeCost: 350,
      hottubIncomePerHour: 60,
      hottubGuestPayment: 135, // Deluxe Hot Tub privat
      executiveUpgradeCost: 500,
      executiveIncomePerHour: 85,
      executiveGuestPayment: 190, // Executive Cabin (1 King + 1 Queen)
    },
    facilities: {
      campfire: { cost: 60, bonusPerHour: 5, maxBonusPerCabin: 30 },
      bbq: { cost: 120, bonusPerHour: 10, maxBonusPerCabin: 60 },
      path: { cost: 40, bonusPerHour: 3, maxBonusPerCabin: 18 },
      playground: { cost: 220, bonusPerHour: 6, maxBonusPerCabin: 36 },
      reception_kitchen: {
        cost: 500,
        bonusPerHour: 5,
        maxBonusPerHour: 15,
        checkInSpeedBonus: 0.35,
        spawnRateBonus: 0.15,
      },
      housekeeping_room: { cost: 250 },
      technician_room: { cost: 250 },
      kitchen: { cost: 400, bonusPerHour: 5, maxBonusPerHour: 15 },
      reception: { cost: 300, checkInSpeedBonus: 0.35, spawnRateBonus: 0.15 },
      toilet: { cost: 200, bonusPerHour: 3, maxBonusPerCabin: 18 },
    },
    plants: {
      pine: { cost: 5, bonusPerCabin: 2, maxBonusPerCabin: 6 },
      flower: { cost: 2, bonusPerCabin: 3, maxBonusPerCabin: 9 },
    },
    staff: {
      housekeeping: { hireCost: 150, dailyWage: 40 },
      reception: { hireCost: 140, dailyWage: 30 },
      chef: { hireCost: 160, dailyWage: 35 },
      room_service: { hireCost: 180, dailyWage: 45, serviceBonus: 25 },
      gardener: { hireCost: 120, dailyWage: 25, careBonus: 12 },
      technician: { hireCost: 220, dailyWage: 50 },
    },
    parking: {
      slots: 3,
      maxSlots: 6,
      motoSlots: 4,
      upgradeCosts: [300, 450, 600], // 3->4 (300), 4->5 (450), 5->6 (600)
      parkSeconds: 2,
      maxWaitSeconds: 10,
      driveInSeconds: 1.5,
      driveOutSeconds: 1.5,
    },
    food: {
      bonus: 15,
      chefSpeed: 52,
    },
    plant: {
      maxHealth: 6, // 6 -> 5 -> 4 -> 3 (4 hari sehat, layu di hari ke-5 saat <= 2)
      wiltPerDay: 1,
      wiltedThreshold: 2,
      careSeconds: 3.0,
    },
  };

  const DAILY_EVENTS = {
    normal: {
      id: "normal",
      label: "Hari Biasa",
      shortBadge: "",
      desc: "Operasional normal Bobocabin Cikole.",
      spawnMult: 1.0,
      paymentMult: 1.0,
      campfireMult: 1.0,
      playgroundMult: 1.0,
      ratingBonus: 0,
    },
    weekend: {
      id: "weekend",
      label: "Weekend Ramai",
      shortBadge: "🎉 Weekend",
      desc: "Akhir pekan! Kedatangan tamu +60% & tarif check-out +25%.",
      spawnMult: 1.6,
      paymentMult: 1.25,
      campfireMult: 1.0,
      playgroundMult: 1.0,
      ratingBonus: 0.05,
    },
    campfire_fest: {
      id: "campfire_fest",
      label: "Festival Api Unggun",
      shortBadge: "🔥 Fest. Api",
      desc: "Bonus harian Api Unggun & Area BBQ menjadi 2x lipat!",
      spawnMult: 1.25,
      paymentMult: 1.05,
      campfireMult: 2.0,
      playgroundMult: 1.0,
      ratingBonus: 0.1,
    },
    school_holiday: {
      id: "school_holiday",
      label: "Libur Sekolah",
      shortBadge: "🎒 Libur Sekolah",
      desc: "Keluarga berdatangan! Tamu +45% & bonus Playground 2x lipat.",
      spawnMult: 1.45,
      paymentMult: 1.1,
      campfireMult: 1.0,
      playgroundMult: 2.0,
      ratingBonus: 0.05,
    },
    thick_fog: {
      id: "thick_fog",
      label: "Kabut Tebal Cikole",
      shortBadge: "🌫 Kabut Syahdu",
      desc: "Suasana berkabut khas Cikole! Kabin Deluxe/Hot Tub/Executive +15% & rating +0.2.",
      spawnMult: 1.0,
      paymentMult: 1.15,
      campfireMult: 1.5,
      playgroundMult: 1.0,
      ratingBonus: 0.2,
    },
    acoustic_night: {
      id: "acoustic_night",
      label: "Acoustic Night",
      shortBadge: "🎸 Acoustic Night",
      desc: "Konser akustik hangat di hutan pinus! Tarif +35%, bonus Api Unggun & BBQ 2x!",
      spawnMult: 1.35,
      paymentMult: 1.35,
      campfireMult: 2.0,
      playgroundMult: 1.0,
      ratingBonus: 0.12,
    },
    meteor_shower: {
      id: "meteor_shower",
      label: "Hujan Meteor Cikole",
      shortBadge: "🌠 Hujan Meteor",
      desc: "Langit malam cerah berbintang! Tip Deluxe Hot Tub & Executive +50%.",
      spawnMult: 1.25,
      paymentMult: 1.0,
      premiumTipMult: 1.5,
      campfireMult: 1.25,
      playgroundMult: 1.0,
      ratingBonus: 0.12,
      forceWeather: "sunny",
    },
    flower_fest: {
      id: "flower_fest",
      label: "Festival Bunga & Pinus",
      shortBadge: "🌸 Fest. Bunga",
      desc: "Kelopak bunga bermekaran! Bonus Pohon Pinus & Bunga 3x lipat & tanaman tidak layu.",
      spawnMult: 1.25,
      paymentMult: 1.05,
      campfireMult: 1.0,
      playgroundMult: 1.0,
      plantBonusMult: 3.0,
      noPlantWilt: true,
      ratingBonus: 0.1,
    },
    new_year_fest: {
      id: "new_year_fest",
      label: "Tahun Baru & Long Weekend",
      shortBadge: "🎆 Tahun Baru",
      desc: "Pesta kembang api di atas pegunungan! Arus tamu +100% & semua tarif +40%.",
      spawnMult: 2.0,
      paymentMult: 1.4,
      campfireMult: 1.5,
      playgroundMult: 1.5,
      ratingBonus: 0.15,
      forceWeather: "sunny",
    },
    mountain_storm: {
      id: "mountain_storm",
      label: "Badai Pegunungan Cikole",
      shortBadge: "⛈️ Badai Cikole",
      desc: "Hujan deras & angin kencang! Risiko kabin rusak 2x, tapi tanpa kabin rusak akhir hari dapat +350 & +0.2 ★.",
      spawnMult: 0.9,
      paymentMult: 1.0,
      campfireMult: 1.0,
      playgroundMult: 1.0,
      breakChanceMult: 2.0,
      stormSurviveReward: 350,
      stormSurviveRating: 0.2,
      ratingBonus: 0,
      forceWeather: "rain",
    },
  };

  function rollDailyEvent(dayNum) {
    if (dayNum <= 1) return "normal";
    // Event Kalender Periodik: Tahun Baru / Long Weekend setiap kelipatan Hari ke-15
    if (dayNum % 15 === 0) return "new_year_fest";
    // Setiap hari ke-6 dan ke-7 adalah Weekend Ramai
    const mod = dayNum % 7;
    if (mod === 6 || mod === 0) return "weekend";
    const r = Math.random();
    if (r < 0.34) return "normal";
    if (r < 0.44) return "campfire_fest";
    if (r < 0.54) return "school_holiday";
    if (r < 0.63) return "thick_fog";
    if (r < 0.74) return "acoustic_night";
    if (r < 0.84) return "meteor_shower";
    if (r < 0.93) return "flower_fest";
    return "mountain_storm";
  }

  const WEATHER = {
    sunnyChance: 0.7,
    rainChance: 0.3,
    rainGuestSpawnMultiplier: 0.5, // Laju kedatangan tamu 50% saat hujan
  };

  const RENDER = {
    maxPixelRatio: 2,
    shadowMapSize: 2048,
    fallbackPixelRatio: 1.5,
    fallbackShadowMapSize: 1024,
    toneMappingExposure: 1.0,
    lowFpsThreshold: 30,
    lowFpsWindowSec: 2.5,
  };

  function rollDailyWeather() {
    const total = WEATHER.sunnyChance + WEATHER.rainChance;
    const threshold = total > 0 ? WEATHER.sunnyChance / total : 0.7;
    return Math.random() < threshold ? "sunny" : "rain";
  }

  // =========================================================================
  // KONFIGURASI & PALET WARNA BOBOCABIN CIKOLE
  // =========================================================================
  const GRID_SIZE = 18;
  const INITIAL_BALANCE = ECONOMY.startingBalance;
  const DAY_DURATION_SEC = ECONOMY.dayDurationSec;
  const GUEST_PAYMENT = ECONOMY.cabin.guestPayment;
  const GUEST_SPAWN_MIN_SEC = 2.5;
  const GUEST_SPAWN_MAX_SEC = 5.0;
  const GUEST_STAY_MIN_SEC = 3.5;
  const GUEST_STAY_MAX_SEC = 5.5;
  const HOUSEKEEPING_HIRE_COST = ECONOMY.staff.housekeeping.hireCost;
  const HOUSEKEEPING_DAILY_WAGE = ECONOMY.staff.housekeeping.dailyWage;
  const CLEANING_DURATION_SEC = ECONOMY.manualCleanSeconds;
  const ROOM_SERVICE_DURATION_SEC = 2.2;
  const ROOM_SERVICE_BONUS = ECONOMY.staff.room_service.serviceBonus;
  const GARDENER_DURATION_SEC = 3.5;
  const GARDENER_BONUS = ECONOMY.staff.gardener.careBonus;
  const REPAIR_DURATION_SEC = 3.5;
  const CABIN_DAILY_MAINTENANCE = ECONOMY.cabin.maintenancePerDay;
  const WIN_TOTAL_PROFIT = ECONOMY.winTotalProfit;
  const SAVE_STORAGE_KEY = "bobocabin_cikole_save_v1";

  const STAFF_ROLES = {
    housekeeping: {
      id: "housekeeping",
      label: "Housekeeping",
      cost: ECONOMY.staff.housekeeping.hireCost,
      wage: ECONOMY.staff.housekeeping.dailyWage,
      color: "#4da3ff", // Biru housekeeping
      speed: 46,
      requiredFacility: ["housekeeping_room"],
      requiredLabel: "Ruang HK",
    },
    reception: {
      id: "reception",
      label: "Reception",
      cost: ECONOMY.staff.reception.hireCost,
      wage: ECONOMY.staff.reception.dailyWage,
      color: "#fb8c3c", // Oranye reception
      speed: 44,
      requiredFacility: ["reception_kitchen", "reception"],
      requiredLabel: "Resepsionis & Dapur",
    },
    chef: {
      id: "chef",
      label: "Koki",
      cost: ECONOMY.staff.chef.hireCost,
      wage: ECONOMY.staff.chef.dailyWage,
      color: "#f8fafc", // Putih koki
      speed: ECONOMY.food.chefSpeed,
      requiredFacility: ["reception_kitchen", "kitchen"],
      requiredLabel: "Resepsionis & Dapur",
    },
    room_service: {
      id: "room_service",
      label: "Room Service",
      cost: ECONOMY.staff.room_service.hireCost,
      wage: ECONOMY.staff.room_service.dailyWage,
      color: "#e05a6d", // Merah hangat room service
      speed: 48,
    },
    gardener: {
      id: "gardener",
      label: "Gardener",
      cost: ECONOMY.staff.gardener.hireCost,
      wage: ECONOMY.staff.gardener.dailyWage,
      color: "#40b873", // Hijau gardener
      speed: 40,
    },
    technician: {
      id: "technician",
      label: "Technician",
      cost: ECONOMY.staff.technician.hireCost,
      wage: ECONOMY.staff.technician.dailyWage,
      color: "#eab308", // Kuning teknisi
      speed: 46,
      requiredFacility: ["technician_room"],
      requiredLabel: "Ruang Teknisi",
    },
  };

  const PALETTE = {
    forestBg: "#1a3123",
    forestGrass: "#23402e",
    grassLight: "#2d513a",
    dirtClearing: "#5c4331",
    dirtBorder: "#483324",
    tileDirtA: "#6b4f3a",
    tileDirtB: "#634834",
    tileGrassA: "#30543b",
    tileGrassB: "#2b4c35",
    gridLine: "rgba(244, 201, 93, 0.14)",
    pineTrunk: "#4a3222",
    pineDark: "#14291d",
    pineMid: "#1e3d2b",
    pineLight: "#295239",
    woodDark: "#4e3322",
    woodMid: "#7a5236",
    woodLight: "#a4744f",
    roofDark: "#2d241e",
    roofTrim: "#45372e",
    warmYellow: "#f4c95d",
    warmGlow: "#ffe699",
    warmOrange: "#e68a38",
    mistColor: "rgba(226, 238, 229, 0.11)",
    validHighlight: "rgba(244, 201, 93, 0.32)",
    invalidHighlight: "rgba(217, 107, 82, 0.42)",
  };

  const BUILDINGS = {
    bobocabin: {
      id: "bobocabin",
      name: "Bobocabin",
      cost: ECONOMY.cabin.cost,
      baseIncome: ECONOMY.cabin.guestPayment,
      upkeep: ECONOMY.cabin.maintenancePerDay,
      capacity: 2,
      isCabin: true,
      description: `Kabin kayu standar (+${ECONOMY.cabin.incomePerHour}/jam · +${ECONOMY.cabin.guestPayment}/tamu · rawat ${ECONOMY.cabin.maintenancePerDay}/hr).`,
    },
    campfire: {
      id: "campfire",
      name: "Api Unggun",
      cost: ECONOMY.facilities.campfire.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      bonusPerHour: ECONOMY.facilities.campfire.bonusPerHour,
      bonusPerCabin: ECONOMY.facilities.campfire.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay,
      maxBonusPerCabin: ECONOMY.facilities.campfire.maxBonusPerCabin,
      isCabin: false,
      description: `Bonus +${ECONOMY.facilities.campfire.bonusPerHour}/jam (+${ECONOMY.facilities.campfire.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay}/hr) untuk kabin terdekat.`,
    },
    bbq: {
      id: "bbq",
      name: "Area BBQ",
      cost: ECONOMY.facilities.bbq.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      bonusPerHour: ECONOMY.facilities.bbq.bonusPerHour,
      bonusPerCabin: ECONOMY.facilities.bbq.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay,
      maxBonusPerCabin: ECONOMY.facilities.bbq.maxBonusPerCabin,
      isCabin: false,
      description: `Bonus +${ECONOMY.facilities.bbq.bonusPerHour}/jam (+${ECONOMY.facilities.bbq.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay}/hr) untuk kabin terdekat.`,
    },
    path: {
      id: "path",
      name: "Dek Kayu",
      cost: ECONOMY.facilities.path.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      bonusPerHour: ECONOMY.facilities.path.bonusPerHour,
      bonusPerCabin: ECONOMY.facilities.path.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay,
      maxBonusPerCabin: ECONOMY.facilities.path.maxBonusPerCabin,
      orthogonalOnly: true,
      isCabin: false,
      description: `Jalan kayu rapi (+${ECONOMY.facilities.path.bonusPerHour}/jam · +${ECONOMY.facilities.path.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay}/hr untuk kabin bersebelahan).`,
    },
    reception_kitchen: {
      id: "reception_kitchen",
      name: "Resepsionis & Dapur",
      cost: ECONOMY.facilities.reception_kitchen.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      bonusPerHour: ECONOMY.facilities.reception_kitchen.bonusPerHour,
      isCabin: false,
      description: `Kantor Resepsionis & Dapur terpadu: syarat rekrut Resepsionis & Koki, check-in +${Math.round(ECONOMY.facilities.reception_kitchen.checkInSpeedBonus * 100)}%, bonus dapur +${ECONOMY.facilities.reception_kitchen.bonusPerHour}/jam.`,
    },
    housekeeping_room: {
      id: "housekeeping_room",
      name: "Ruang HK",
      cost: ECONOMY.facilities.housekeeping_room.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      isCabin: false,
      description: "Ruang operasional Housekeeping. Wajib dibangun sebelum merekrut staf Housekeeping.",
    },
    technician_room: {
      id: "technician_room",
      name: "Ruang Teknisi",
      cost: ECONOMY.facilities.technician_room.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      isCabin: false,
      description: "Ruang operasional Teknisi. Wajib dibangun sebelum merekrut staf Technician.",
    },
    kitchen: {
      id: "kitchen",
      name: "Dapur",
      cost: ECONOMY.facilities.kitchen.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      bonusPerHour: ECONOMY.facilities.kitchen.bonusPerHour,
      isCabin: false,
      description: `Bonus pendapatan +${ECONOMY.facilities.kitchen.bonusPerHour}/jam ke semua kabin yang sedang ditempati tamu (maks. +${ECONOMY.facilities.kitchen.maxBonusPerHour}/jam).`,
    },
    reception: {
      id: "reception",
      name: "Resepsionis",
      cost: ECONOMY.facilities.reception.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      isCabin: false,
      description: `Mempercepat check-in tamu (+${Math.round(ECONOMY.facilities.reception.checkInSpeedBonus * 100)}% kecepatan check-in).`,
    },
    toilet: {
      id: "toilet",
      name: "Toilet Umum",
      cost: ECONOMY.facilities.toilet.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      bonusPerHour: ECONOMY.facilities.toilet.bonusPerHour,
      bonusPerCabin: ECONOMY.facilities.toilet.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay,
      maxBonusPerCabin: ECONOMY.facilities.toilet.maxBonusPerCabin,
      isCabin: false,
      description: `Menambah kepuasan tamu (+${ECONOMY.facilities.toilet.bonusPerHour}/jam · +${ECONOMY.facilities.toilet.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay}/hr untuk kabin terdekat).`,
    },
    playground: {
      id: "playground",
      name: "Playground Anak",
      cost: ECONOMY.facilities.playground.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      bonusPerHour: ECONOMY.facilities.playground.bonusPerHour,
      bonusPerCabin: ECONOMY.facilities.playground.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay,
      maxBonusPerCabin: ECONOMY.facilities.playground.maxBonusPerCabin,
      isCabin: false,
      description: `Playground anak dengan perosotan merah, terowongan & ayunan (+${ECONOMY.facilities.playground.bonusPerHour}/jam · +${ECONOMY.facilities.playground.bonusPerHour * ECONOMY.effectiveBonusHoursPerDay}/hr untuk kabin terdekat).`,
    },
    pine: {
      id: "pine",
      name: "Pohon Pinus",
      cost: ECONOMY.plants.pine.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      isCabin: false,
      isPlant: true,
      description: `Suasana hutan sejuk: +${ECONOMY.plants.pine.bonusPerCabin}/hari per kabin sekitar (maks. +${ECONOMY.plants.pine.maxBonusPerCabin}/kabin).`,
    },
    flower: {
      id: "flower",
      name: "Bunga Merah",
      cost: ECONOMY.plants.flower.cost,
      baseIncome: 0,
      upkeep: 0,
      capacity: 0,
      isCabin: false,
      isPlant: true,
      description: `Memperindah sekitar: +${ECONOMY.plants.flower.bonusPerCabin}/tamu per kabin sekitar (maks. +${ECONOMY.plants.flower.maxBonusPerCabin}/kabin).`,
    },
  };

  const CABIN_TIERS = {
    standard: {
      id: "standard",
      label: "Bobocabin Standard",
      shortLabel: "Standard",
      incomePerHour: ECONOMY.cabin.incomePerHour,
      guestPayment: ECONOMY.cabin.guestPayment,
      nextTier: "deluxe",
      upgradeCost: ECONOMY.cabin.deluxeUpgradeCost,
      totalInvested: ECONOMY.cabin.cost,
    },
    deluxe: {
      id: "deluxe",
      label: "Bobocabin Deluxe",
      shortLabel: "Deluxe",
      incomePerHour: ECONOMY.cabin.deluxeIncomePerHour,
      guestPayment: ECONOMY.cabin.deluxeGuestPayment,
      nextTier: "deluxe_hottub",
      upgradeCost: ECONOMY.cabin.hottubUpgradeCost,
      totalInvested: ECONOMY.cabin.cost + ECONOMY.cabin.deluxeUpgradeCost,
    },
    deluxe_hottub: {
      id: "deluxe_hottub",
      label: "Deluxe Hot Tub",
      shortLabel: "Hot Tub",
      incomePerHour: ECONOMY.cabin.hottubIncomePerHour,
      guestPayment: ECONOMY.cabin.hottubGuestPayment,
      nextTier: "executive",
      upgradeCost: ECONOMY.cabin.executiveUpgradeCost,
      totalInvested:
        ECONOMY.cabin.cost + ECONOMY.cabin.deluxeUpgradeCost + ECONOMY.cabin.hottubUpgradeCost,
    },
    executive: {
      id: "executive",
      label: "Executive Cabin",
      shortLabel: "Executive",
      incomePerHour: ECONOMY.cabin.executiveIncomePerHour,
      guestPayment: ECONOMY.cabin.executiveGuestPayment,
      nextTier: null,
      upgradeCost: 0,
      totalInvested:
        ECONOMY.cabin.cost +
        ECONOMY.cabin.deluxeUpgradeCost +
        ECONOMY.cabin.hottubUpgradeCost +
        ECONOMY.cabin.executiveUpgradeCost,
    },
  };

  const PINE_BONUS_PER_CABIN = ECONOMY.plants.pine.bonusPerCabin;
  const PINE_MAX_BONUS_PER_CABIN = ECONOMY.plants.pine.maxBonusPerCabin;
  const FLOWER_BONUS_PER_CABIN = ECONOMY.plants.flower.bonusPerCabin;
  const FLOWER_MAX_BONUS_PER_CABIN = ECONOMY.plants.flower.maxBonusPerCabin;

  // =========================================================================
  // STATE GAME
  // =========================================================================
  const state = {
    balance: INITIAL_BALANCE,
    day: 1,
    dayProgress: 0, // 0..1
    weather: rollDailyWeather(), // "sunny" | "rain"
    dailyEvent: "normal",
    parkingSlots: ECONOMY.parking.slots,
    rating: 4.2,
    ratingCount: 3,
    reviews: [],
    dailyMissions: [],
    profit: 0,
    dayIncome: 0,
    dayProfit: 0,
    gameStatus: "playing", // "playing" | "won" | "lost"
    goalReached: false,
    lastDaySummary: null,
    speed: 1, // 0 = pause, 1 = normal, 2 = fast
    selectedTool: "bobocabin",
    grid: [],
    tileVariants: [],
    pineTrees: [],
    groundDetails: [],
    mistClouds: [],
    guests: [],
    guestSpawnTimer: 2.2,
    nextGuestId: 1,
    staff: [],
    nextStaffId: 1,
    roleCounters: {
      housekeeping: 0,
      reception: 0,
      chef: 0,
      room_service: 0,
      gardener: 0,
      technician: 0,
    },
    staffUiTimer: 0,
    lastAlertToastAt: -999,
    cabinPathSegments: [],
    floatingTexts: [],
    embers: [],
    departingCars: [],
    nextCarId: 1,
    chefs: [],
    foodQueue: [],
    hoveredTile: null,
    pendingAction: null,
    mouseX: 0,
    mouseY: 0,
    isPointerDown: false,
    elapsedTime: 0,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio || 1,
    },
    board: {
      x: 0,
      y: 0,
      size: 0,
      tileSize: 0,
    },
  };

  // =========================================================================
  // REFERENSI DOM & STATE RENDERER THREE.JS (ISOMETRIK ORTOGRAFIS)
  // =========================================================================
  const canvas = document.getElementById("gameCanvas");
  const floatingTextLayerEl = document.getElementById("floatingTextLayer");

  const threeState = {
    initialized: false,
    renderer: null,
    scene: null,
    camera: null,
    ambientLight: null,
    hemiLight: null,
    dirLight: null,
    raycaster: null,
    groundPlane: null,
    ndcPointer: null,
    rayHit: null,
    projVec: null,
    hoverGroup: null,
    hoverFillMat: null,
    hoverBorderMat: null,
    hoverAlpha: 0,
    gridTileMeshes: [],
    parkingGroup: null,
    pathsGroup: null,
    buildingsGroup: null,
    charactersGroup: null,
    carsGroup: null,
    embersGroup: null,
    buildingMeshes: [],
    guestMeshes: new Map(),
    staffMeshes: new Map(),
    chefMeshes: new Map(),
    carMeshes: new Map(),
    emberMeshes: [],
    floatingEls: new Map(),
    nextFloatId: 1,
    targetZoom: 1,
    minZoom: 0.42,
    maxZoom: 2.5,
    panX: 0,
    panZ: 0,
    targetPanX: 0,
    targetPanZ: 0,
    activeMaxPixelRatio: RENDER.maxPixelRatio,
    activeShadowMapSize: RENDER.shadowMapSize,
    qualityTier: "hd", // "hd" -> "balanced" (dpr 1.5) -> "lite" (shadow 1024)
    perfAccumTime: 0,
    perfFrameCount: 0,
  };

  const balanceEl = document.getElementById("balanceValue");
  const goalBadgeEl = document.getElementById("goalBadge");
  const dayEl = document.getElementById("dayValue");
  const profitEl = document.getElementById("profitValue");
  const guestEl = document.getElementById("guestValue");
  const timeOfDayEl = document.getElementById("timeOfDayValue");
  const weatherEl = document.getElementById("weatherValue");
  const ratingEl = document.getElementById("ratingValue");
  const eventBadgeEl = document.getElementById("eventBadge");
  const upgradeParkingBtn = document.getElementById("upgradeParkingBtn");
  const openMissionsBtn = document.getElementById("openMissionsBtn");
  const missionsBtnBadgeEl = document.getElementById("missionsBtnBadge");
  const missionsReviewsModalEl = document.getElementById("missionsReviewsModal");
  const closeMissionsModalBtn = document.getElementById("closeMissionsModalBtn");
  const missionsModalRatingEl = document.getElementById("missionsModalRating");
  const missionsListEl = document.getElementById("missionsList");
  const reviewsListEl = document.getElementById("reviewsList");
  const openSocialBtn = document.getElementById("openSocialBtn");
  const socialModalEl = document.getElementById("socialModal");
  const closeSocialModalBtn = document.getElementById("closeSocialModalBtn");
  const socialAuthHintEl = document.getElementById("socialAuthHint");
  const leaderboardListEl = document.getElementById("leaderboardList");
  const refreshLeaderboardBtn = document.getElementById("refreshLeaderboardBtn");
  const myFriendCodeValueEl = document.getElementById("myFriendCodeValue");
  const copyFriendCodeBtn = document.getElementById("copyFriendCodeBtn");
  const addFriendFormEl = document.getElementById("addFriendForm");
  const addFriendInputEl = document.getElementById("addFriendInput");
  const friendsListEl = document.getElementById("friendsList");
  const cloudStatusTitleEl = document.getElementById("cloudStatusTitle");
  const cloudStatusDescEl = document.getElementById("cloudStatusDesc");
  const cloudSyncNowBtn = document.getElementById("cloudSyncNowBtn");
  const cloudRestoreBtn = document.getElementById("cloudRestoreBtn");
  const visitModeBannerEl = document.getElementById("visitModeBanner");
  const visitModeTitleEl = document.getElementById("visitModeTitle");
  const visitModeMetaEl = document.getElementById("visitModeMeta");
  const exitVisitBtn = document.getElementById("exitVisitBtn");
  const musicToggleBtn = document.getElementById("musicToggleBtn");
  const audioToggleBtn = document.getElementById("audioToggleBtn");
  const photoModeBtn = document.getElementById("photoModeBtn");
  const exitPhotoModeBtn = document.getElementById("exitPhotoModeBtn");
  const todaySummaryEl = document.getElementById("todaySummary");
  const dayProgressFillEl = document.getElementById("dayProgressFill");
  const tileTooltipEl = document.getElementById("tileTooltip");
  const buildConfirmLayerEl = document.getElementById("buildConfirmLayer");
  const buildConfirmPanelEl = document.getElementById("buildConfirmPanel");
  const buildConfirmNameEl = document.getElementById("buildConfirmName");
  const buildConfirmCostEl = document.getElementById("buildConfirmCost");
  const buildConfirmWarnEl = document.getElementById("buildConfirmWarn");
  const confirmBuildBtn = document.getElementById("confirmBuildBtn");
  const cancelBuildBtn = document.getElementById("cancelBuildBtn");
  const resortAlertBannerEl = document.getElementById("resortAlertBanner");
  const toastContainerEl = document.getElementById("toastContainer");
  const nextDayBtn = document.getElementById("nextDayBtn");
  const newGameBtn = document.getElementById("newGameBtn");
  const loadGameBtn = document.getElementById("loadGameBtn");
  const saveGameBtn = document.getElementById("saveGameBtn");
  const loadInfoBtn = document.getElementById("loadInfoBtn");
  const staffPanelEl = document.getElementById("staffPanel");
  const staffToggleBtn = document.getElementById("staffToggleBtn");
  const staffCountEl = document.getElementById("staffCountValue");
  const staffTotalWageEl = document.getElementById("staffTotalWage");
  const staffListEl = document.getElementById("staffList");
  const hireRoleButtons = Array.from(document.querySelectorAll("[data-hire-role]"));
  const zoomInBtn = document.getElementById("zoomInBtn");
  const zoomOutBtn = document.getElementById("zoomOutBtn");
  const zoomResetBtn = document.getElementById("zoomResetBtn");
  const summaryTitleEl = document.getElementById("summaryTitle");
  const summaryDetailEl = document.getElementById("summaryDetail");
  const summaryIncomeEl = document.getElementById("summaryIncome");
  const summaryExpenseEl = document.getElementById("summaryExpense");
  const summaryProfitEl = document.getElementById("summaryProfit");
  const gameOverOverlayEl = document.getElementById("gameOverOverlay");
  const overlayCardEl = document.getElementById("overlayCard");
  const overlayBadgeEl = document.getElementById("overlayBadge");
  const overlayTitleEl = document.getElementById("overlayTitle");
  const overlayDescEl = document.getElementById("overlayDesc");
  const overlayDaysEl = document.getElementById("overlayDays");
  const overlayBalanceEl = document.getElementById("overlayBalance");
  const overlayProfitEl = document.getElementById("overlayProfit");
  const continueGameBtn = document.getElementById("continueGameBtn");
  const restartGameBtn = document.getElementById("restartGameBtn");
  const toolButtons = Array.from(document.querySelectorAll(".tool-btn[data-tool]"));
  const cancelPlantBtn = document.getElementById("cancelPlantBtn");
  const speedButtons = Array.from(document.querySelectorAll(".speed-btn"));

  // =========================================================================
  // UTILITAS DETERMINISTIK (SEEDED RANDOM UNTUK DEKORASI KONSISTEN)
  // =========================================================================
  function mulberry32(seed) {
    let a = seed;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // =========================================================================
  // INISIALISASI PETA, HUTAN PINUS, DAN KABUT
  // =========================================================================
  function initGrid() {
    const rand = mulberry32(2026);
    state.grid = [];
    state.tileVariants = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      const row = [];
      const varRow = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        row.push(null);
        // Buat perpaduan tanah & rumput alami di dalam grid 10x10
        const distFromCenter = Math.hypot(r - 4.5, c - 4.5);
        const isDirt = distFromCenter < 3.1 + (rand() - 0.5) * 1.4;
        varRow.push({
          isDirt,
          shade: (r + c) % 2,
          tuftX: 0.2 + rand() * 0.6,
          tuftY: 0.2 + rand() * 0.6,
          hasDetail: rand() > 0.52,
          detailRadius: 1.5 + rand() * 2.2,
        });
      }
      state.grid.push(row);
      state.tileVariants.push(varRow);
    }
  }

  function generateForestDecor() {
    const { width, height } = state.viewport;
    const { x, y, size, tileSize } = state.board;
    const rand = mulberry32(1337);

    // Margin aman di sekitar grid agar pohon pinus hanya berada di luar grid
    const clearingPad = Math.max(22, tileSize * 0.55);
    const leftBound = x - clearingPad;
    const rightBound = x + size + clearingPad;
    const topBound = y - clearingPad;
    const bottomBound = y + size + clearingPad;

    // Area jalan masuk di bagian bawah tengah agar tidak tertutup pohon
    const entranceHalfW = tileSize * 1.25;
    const centerX = x + size / 2;

    const pinePalettes = [
      ["#12281b", "#1a3825", "#234a31", "#2c5a3d"],
      ["#152d1f", "#1e3f2b", "#285238", "#326445"],
      ["#102419", "#173323", "#1f442f", "#29543b"],
      ["#183020", "#21422c", "#2c5539", "#366645"],
    ];

    state.pineTrees = [];
    const targetTrees = Math.min(140, Math.max(55, Math.floor((width * height) / 14000)));

    for (let i = 0; i < targetTrees * 3 && state.pineTrees.length < targetTrees; i++) {
      const tx = rand() * width;
      const ty = rand() * height;
      const baseHalfW = Math.max(12, Math.min(25, tileSize * (0.3 + rand() * 0.24)));
      const treeHeight = baseHalfW * (2.5 + rand() * 1.15);
      const layers = rand() > 0.45 ? 4 : 3;

      // Pastikan seluruh badan & pucuk pohon berada di luar area grid + padding
      const insideClearing =
        tx > leftBound - baseHalfW * 0.85 &&
        tx < rightBound + baseHalfW * 0.85 &&
        ty > topBound - baseHalfW * 0.3 &&
        ty < bottomBound + treeHeight * 0.72;

      const inEntrance =
        ty > bottomBound - 10 && Math.abs(tx - centerX) < entranceHalfW + baseHalfW * 0.9;

      if (insideClearing || inEntrance) continue;

      // Cek jarak minimal antar pohon agar tidak terlalu menumpuk
      let tooClose = false;
      for (let j = 0; j < state.pineTrees.length; j++) {
        const other = state.pineTrees[j];
        if (Math.hypot(tx - other.x, ty - other.y) < (baseHalfW + other.baseHalfW) * 0.95) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const paletteIdx = Math.floor(rand() * pinePalettes.length);
      state.pineTrees.push({
        x: tx,
        y: ty,
        baseHalfW,
        height: treeHeight,
        layers,
        colors: pinePalettes[paletteIdx],
        swayOffset: rand() * Math.PI * 2,
      });
    }

    // Urutkan berdasarkan Y agar tumpang tindih pohon tampak alami
    state.pineTrees.sort((a, b) => a.y - b.y);

    // Detail rumput & batu kecil di luar grid
    state.groundDetails = [];
    for (let i = 0; i < 90; i++) {
      const gx = rand() * width;
      const gy = rand() * height;
      if (gx > x && gx < x + size && gy > y && gy < y + size) continue;
      state.groundDetails.push({
        x: gx,
        y: gy,
        r: 2 + rand() * 4,
        isDirt: rand() > 0.65,
      });
    }

    // Lapisan kabut tipis Cikole yang melayang pelan
    state.mistClouds = [];
    const mistCount = 14;
    for (let i = 0; i < mistCount; i++) {
      state.mistClouds.push({
        x: rand() * width,
        y: rand() * height,
        rx: 110 + rand() * 170,
        ry: 38 + rand() * 62,
        speed: 5 + rand() * 11,
        alpha: 0.04 + rand() * 0.06,
      });
    }
  }

  function rebuildCabinPaths() {
    const cabins = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && (cell.type === "bobocabin" || cell.type === "standard" || cell.type === "deluxe")) {
          const center = tileToPixelCenter(r, c);
          cabins.push({ r, c, x: center.x, y: center.y });
        }
      }
    }

    const segments = [];
    if (cabins.length === 0) {
      state.cabinPathSegments = segments;
      if (threeState.initialized) syncCabinPaths3D();
      return;
    }

    // Hubungkan kabin terbawah ke pintu masuk bawah grid
    const gateTopX = state.board.x + state.board.size / 2;
    const gateTopY = state.board.y + state.board.size + 4;
    let closestToGate = cabins[0];
    let bestGateDist = Infinity;
    for (const cab of cabins) {
      const d = Math.hypot(cab.x - gateTopX, cab.y - gateTopY);
      if (d < bestGateDist) {
        bestGateDist = d;
        closestToGate = cab;
      }
    }
    segments.push({ x1: gateTopX, y1: gateTopY, x2: gateTopX, y2: closestToGate.y });
    segments.push({ x1: gateTopX, y1: closestToGate.y, x2: closestToGate.x, y2: closestToGate.y });

    // Hubungkan setiap kabin lainnya ke kabin terdekat yang sudah terhubung (minimum spanning tree)
    const connected = [closestToGate];
    const remaining = cabins.filter((c) => c !== closestToGate);
    while (remaining.length > 0) {
      let bestPair = null;
      let bestDist = Infinity;
      let bestRemIdx = 0;

      for (let i = 0; i < remaining.length; i++) {
        const a = remaining[i];
        for (const b of connected) {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < bestDist) {
            bestDist = d;
            bestPair = { a, b };
            bestRemIdx = i;
          }
        }
      }

      if (bestPair) {
        // Jalur tanah berbentuk siku halus mengikuti grid
        segments.push({ x1: bestPair.b.x, y1: bestPair.b.y, x2: bestPair.a.x, y2: bestPair.b.y });
        segments.push({ x1: bestPair.a.x, y1: bestPair.b.y, x2: bestPair.a.x, y2: bestPair.a.y });
        connected.push(bestPair.a);
        remaining.splice(bestRemIdx, 1);
      } else {
        break;
      }
    }

    state.cabinPathSegments = segments;
    if (threeState.initialized) syncCabinPaths3D();
  }

  // =========================================================================
  // RESIZE & SCALING CANVAS THREE.JS (devicePixelRatio + KAMERA ORTOGRAFIS)
  // =========================================================================
  function resizeCanvas() {
    const vv = window.visualViewport;
    const width = Math.round(vv ? vv.width : window.innerWidth);
    const height = Math.round(vv ? vv.height : window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, threeState.activeMaxPixelRatio);

    state.viewport.width = width;
    state.viewport.height = height;
    state.viewport.dpr = dpr;

    // Pertahankan koordinat logika board agar logika tamu & staf tidak berubah
    const topMargin = width < 720 ? 136 : 100;
    const bottomMargin = width < 720 ? 96 : 114;
    const sideMargin = width < 720 ? 20 : 48;

    const availW = Math.max(220, width - sideMargin * 2);
    const availH = Math.max(220, height - topMargin - bottomMargin);
    const boardSize = Math.floor(Math.min(availW, availH, 580));
    const tileSize = Math.floor(boardSize / GRID_SIZE);
    const exactSize = tileSize * GRID_SIZE;

    state.board.tileSize = tileSize;
    state.board.size = exactSize;
    state.board.x = Math.floor((width - exactSize) / 2);
    state.board.y = Math.floor(topMargin + (availH - exactSize) / 2);

    if (threeState.initialized && threeState.renderer && threeState.camera) {
      const aspect = width / Math.max(1, height);
      // Pastikan seluruh grid isometrik 10x10 muat baik di portrait maupun landscape
      const frustumSize = Math.max(17.5, 19.8 / Math.max(0.35, aspect));
      threeState.camera.left = (-frustumSize * aspect) / 2;
      threeState.camera.right = (frustumSize * aspect) / 2;
      threeState.camera.top = frustumSize / 2;
      threeState.camera.bottom = -frustumSize / 2;
      threeState.camera.updateProjectionMatrix();

      threeState.renderer.setPixelRatio(dpr);
      threeState.renderer.setSize(width, height, false);
    }

    generateForestDecor();
    rebuildCabinPaths();
    syncGuestsToBoard();
    syncStaffToBoard();
  }

  // =========================================================================
  // LOGIKA EKONOMI & SIMULASI HOTEL BOBOCABIN
  // =========================================================================
  function getNeighbors(r, c, includeDiagonals = true) {
    const results = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        if (!includeDiagonals && Math.abs(dr) + Math.abs(dc) > 1) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
          results.push({ r: nr, c: nc, cell: state.grid[nr][nc] });
        }
      }
    }
    return results;
  }

  function calculateTileDailyNet(r, c) {
    const cell = state.grid[r][c];
    if (!cell) return { income: 0, upkeep: 0, bonus: 0, net: 0 };

    const def = BUILDINGS[cell.type];
    let bonus = 0;

    if (def.isCabin) {
      const allNeighbors = getNeighbors(r, c, true);
      for (const n of allNeighbors) {
        if (!n.cell) continue;
        const nDef = BUILDINGS[n.cell.type];
        if (!nDef.bonusPerCabin) continue;
        if (nDef.orthogonalOnly) {
          const isOrtho = Math.abs(n.r - r) + Math.abs(n.c - c) === 1;
          if (isOrtho) bonus += nDef.bonusPerCabin;
        } else {
          bonus += nDef.bonusPerCabin;
        }
      }
    }

    const income = def.baseIncome + bonus;
    const upkeep = def.upkeep;
    return {
      income,
      upkeep,
      bonus,
      net: income - upkeep,
    };
  }

  function tileToPixelCenter(r, c) {
    return {
      x: state.board.x + (c + 0.5) * state.board.tileSize,
      y: state.board.y + (r + 0.5) * state.board.tileSize,
    };
  }

  function getEntrancePoint() {
    return {
      x: state.board.x + state.board.size / 2,
      y: state.viewport.height + 10,
    };
  }

  function getEntranceGatePoint() {
    return {
      x: state.board.x + state.board.size / 2,
      y: state.board.y + state.board.size + Math.max(16, state.board.tileSize * 0.38),
    };
  }

  function findCleanCabin() {
    const cleanCabins = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (
          cell &&
          cell.type === "bobocabin" &&
          cell.status === "clean" &&
          !cell.isBroken &&
          cell.reservedBy === null
        ) {
          cleanCabins.push({ r, c, cell });
        }
      }
    }
    if (cleanCabins.length === 0) return null;
    return cleanCabins[Math.floor(Math.random() * cleanCabins.length)];
  }

  const CAR_PALETTE = [0xd64545, 0x3b82f6, 0xf1f5f9, 0x64748b, 0xeab308];

  function getCarColorForGuest(guestId) {
    const rand = mulberry32(((guestId || 1) * 7919 + 17) >>> 0);
    return CAR_PALETTE[Math.floor(rand() * CAR_PALETTE.length)];
  }

  function isParkingZoneTile(r, c) {
    // Area parkir mobil & motor berada di dalam gerbang depan resort (2 baris paling depan, bagian tengah)
    return r >= GRID_SIZE - 2 && c >= 3 && c <= GRID_SIZE - 4;
  }

  function getParkingSlotWorldPos(slotIndex, vehicleType = "car") {
    const parkingZ = GRID_SIZE / 2 - 1.15;
    if (vehicleType === "moto") {
      const motoCount = ECONOMY.parking.motoSlots || 4;
      const motoSpacing = 0.66;
      const motoCenterX = 3.25;
      return {
        x: motoCenterX + (slotIndex - (motoCount - 1) / 2) * motoSpacing,
        z: parkingZ,
      };
    }
    const slots = Math.max(ECONOMY.parking.slots, state.parkingSlots || ECONOMY.parking.slots);
    const carSpacing = 1.05;
    const carCenterX = -2.65;
    return {
      x: carCenterX + (slotIndex - (slots - 1) / 2) * carSpacing,
      z: parkingZ,
    };
  }

  function getParkingEntryWorldPos() {
    return {
      x: 0.45,
      z: GRID_SIZE / 2 + 5.2,
    };
  }

  function getParkingWaitWorldPos(queueIdx) {
    const col = (queueIdx % 3) - 1;
    const row = Math.floor(queueIdx / 3);
    return {
      x: 0.45 + col * 0.9,
      z: GRID_SIZE / 2 + 2.4 + row * 1.15,
    };
  }

  function worldToPixel(wx, wz) {
    const tileSize = Math.max(1, state.board.tileSize || 48);
    const centerX = state.board.x + state.board.size / 2;
    const centerY = state.board.y + state.board.size / 2;
    return {
      x: centerX + wx * tileSize,
      y: centerY + wz * tileSize,
    };
  }

  function findFreeParkingSlot(vehicleType = "car") {
    const isMoto = vehicleType === "moto";
    const slots = isMoto
      ? ECONOMY.parking.motoSlots || 4
      : Math.max(ECONOMY.parking.slots, state.parkingSlots || ECONOMY.parking.slots);
    const occupied = new Set();
    for (const g of state.guests) {
      const gType = g.vehicleType || "car";
      if (
        gType === (isMoto ? "moto" : "car") &&
        (g.state === "parking_in" || g.state === "parked") &&
        typeof g.parkingSlot === "number"
      ) {
        occupied.add(g.parkingSlot);
      }
    }
    for (let i = 0; i < slots; i++) {
      if (!occupied.has(i)) return i;
    }
    return null;
  }

  // =========================================================================
  // FASE 1: EVENT HARIAN, RATING & ULASAN TAMU, MISI HARIAN, UPGRADE PARKIR
  // =========================================================================
  function getCurrentDailyEvent() {
    return DAILY_EVENTS[state.dailyEvent] || DAILY_EVENTS.normal;
  }

  function getParkingUpgradeCost() {
    const cur = state.parkingSlots || ECONOMY.parking.slots;
    if (cur >= ECONOMY.parking.maxSlots) return null;
    const idx = cur - ECONOMY.parking.slots;
    const costs = ECONOMY.parking.upgradeCosts || [300, 450, 600];
    return costs[Math.min(idx, costs.length - 1)];
  }

  function rebuildParkingLot3D() {
    if (!threeState.initialized || !threeState.parkingGroup) return;
    const grp = threeState.parkingGroup;
    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }

    const slotCount = Math.max(ECONOMY.parking.slots, state.parkingSlots || ECONOMY.parking.slots);
    const motoCount = ECONOMY.parking.motoSlots || 4;
    const parkingZ = GRID_SIZE / 2 - 1.15;
    const baseY = Math.max(0.02, getTerrainElevation(0, parkingZ));

    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.92 });
    const borderMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.85 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
    const motoLineMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    // 1. Area Parkir Mobil di dalam gerbang sisi kiri
    const carSpacing = 1.05;
    const carCenterX = -2.65;
    const carLotW = slotCount * carSpacing + 0.55;
    const carLotD = 1.85;

    const carAsphalt = new THREE.Mesh(new THREE.BoxGeometry(carLotW, 0.06, carLotD), asphaltMat);
    carAsphalt.position.set(carCenterX, baseY + 0.02, parkingZ);
    carAsphalt.receiveShadow = true;
    grp.add(carAsphalt);

    for (let i = 0; i <= slotCount; i++) {
      const lx = carCenterX + (i - slotCount / 2) * carSpacing;
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 1.32), lineMat);
      divider.position.set(lx, baseY + 0.055, parkingZ - 0.08);
      grp.add(divider);
    }
    const carFrontLine = new THREE.Mesh(
      new THREE.BoxGeometry(slotCount * carSpacing + 0.05, 0.012, 0.05),
      lineMat
    );
    carFrontLine.position.set(carCenterX, baseY + 0.055, parkingZ - 0.72);
    grp.add(carFrontLine);

    // Pembatas batu/kayu belakang parkiran mobil
    const carCurb = new THREE.Mesh(new THREE.BoxGeometry(carLotW + 0.1, 0.09, 0.1), borderMat);
    carCurb.position.set(carCenterX, baseY + 0.05, parkingZ - carLotD / 2);
    grp.add(carCurb);

    // 2. Area Parkir Khusus Motor di dalam gerbang sisi kanan (dengan kanopi teduh)
    const motoSpacing = 0.66;
    const motoCenterX = 3.25;
    const motoLotW = motoCount * motoSpacing + 0.55;
    const motoLotD = 1.55;

    const motoAsphalt = new THREE.Mesh(new THREE.BoxGeometry(motoLotW, 0.06, motoLotD), asphaltMat);
    motoAsphalt.position.set(motoCenterX, baseY + 0.02, parkingZ);
    motoAsphalt.receiveShadow = true;
    grp.add(motoAsphalt);

    for (let i = 0; i <= motoCount; i++) {
      const mx = motoCenterX + (i - motoCount / 2) * motoSpacing;
      const mDiv = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 1.05), motoLineMat);
      mDiv.position.set(mx, baseY + 0.055, parkingZ - 0.05);
      grp.add(mDiv);
    }
    const motoFrontLine = new THREE.Mesh(
      new THREE.BoxGeometry(motoCount * motoSpacing + 0.04, 0.012, 0.045),
      motoLineMat
    );
    motoFrontLine.position.set(motoCenterX, baseY + 0.055, parkingZ - 0.56);
    grp.add(motoFrontLine);

    // Kanopi kayu ringan peneduh parkiran motor
    const canopyPostMat = new THREE.MeshStandardMaterial({ color: 0x3f2d21, roughness: 0.85 });
    const canopyRoofMat = new THREE.MeshStandardMaterial({
      color: 0x2a4536,
      roughness: 0.72,
      transparent: true,
      opacity: 0.88,
    });
    const halfMW = motoLotW / 2 - 0.14;
    for (const px of [motoCenterX - halfMW, motoCenterX + halfMW]) {
      for (const pz of [parkingZ - 0.65, parkingZ + 0.58]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.88, 6), canopyPostMat);
        post.position.set(px, baseY + 0.46, pz);
        post.castShadow = true;
        grp.add(post);
      }
    }
    const motoRoof = new THREE.Mesh(new THREE.BoxGeometry(motoLotW + 0.18, 0.05, motoLotD + 0.1), canopyRoofMat);
    motoRoof.position.set(motoCenterX, baseY + 0.92, parkingZ - 0.02);
    motoRoof.rotation.x = 0.07;
    motoRoof.castShadow = true;
    grp.add(motoRoof);

    // Jalan penghubung aspal pendek dari gerbang ke area parkir dalam
    const innerDriveway = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.05, 2.3),
      new THREE.MeshStandardMaterial({ color: 0x464b52, roughness: 0.9 })
    );
    innerDriveway.position.set(0.45, baseY + 0.015, GRID_SIZE / 2 - 0.15);
    innerDriveway.receiveShadow = true;
    grp.add(innerDriveway);

    // Tiang gerbang kayu + lampu bollard hitam rendah khas Cikole di pintu masuk depan
    const gatePostMat = new THREE.MeshStandardMaterial({ color: 0x5c3c26, roughness: 0.9 });
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.55, metalness: 0.35 });
    const bollardGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe8a3,
      emissive: 0xffcf56,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    for (const gx of [-0.65, 1.55]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.11), gatePostMat);
      post.position.set(gx, 0.22, GRID_SIZE / 2 + 0.42);
      post.castShadow = true;
      grp.add(post);

      const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.075), bollardMat);
      bollard.position.set(gx + (gx < 0 ? -0.45 : 0.45), 0.12, GRID_SIZE / 2 + 0.55);
      bollard.castShadow = true;
      grp.add(bollard);

      const bollardLens = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.08), bollardGlowMat);
      bollardLens.position.set(gx + (gx < 0 ? -0.45 : 0.45), 0.21, GRID_SIZE / 2 + 0.55);
      grp.add(bollardLens);
    }

    // Plang ikonik "BOBOCABIN CIKOLE" hijau tua berhuruf putih di sisi kanan gerbang
    const tex = threeState.textures || {};
    const signGroup = new THREE.Group();
    const signPoleMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.55, metalness: 0.4 });
    for (const px of [-0.42, 0.42]) {
      const sPole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.05), signPoleMat);
      sPole.position.set(px, 0.34, 0);
      sPole.castShadow = true;
      signGroup.add(sPole);
    }
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.48, 0.06),
      [
        signPoleMat,
        signPoleMat,
        signPoleMat,
        signPoleMat,
        new THREE.MeshStandardMaterial({
          map: tex.bobocabinSign || null,
          color: tex.bobocabinSign ? 0xffffff : 0x165c3b,
          roughness: 0.55,
        }),
        new THREE.MeshStandardMaterial({ color: 0x144e32, roughness: 0.65 }),
      ]
    );
    signBoard.position.set(0, 0.64, 0);
    signBoard.castShadow = true;
    signGroup.add(signBoard);
    signGroup.position.set(2.95, 0, GRID_SIZE / 2 + 0.55);
    grp.add(signGroup);
  }

  function upgradeParkingSlots() {
    if (state.isVisiting) return;
    if (state.gameStatus !== "playing") return;
    const cost = getParkingUpgradeCost();
    if (cost === null) {
      showToast("Parkiran sudah mencapai kapasitas maksimal (6 slot)!");
      return;
    }
    if (state.balance < cost) {
      showToast(`Saldo tidak cukup! Butuh ${cost} untuk memperluas parkiran.`, true);
      return;
    }
    state.balance -= cost;
    state.parkingSlots = Math.min(ECONOMY.parking.maxSlots, (state.parkingSlots || 3) + 1);
    rebuildParkingLot3D();
    playSfx("upgrade");
    recordMissionProgress("build_or_upgrade", 1);
    showToast(`Parkiran diperluas menjadi ${state.parkingSlots} slot mobil! (-${cost})`);
    updateHUD();
    updateResortExtrasUI();
    saveProgress();
  }

  const GUEST_NAMES = [
    "Rina", "Budi", "Salsa", "Dimas", "Nadia", "Fajar",
    "Ayu", "Reza", "Putri", "Kevin", "Citra", "Andi",
  ];

  function addGuestReview(stars, text, guestName) {
    const clamped = Math.max(1, Math.min(5, stars));
    const total = state.rating * state.ratingCount + clamped;
    state.ratingCount = Math.min(80, state.ratingCount + 1);
    // Weighted rolling average agar perubahan rating terasa responsif
    state.rating = Math.max(1.0, Math.min(5.0, (state.rating * 0.86) + (clamped * 0.14)));
    if (state.ratingCount <= 8) {
      state.rating = Math.max(1.0, Math.min(5.0, total / state.ratingCount));
    }

    const name = guestName || GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)];
    state.reviews.unshift({
      name,
      stars: Math.round(clamped),
      text,
      day: state.day,
    });
    if (state.reviews.length > 6) {
      state.reviews.length = 6;
    }
    updateResortExtrasUI();
  }

  function computeGuestReviewForCheckout(cell, r, c, foodServed) {
    const variant = getCabinVariant(cell);
    const ev = getCurrentDailyEvent();
    const facilityBonus = getCabinFacilityBonus(r, c);
    let score = 3.8 + (ev.ratingBonus || 0);
    let praise = "Suasana hutan pinus Cikole tenang dan nyaman!";

    if (variant === "executive") {
      score += 0.9;
      praise = "Executive Cabin-nya super luas & megah, worth it banget!";
    } else if (variant === "deluxe_hottub") {
      score += 0.75;
      praise = "Berendam di Hot Tub hangat sambil lihat pinus, juara!";
    } else if (variant === "deluxe") {
      score += 0.45;
      praise = "Kabin Deluxe-nya terang, jendela panoramiknya keren!";
    }

    if (foodServed) {
      score += 0.3;
      praise = "Makanan hangat langsung diantar Koki ke kabin, mantap!";
    } else if (facilityBonus >= 15) {
      score += 0.35;
      praise = "Api unggun & fasilitas sekitarnya bikin betah nginep!";
    }

    if (state.weather === "rain" && variant === "standard") {
      score += 0.1;
      praise = "Hujan gerimis di Cikole bikin suasana kabin makin syahdu.";
    }

    const finalScore = Math.max(3.0, Math.min(5.0, score + (Math.random() - 0.35) * 0.35));
    addGuestReview(finalScore, praise);
  }

  function generateDailyMissions(dayNum) {
    const scale = Math.min(2.5, 1 + (Math.max(1, dayNum) - 1) * 0.18);
    const pool = [
      {
        id: `m_guests_${dayNum}`,
        type: "serve_guests",
        label: `Layani ${Math.max(3, Math.round(3 * scale))} tamu check-out`,
        target: Math.max(3, Math.round(3 * scale)),
        progress: 0,
        reward: Math.round(180 * scale),
        done: false,
      },
      {
        id: `m_income_${dayNum}`,
        type: "earn_income",
        label: `Raih pemasukan ${Math.round(250 * scale)} hari ini`,
        target: Math.round(250 * scale),
        progress: 0,
        reward: Math.round(160 * scale),
        done: false,
      },
      {
        id: `m_build_${dayNum}`,
        type: "build_or_upgrade",
        label: "Bangun/upgrade 1 kabin atau fasilitas",
        target: 1,
        progress: 0,
        reward: Math.round(200 * scale),
        done: false,
      },
      {
        id: `m_clean_${dayNum}`,
        type: "clean_cabins",
        label: `Bersihkan ${Math.max(2, Math.round(2 * scale))} kabin kotor`,
        target: Math.max(2, Math.round(2 * scale)),
        progress: 0,
        reward: Math.round(150 * scale),
        done: false,
      },
    ];
    // Pilih 2 misi bervariasi tiap hari berdasarkan nomor hari
    const first = pool[(dayNum - 1) % pool.length];
    const second = pool[(dayNum + 1) % pool.length];
    return [first, second];
  }

  function recordMissionProgress(type, amount = 1) {
    if (!state.dailyMissions || state.dailyMissions.length === 0) return;
    let changed = false;
    for (const m of state.dailyMissions) {
      if (m.done || m.type !== type) continue;
      m.progress = Math.min(m.target, (m.progress || 0) + amount);
      changed = true;
      if (m.progress >= m.target) {
        m.done = true;
        state.balance += m.reward;
        state.profit += m.reward;
        state.dayIncome += m.reward;
        state.dayProfit += m.reward;
        playSfx("coin");
        showToast(`🎯 Misi Selesai: ${m.label} (+${m.reward})`);
      }
    }
    if (changed) {
      updateResortExtrasUI();
      updateHUD();
    }
  }

  function updateResortExtrasUI() {
    if (ratingEl) {
      ratingEl.textContent = `★ ${state.rating.toFixed(1)}`;
      ratingEl.title = `Rating Resort ${state.rating.toFixed(1)}/5.0 (${state.ratingCount} ulasan)`;
    }

    if (eventBadgeEl) {
      const ev = getCurrentDailyEvent();
      if (ev.id === "normal") {
        eventBadgeEl.classList.add("hidden");
        eventBadgeEl.textContent = "";
      } else {
        eventBadgeEl.textContent = ev.shortBadge;
        eventBadgeEl.title = `${ev.label}: ${ev.desc}`;
        eventBadgeEl.classList.remove("hidden");
      }
    }

    if (upgradeParkingBtn) {
      const cur = state.parkingSlots || ECONOMY.parking.slots;
      const cost = getParkingUpgradeCost();
      if (cost === null) {
        upgradeParkingBtn.textContent = `🚗 Parkir Maks (${cur}/${ECONOMY.parking.maxSlots})`;
        upgradeParkingBtn.disabled = true;
        upgradeParkingBtn.title = "Kapasitas parkiran sudah maksimal";
      } else {
        upgradeParkingBtn.textContent = `🚗 Parkir ${cur}/${ECONOMY.parking.maxSlots} · +1 (${cost})`;
        upgradeParkingBtn.disabled = state.balance < cost;
        upgradeParkingBtn.title = `Perluas parkiran jadi ${cur + 1} slot mobil (Biaya ${cost})`;
      }
    }

    if (missionsBtnBadgeEl) {
      const missions = state.dailyMissions || [];
      const doneCount = missions.filter((m) => m.done).length;
      missionsBtnBadgeEl.textContent = `${doneCount}/${missions.length}`;
    }

    if (missionsModalRatingEl) {
      const avg = (state.rating || 4.2).toFixed(1);
      missionsModalRatingEl.textContent = `Rating Resort: ★ ${avg} · Hari ${state.day}`;
    }

    if (missionsListEl) {
      const missions = state.dailyMissions || [];
      if (missions.length === 0) {
        missionsListEl.innerHTML = '<li class="extras-empty">Belum ada misi aktif.</li>';
      } else {
        missionsListEl.innerHTML = missions
          .map(
            (m) =>
              `<li class="mission-item ${m.done ? "done" : ""}">
                <span class="mission-text">${m.done ? "✓ " : ""}${m.label}</span>
                <span class="mission-meta">${m.done ? `+${m.reward}` : `${m.progress}/${m.target} · +${m.reward}`}</span>
              </li>`
          )
          .join("");
      }
    }

    if (reviewsListEl) {
      const revs = (state.reviews || []).slice(0, 6);
      if (revs.length === 0) {
        reviewsListEl.innerHTML = '<li class="extras-empty">Belum ada ulasan tamu. Tunggu tamu selesai menginap!</li>';
      } else {
        reviewsListEl.innerHTML = revs
          .map((rv) => {
            const starStr = "★".repeat(rv.stars) + "☆".repeat(Math.max(0, 5 - rv.stars));
            return `<li class="review-item">
              <div class="review-head"><strong>${rv.name}</strong><span class="review-stars">${starStr}</span></div>
              <div class="review-body">"${rv.text}"</div>
            </li>`;
          })
          .join("");
      }
    }
  }

  // =========================================================================
  // FASE 2 & THEME SONG: WEB AUDIO ("LEMBAH PINUS CIKOLE") + AMBIENCE + SFX
  // =========================================================================
  const AUDIO_MUTE_KEY = "bobocabin_audio_muted";
  const MUSIC_MUTE_KEY = "bobocabin_music_muted";
  const audioState = {
    ctx: null,
    masterGain: null,
    breezeGain: null,
    rainGain: null,
    bgmGain: null,
    bgmFilter: null,
    bgmTimer: null,
    bgmStep: 0,
    bgmNextTime: 0,
    muted: (() => {
      try {
        return window.localStorage.getItem(AUDIO_MUTE_KEY) === "1";
      } catch {
        return false;
      }
    })(),
    musicMuted: (() => {
      try {
        return window.localStorage.getItem(MUSIC_MUTE_KEY) === "1";
      } catch {
        return false;
      }
    })(),
    initialized: false,
  };

  // Konversi notasi MIDI ke frekuensi Hz
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Komposisi Asli: "Lembah Pinus Cikole" (G Major, 76 BPM, 16 bar loop)
  // Progresi hangat ala akustik glamping pegunungan: Gmaj7 -> Em7 -> Cmaj7 -> D6 -> Bm7 -> Em7 -> Am7 -> D9sus4
  const BGM_STEP_SEC = 60 / 76 / 2; // 1/8 note (~0.395 detik)
  const BGM_CHORDS = [
    // Bagian A (Bar 1-8)
    { root: 43, arp: [55, 59, 62, 66, 62, 59, 62, 67] }, // Gmaj7
    { root: 40, arp: [52, 55, 59, 62, 59, 55, 59, 64] }, // Em7
    { root: 48, arp: [60, 64, 67, 71, 67, 64, 67, 72] }, // Cmaj7
    { root: 50, arp: [57, 62, 66, 69, 66, 62, 64, 66] }, // D6
    { root: 47, arp: [59, 62, 66, 69, 66, 62, 66, 71] }, // Bm7
    { root: 40, arp: [52, 55, 59, 64, 59, 55, 59, 62] }, // Em7
    { root: 45, arp: [57, 60, 64, 67, 64, 60, 64, 69] }, // Am7
    { root: 50, arp: [57, 62, 64, 69, 66, 62, 60, 57] }, // D9sus4 -> D7
    // Bagian B (Bar 9-16: lebih hangat & melayang)
    { root: 48, arp: [60, 64, 67, 71, 67, 64, 67, 71] }, // Cmaj7
    { root: 50, arp: [57, 62, 66, 69, 66, 62, 66, 69] }, // D6
    { root: 47, arp: [59, 62, 66, 71, 66, 62, 66, 69] }, // Bm7
    { root: 40, arp: [52, 55, 59, 64, 62, 59, 55, 59] }, // Em7
    { root: 45, arp: [57, 60, 64, 67, 64, 60, 64, 67] }, // Am7
    { root: 47, arp: [59, 62, 67, 71, 67, 62, 66, 62] }, // G/B
    { root: 48, arp: [60, 64, 67, 72, 69, 66, 62, 66] }, // C -> D
    { root: 43, arp: [55, 59, 62, 67, 66, 62, 59, 62] }, // Gmaj7 (resolusi lembut)
  ];

  // Melodi Suling / Flute Pegunungan Sunda (128 step = 16 bar x 8 step, null = istirahat)
  const BGM_MELODY = [
    // Bar 1 (Gmaj7)
    71, null, 74, null, 76, null, 74, 71,
    // Bar 2 (Em7)
    67, null, null, 69, 71, null, null, null,
    // Bar 3 (Cmaj7)
    72, null, 71, null, 69, null, 67, null,
    // Bar 4 (D6)
    69, null, null, null, null, null, 67, 69,
    // Bar 5 (Bm7)
    71, null, 74, null, 78, null, 76, 74,
    // Bar 6 (Em7)
    76, null, null, 74, 71, null, null, null,
    // Bar 7 (Am7)
    72, null, 71, 69, 67, null, 69, 71,
    // Bar 8 (D9sus4)
    69, null, null, null, null, null, null, null,
    // Bar 9 (Cmaj7 - Refrain hangat)
    76, null, 79, null, 78, null, 76, 74,
    // Bar 10 (D6)
    74, null, null, 71, 74, null, null, null,
    // Bar 11 (Bm7)
    76, null, 74, null, 71, null, 74, null,
    // Bar 12 (Em7)
    71, null, null, null, null, null, 69, 71,
    // Bar 13 (Am7)
    72, null, 74, null, 76, null, 74, 72,
    // Bar 14 (G/B)
    71, null, 69, null, 67, null, 71, null,
    // Bar 15 (C -> D)
    69, null, 71, null, 74, null, 72, 69,
    // Bar 16 (Gmaj7)
    67, null, null, null, null, null, null, null,
  ];

  // Aksen Kalimba Kayu Lembut di beberapa ketukan
  const BGM_KALIMBA = {
    4: 79, 12: 74, 20: 76, 28: 78, 36: 81, 44: 79, 52: 76, 60: 74,
    68: 83, 76: 81, 84: 78, 92: 79, 100: 76, 108: 79, 116: 81, 122: 79, 124: 74,
  };

  function playGuitarPluck(ctx, dest, time, midi, vel = 0.085) {
    const freq = midiToFreq(midi);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, time);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, time);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1650, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + 0.55);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.85);

    osc1.connect(filter);
    osc2.connect(osc2Gain).connect(filter);
    filter.connect(gain).connect(dest);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.9);
    osc2.stop(time + 0.9);
  }

  function playWarmPad(ctx, dest, time, rootMidi, durationSec) {
    const freqs = [midiToFreq(rootMidi), midiToFreq(rootMidi + 7)];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqs[i], time);
      const peak = i === 0 ? 0.055 : 0.032;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.45);
      gain.gain.setValueAtTime(peak * 0.85, time + durationSec - 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0005, time + durationSec);
      osc.connect(gain).connect(dest);
      osc.start(time);
      osc.stop(time + durationSec + 0.05);
    }
  }

  function playFluteNote(ctx, dest, time, midi, durationSec, vel = 0.075) {
    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    // Vibrato lembut khas suling bambu pegunungan
    vib.type = "sine";
    vib.frequency.setValueAtTime(5.1, time);
    vibGain.gain.setValueAtTime(0.0, time);
    vibGain.gain.linearRampToValueAtTime(3.2, time + 0.25);
    vib.connect(vibGain).connect(osc.frequency);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2100, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel, time + 0.09);
    gain.gain.setValueAtTime(vel * 0.86, time + Math.max(0.15, durationSec * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.0006, time + durationSec + 0.14);

    osc.connect(filter).connect(gain).connect(dest);
    osc.start(time);
    vib.start(time);
    osc.stop(time + durationSec + 0.18);
    vib.stop(time + durationSec + 0.18);
  }

  function playKalimbaNote(ctx, dest, time, midi, vel = 0.045) {
    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.95);
    osc.connect(gain).connect(dest);
    osc.start(time);
    osc.stop(time + 1.0);
  }

  function scheduleBgmStep(stepIdx, time) {
    const ctx = audioState.ctx;
    const dest = audioState.bgmFilter;
    if (!ctx || !dest) return;

    const totalSteps = BGM_CHORDS.length * 8;
    const s = stepIdx % totalSteps;
    const barIdx = Math.floor(s / 8);
    const beatInBar = s % 8;
    const chord = BGM_CHORDS[barIdx];
    const nightFactor = typeof getNightFactor === "function" ? getNightFactor() : 0;

    // 1. Pad hangat tiap awal bar
    if (beatInBar === 0) {
      playWarmPad(ctx, dest, time, chord.root, BGM_STEP_SEC * 8);
    }

    // 2. Petikan gitar akustik lembut di setiap 1/8 ketukan
    const arpMidi = chord.arp[beatInBar];
    if (arpMidi) {
      const accent = beatInBar === 0 ? 0.095 : beatInBar === 4 ? 0.075 : 0.058;
      playGuitarPluck(ctx, dest, time, arpMidi, accent);
    }

    // 3. Melodi suling pegunungan (sedikit lebih tenang di malam hari)
    const melMidi = BGM_MELODY[s];
    if (melMidi !== null && melMidi !== undefined) {
      let holdSteps = 1;
      while (holdSteps < 6 && BGM_MELODY[(s + holdSteps) % totalSteps] === null) {
        holdSteps++;
      }
      const melDur = Math.min(holdSteps, 4) * BGM_STEP_SEC * 0.92;
      const melVel = nightFactor > 0.45 ? 0.058 : 0.078;
      playFluteNote(ctx, dest, time, melMidi, melDur, melVel);
    }

    // 4. Kilau kalimba kayu lembut (lebih menonjol saat sore & malam)
    const kalMidi = BGM_KALIMBA[s];
    if (kalMidi) {
      const kalVel = nightFactor > 0.35 ? 0.058 : 0.036;
      playKalimbaNote(ctx, dest, time, kalMidi, kalVel);
    }
  }

  function startBgmScheduler() {
    if (audioState.bgmTimer || !audioState.ctx) return;
    audioState.bgmNextTime = audioState.ctx.currentTime + 0.08;
    audioState.bgmTimer = window.setInterval(() => {
      if (!audioState.ctx || audioState.ctx.state !== "running") return;
      if (audioState.muted || audioState.musicMuted) {
        audioState.bgmNextTime = audioState.ctx.currentTime + 0.08;
        return;
      }
      const lookAhead = 0.25;
      if (audioState.bgmNextTime < audioState.ctx.currentTime - 0.5) {
        audioState.bgmNextTime = audioState.ctx.currentTime + 0.05;
      }
      while (audioState.bgmNextTime < audioState.ctx.currentTime + lookAhead) {
        scheduleBgmStep(audioState.bgmStep, audioState.bgmNextTime);
        audioState.bgmStep = (audioState.bgmStep + 1) % (BGM_CHORDS.length * 8);
        audioState.bgmNextTime += BGM_STEP_SEC;
      }
    }, 80);
  }

  function updateAudioButtonUI() {
    if (audioToggleBtn) {
      audioToggleBtn.textContent = audioState.muted ? "🔇" : "🔊";
      audioToggleBtn.classList.toggle("muted", audioState.muted);
      audioToggleBtn.title = audioState.muted
        ? "Suara dibisukan (klik untuk aktifkan)"
        : "Suara aktif (klik untuk bisukan)";
    }
    if (musicToggleBtn) {
      const off = audioState.muted || audioState.musicMuted;
      musicToggleBtn.textContent = off ? "🎵" : "🎵";
      musicToggleBtn.classList.toggle("muted", off);
      musicToggleBtn.title = audioState.musicMuted
        ? "Theme Song dimatikan (klik untuk putar)"
        : "Theme Song 'Lembah Pinus Cikole' aktif (klik untuk matikan)";
    }
  }

  function ensureAudioContext() {
    if (audioState.initialized) {
      if (audioState.ctx && audioState.ctx.state === "suspended" && !audioState.muted) {
        audioState.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = audioState.muted ? 0 : 0.48;
      masterGain.connect(ctx.destination);

      // Buffer noise lembut 2 detik untuk suara angin hutan & hujan
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = data[i];
        data[i] *= 2.4;
      }

      // 1. Ambience angin hutan pinus (lowpass lembut)
      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = noiseBuffer;
      breezeSrc.loop = true;
      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = "lowpass";
      breezeFilter.frequency.value = 340;
      const breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.09;
      breezeSrc.connect(breezeFilter).connect(breezeGain).connect(masterGain);
      breezeSrc.start();

      // 2. Ambience hujan gemericik (bandpass, fade-in saat hujan)
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 1150;
      rainFilter.Q.value = 0.7;
      const rainGain = ctx.createGain();
      rainGain.gain.value = state.weather === "rain" ? 0.24 : 0.0;
      rainSrc.connect(rainFilter).connect(rainGain).connect(masterGain);
      rainSrc.start();

      // 3. Bus Theme Song "Lembah Pinus Cikole" dengan filter hangat + echo lembah lembut
      const bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = "lowpass";
      bgmFilter.frequency.value = 2800;

      const bgmGain = ctx.createGain();
      bgmGain.gain.value = audioState.musicMuted ? 0 : 0.85;

      const echoDelay = ctx.createDelay(1.0);
      echoDelay.delayTime.value = 0.34;
      const echoFeedback = ctx.createGain();
      echoFeedback.gain.value = 0.26;
      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = "lowpass";
      echoFilter.frequency.value = 1400;
      const echoWet = ctx.createGain();
      echoWet.gain.value = 0.28;

      bgmFilter.connect(bgmGain).connect(masterGain);
      bgmFilter.connect(echoDelay);
      echoDelay.connect(echoFilter).connect(echoFeedback).connect(echoDelay);
      echoFilter.connect(echoWet).connect(bgmGain);

      audioState.ctx = ctx;
      audioState.masterGain = masterGain;
      audioState.breezeGain = breezeGain;
      audioState.rainGain = rainGain;
      audioState.bgmGain = bgmGain;
      audioState.bgmFilter = bgmFilter;
      audioState.initialized = true;
      startBgmScheduler();
    } catch {
      // Abaikan jika browser memblokir Web Audio
    }
  }

  function updateAudioAmbience() {
    if (!audioState.initialized || !audioState.ctx) return;
    const now = audioState.ctx.currentTime;
    const targetMaster = audioState.muted ? 0 : 0.48;
    audioState.masterGain.gain.setTargetAtTime(targetMaster, now, 0.18);
    const targetRain = state.weather === "rain" ? 0.24 : 0.0;
    audioState.rainGain.gain.setTargetAtTime(targetRain, now, 0.5);
    if (audioState.bgmGain) {
      const targetBgm = audioState.musicMuted ? 0 : 0.85;
      audioState.bgmGain.gain.setTargetAtTime(targetBgm, now, 0.25);
    }
    if (audioState.bgmFilter) {
      const nightFactor = typeof getNightFactor === "function" ? getNightFactor() : 0;
      const targetCut = nightFactor > 0.35 ? 1950 : 2850;
      audioState.bgmFilter.frequency.setTargetAtTime(targetCut, now, 0.8);
    }
  }

  function toggleAudioMute() {
    audioState.muted = !audioState.muted;
    try {
      window.localStorage.setItem(AUDIO_MUTE_KEY, audioState.muted ? "1" : "0");
    } catch {}
    if (!audioState.muted) {
      ensureAudioContext();
    }
    updateAudioAmbience();
    updateAudioButtonUI();
    showToast(audioState.muted ? "🔇 Semua suara dibisukan" : "🔊 Suara & musik Cikole aktif");
  }

  function toggleMusicMute() {
    audioState.musicMuted = !audioState.musicMuted;
    try {
      window.localStorage.setItem(MUSIC_MUTE_KEY, audioState.musicMuted ? "1" : "0");
    } catch {}
    if (!audioState.musicMuted) {
      if (audioState.muted) {
        audioState.muted = false;
        try {
          window.localStorage.setItem(AUDIO_MUTE_KEY, "0");
        } catch {}
      }
      ensureAudioContext();
    }
    updateAudioAmbience();
    updateAudioButtonUI();
    showToast(
      audioState.musicMuted
        ? "🎵 Theme Song dimatikan"
        : "🎵 Memutar Theme Song: Lembah Pinus Cikole"
    );
  }

  function playSfx(kind) {
    if (audioState.muted) return;
    if (!audioState.initialized) return;
    const ctx = audioState.ctx;
    if (!ctx || ctx.state !== "running") return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain).connect(audioState.masterGain);

      if (kind === "coin") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(784, now);
        osc.frequency.exponentialRampToValueAtTime(1175, now + 0.09);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (kind === "build") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (kind === "upgrade") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.07);
        osc.frequency.setValueAtTime(784, now + 0.14);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.32);
      } else if (kind === "error") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.linearRampToValueAtTime(145, now + 0.12);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch {}
  }

  function setPhotoMode(enabled) {
    const isOn = Boolean(enabled);
    document.body.classList.toggle("photo-mode", isOn);
    if (isOn) {
      closeBuildConfirm();
      if (tileTooltipEl) tileTooltipEl.classList.add("hidden");
    }
  }

  function spawnDepartingCar(fromX, fromZ, color, vehicleType = "car") {
    const entry = getParkingEntryWorldPos();
    state.departingCars.push({
      id: `dep_${state.nextCarId++}`,
      fromX,
      fromZ,
      toX: entry.x,
      toZ: entry.z,
      progress: 0,
      duration: ECONOMY.parking.driveOutSeconds,
      color,
      vehicleType,
    });
  }

  function spawnGuest() {
    const start = getEntrancePoint();
    const jitterX = (Math.random() - 0.5) * Math.max(14, state.board.tileSize * 0.5);
    const guestColors = ["#f4c95d", "#e8a87c", "#9cc5a1", "#e6d3a7", "#f2b880"];
    const id = state.nextGuestId++;
    const available = findCleanCabin();

    if (available) {
      available.cell.reservedBy = id;
      const targetPos = tileToPixelCenter(available.r, available.c);
      const vehicleType = Math.random() < 0.42 ? "moto" : "car";
      const freeSlot = findFreeParkingSlot(vehicleType);
      const carColor = getCarColorForGuest(id);
      const entryWorld = getParkingEntryWorldPos();
      const entryPx = worldToPixel(entryWorld.x, entryWorld.z);

      state.guests.push({
        id,
        x: entryPx.x,
        y: entryPx.y,
        targetX: targetPos.x,
        targetY: targetPos.y,
        speed: 40 + Math.random() * 14,
        state: freeSlot !== null ? "parking_in" : "parking_wait",
        cabin: { r: available.r, c: available.c },
        vehicleType,
        parkingSlot: freeSlot,
        parkingProgress: 0,
        parkTimer: ECONOMY.parking.parkSeconds,
        parkingWaitTimer: 0,
        carFromX: entryWorld.x,
        carFromZ: entryWorld.z,
        carColor,
        stayDuration: 0,
        stayTimer: 0,
        waitTimer: 0,
        paid: false,
        color: guestColors[Math.floor(Math.random() * guestColors.length)],
        bobPhase: Math.random() * Math.PI * 2,
      });
    } else {
      // Tidak ada kabin kosong & bersih -> beri notif jika semua kabin kotor/rusak
      let totalCabins = 0;
      let dirtyCabins = 0;
      let brokenCabins = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = state.grid[r][c];
          if (cell && cell.type === "bobocabin") {
            totalCabins++;
            if (cell.isBroken) brokenCabins++;
            else if (cell.status === "dirty") dirtyCabins++;
          }
        }
      }
      if (totalCabins > 0 && state.elapsedTime - state.lastAlertToastAt >= 12) {
        if (dirtyCabins === totalCabins) {
          state.lastAlertToastAt = state.elapsedTime;
          showToast("Kabin kotor semua! Pelanggan baru tidak bisa check-in.", true);
        } else if (brokenCabins === totalCabins) {
          state.lastAlertToastAt = state.elapsedTime;
          showToast("Semua kabin rusak! Pelanggan baru tidak bisa check-in.", true);
        } else if (dirtyCabins + brokenCabins === totalCabins) {
          state.lastAlertToastAt = state.elapsedTime;
          showToast("Semua kabin kotor/rusak! Pelanggan baru tidak bisa check-in.", true);
        }
      }

      const gate = getEntranceGatePoint();
      state.guests.push({
        id,
        x: start.x + jitterX,
        y: start.y,
        targetX: gate.x + jitterX * 0.5,
        targetY: gate.y,
        speed: 38 + Math.random() * 12,
        state: "to_entrance",
        cabin: null,
        parkingSlot: null,
        parkingProgress: 0,
        parkTimer: 0,
        parkingWaitTimer: 0,
        carColor: getCarColorForGuest(id),
        stayDuration: 0,
        stayTimer: 0,
        waitTimer: 0,
        paid: false,
        color: "#b7c4ba",
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  function releaseGuestFromTile(r, c) {
    const exit = getEntrancePoint();
    for (const g of state.guests) {
      if (g.cabin && g.cabin.r === r && g.cabin.c === c) {
        if (
          (g.state === "parking_in" || g.state === "parked") &&
          typeof g.parkingSlot === "number"
        ) {
          const sp = getParkingSlotWorldPos(g.parkingSlot);
          spawnDepartingCar(sp.x, sp.z, g.carColor || getCarColorForGuest(g.id));
          g.parkingSlot = null;
        }
        g.cabin = null;
        g.state = "leaving";
        g.targetX = exit.x;
        g.targetY = exit.y + 16;
      }
    }
  }

  function syncGuestsToBoard() {
    const exit = getEntrancePoint();
    const gate = getEntranceGatePoint();
    for (const g of state.guests) {
      if (g.cabin) {
        const pos = tileToPixelCenter(g.cabin.r, g.cabin.c);
        g.targetX = pos.x;
        g.targetY = pos.y;
        if (g.state === "staying") {
          g.x = pos.x;
          g.y = pos.y;
        }
      } else if (g.state === "to_entrance") {
        g.targetX = gate.x;
        g.targetY = gate.y;
      } else if (g.state === "leaving") {
        g.targetX = exit.x;
        g.targetY = exit.y + 16;
      }
    }
  }

  // =========================================================================
  // STAF HOUSEKEEPING (REKRUT 300, GAJI 50/HARI)
  // =========================================================================
  function getStaffStandbyPoint(index) {
    const gate = getEntranceGatePoint();
    const spread = ((index % 5) - 2) * 20;
    return {
      x: gate.x + spread,
      y: gate.y - 4,
    };
  }

  function findDirtyCabin(fromX, fromY) {
    let best = null;
    let bestDist = Infinity;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (
          cell &&
          cell.type === "bobocabin" &&
          cell.status === "dirty" &&
          cell.assignedStaffId === null
        ) {
          const pos = tileToPixelCenter(r, c);
          const dist = Math.hypot(pos.x - fromX, pos.y - fromY);
          if (dist < bestDist) {
            bestDist = dist;
            best = { r, c, cell, pos };
          }
        }
      }
    }
    return best;
  }

  function findOccupiedCabinForService(fromX, fromY) {
    let best = null;
    let bestDist = Infinity;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (
          cell &&
          cell.type === "bobocabin" &&
          cell.status === "occupied" &&
          !cell.roomServiceDelivered &&
          cell.assignedServiceStaffId === null
        ) {
          const pos = tileToPixelCenter(r, c);
          const dist = Math.hypot(pos.x - fromX, pos.y - fromY);
          if (dist < bestDist) {
            bestDist = dist;
            best = { r, c, cell, pos };
          }
        }
      }
    }
    return best;
  }

  function findBrokenCabin(fromX, fromY) {
    let best = null;
    let bestDist = Infinity;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (
          cell &&
          cell.type === "bobocabin" &&
          cell.isBroken &&
          cell.assignedTechId === null
        ) {
          const pos = tileToPixelCenter(r, c);
          const dist = Math.hypot(pos.x - fromX, pos.y - fromY);
          if (dist < bestDist) {
            bestDist = dist;
            best = { r, c, cell, pos };
          }
        }
      }
    }
    return best;
  }

  function getOutdoorGardenPoint() {
    const { x, y, size, tileSize } = state.board;
    const pad = Math.max(24, tileSize * 0.65);
    const side = Math.floor(Math.random() * 4);
    if (side === 0) {
      return { x: x + Math.random() * size, y: Math.max(24, y - pad) };
    }
    if (side === 1) {
      return { x: x + size + pad, y: y + Math.random() * size };
    }
    if (side === 2) {
      return { x: x + Math.random() * size, y: Math.min(state.viewport.height - 96, y + size + pad) };
    }
    return { x: Math.max(24, x - pad), y: y + Math.random() * size };
  }

  function getReceptionCount() {
    let count = 0;
    for (const s of state.staff) {
      if (s.role === "reception") count++;
    }
    return count;
  }

  function getTotalStaffDailyWage() {
    let total = 0;
    for (const s of state.staff) {
      total += s.wage;
    }
    return total;
  }

  function hasAnyFacility(types) {
    if (!types || types.length === 0) return true;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r] ? state.grid[r][c] : null;
        if (cell && types.includes(cell.type)) return true;
      }
    }
    return false;
  }

  function findFirstFacilityTile(types) {
    if (!types || types.length === 0) return null;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r] ? state.grid[r][c] : null;
        if (cell && types.includes(cell.type)) return { r, c };
      }
    }
    return null;
  }

  function getStaffStandbyPointForRole(roleId, staffIdx) {
    const roleDef = STAFF_ROLES[roleId];
    if (roleDef && roleDef.requiredFacility) {
      const tile = findFirstFacilityTile(roleDef.requiredFacility);
      if (tile) {
        const center = tileToPixelCenter(tile.r, tile.c);
        const jitter = ((staffIdx % 3) - 1) * 8;
        return {
          x: center.x + jitter,
          y: center.y + state.board.tileSize * 0.25,
        };
      }
    }
    return getStaffStandbyPoint(staffIdx);
  }

  function updateHireButtonsState() {
    for (const btn of hireRoleButtons) {
      const roleId = btn.dataset.hireRole;
      const roleDef = STAFF_ROLES[roleId];
      if (!roleDef) continue;
      const unlocked = hasAnyFacility(roleDef.requiredFacility);
      btn.classList.toggle("locked", !unlocked);
      btn.setAttribute("aria-disabled", unlocked ? "false" : "true");

      const metaEl = btn.querySelector(".hire-meta");
      if (metaEl) {
        if (unlocked) {
          metaEl.innerHTML = `${roleDef.cost} · <span class="hire-wage">${roleDef.wage}/hr</span>`;
        } else {
          metaEl.innerHTML = `<span class="hire-lock-note">Butuh ${roleDef.requiredLabel}</span>`;
        }
      }
    }
  }

  function updateResortAlerts() {
    if (!resortAlertBannerEl) return;

    let totalCabins = 0;
    let dirtyCabins = 0;
    let brokenCabins = 0;
    let cleanCabins = 0;
    let occupiedCabins = 0;
    let wiltedPlants = 0;

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r] ? state.grid[r][c] : null;
        if (!cell) continue;
        if (cell.type === "bobocabin") {
          totalCabins++;
          if (cell.isBroken) brokenCabins++;
          else if (cell.status === "dirty") dirtyCabins++;
          else if (cell.status === "occupied") occupiedCabins++;
          else if (cell.status === "clean") cleanCabins++;
        } else if (isPlantType(cell.type) && isPlantWilted(cell)) {
          wiltedPlants++;
        }
      }
    }

    const waitingParking = state.guests.filter((g) => g.state === "parking_wait").length;
    const hasHK = state.staff.some((s) => s.role === "housekeeping");
    const hasTech = state.staff.some((s) => s.role === "technician");
    const hasGardener = state.staff.some((s) => s.role === "gardener");

    let text = "";
    let level = "warn";

    if (totalCabins > 0 && dirtyCabins === totalCabins) {
      text = "⚠ Semua kabin kotor! Pelanggan baru tidak bisa check-in.";
      level = "danger";
    } else if (totalCabins > 0 && brokenCabins === totalCabins) {
      text = "🔧 Semua kabin rusak! Pelanggan tidak bisa check-in. Rekrut Technician.";
      level = "danger";
    } else if (totalCabins > 0 && cleanCabins === 0 && occupiedCabins === 0 && dirtyCabins + brokenCabins === totalCabins) {
      text = "⚠ Semua kabin kotor/rusak! Pelanggan baru tidak bisa check-in.";
      level = "danger";
    } else if (brokenCabins > 0 && !hasTech) {
      text = hasAnyFacility(["technician_room"])
        ? `🔧 ${brokenCabins} kabin rusak! Rekrut Technician untuk memperbaiki.`
        : `🔧 ${brokenCabins} kabin rusak! Bangun Ruang Teknisi & rekrut Technician.`;
      level = "danger";
    } else if (dirtyCabins > 0 && cleanCabins === 0 && !hasHK) {
      text = hasAnyFacility(["housekeeping_room"])
        ? `🧹 ${dirtyCabins} kabin kotor! Klik kabin untuk bersihkan atau rekrut Housekeeping.`
        : `🧹 ${dirtyCabins} kabin kotor! Klik kabin untuk bersihkan atau bangun Ruang HK.`;
      level = "warn";
    } else if (waitingParking > 0) {
      text = `🚗 Parkiran penuh! ${waitingParking} tamu sedang menunggu di luar gerbang.`;
      level = "warn";
    } else if (wiltedPlants > 0 && !hasGardener) {
      text = `🌿 ${wiltedPlants} tanaman layu! Rekrut Gardener untuk merawatnya.`;
      level = "warn";
    }

    if (!text) {
      resortAlertBannerEl.classList.add("hidden");
      resortAlertBannerEl.classList.remove("danger", "warn");
      resortAlertBannerEl.textContent = "";
    } else {
      resortAlertBannerEl.textContent = text;
      resortAlertBannerEl.classList.remove("hidden", "danger", "warn");
      resortAlertBannerEl.classList.add(level);
    }
  }

  function hireStaff(roleId = "housekeeping") {
    if (state.isVisiting) return;
    if (state.gameStatus !== "playing") return;
    const roleDef = STAFF_ROLES[roleId];
    if (!roleDef) return;

    if (roleDef.requiredFacility && !hasAnyFacility(roleDef.requiredFacility)) {
      showToast(
        `Bangun ${roleDef.requiredLabel} terlebih dahulu sebelum merekrut ${roleDef.label}!`,
        true
      );
      return;
    }

    if (state.balance < roleDef.cost) {
      showToast(
        `Saldo tidak cukup! Butuh ${roleDef.cost} untuk merekrut ${roleDef.label}.`,
        true
      );
      return;
    }

    state.balance -= roleDef.cost;
    const id = state.nextStaffId++;
    state.roleCounters[roleId] = (state.roleCounters[roleId] || 0) + 1;
    const standby = getStaffStandbyPointForRole(roleId, state.staff.length);

    const member = {
      id,
      role: roleId,
      roleLabel: roleDef.label,
      name: `${roleDef.label} #${state.roleCounters[roleId]}`,
      wage: roleDef.wage,
      color: roleDef.color,
      x: standby.x,
      y: standby.y,
      targetX: standby.x,
      targetY: standby.y,
      speed: roleDef.speed,
      state: "idle", // "idle" | "moving" | "working"
      statusLabel: "Siaga",
      cabin: null,
      workTimer: 0,
      workDuration: CLEANING_DURATION_SEC,
      idleCooldown: 0.4,
      bobPhase: Math.random() * Math.PI * 2,
    };

    state.staff.push(member);
    addFloatingText(standby.x, standby.y - 12, `-${roleDef.cost}`, "#f5cba7");
    showToast(`${member.name} direkrut! Biaya ${roleDef.cost}, gaji ${roleDef.wage}/hari.`);
    updateHUD();
    updateStaffPanel();
    updateResortAlerts();
  }

  function releaseStaffFromTile(r, c) {
    for (let i = 0; i < state.staff.length; i++) {
      const s = state.staff[i];
      if (s.cabin && s.cabin.r === r && s.cabin.c === c) {
        s.cabin = null;
        s.state = "idle";
        s.statusLabel = "Siaga";
        s.workTimer = 0;
        const standby = getStaffStandbyPointForRole(s.role, i);
        s.targetX = standby.x;
        s.targetY = standby.y;
      }
    }
    updateStaffPanel();
  }

  function syncStaffToBoard() {
    for (let i = 0; i < state.staff.length; i++) {
      const s = state.staff[i];
      if (s.cabin) {
        const pos = tileToPixelCenter(s.cabin.r, s.cabin.c);
        s.targetX = pos.x;
        s.targetY = pos.y;
        if (s.state === "working") {
          s.x = pos.x;
          s.y = pos.y;
        }
      } else if (s.role !== "gardener" || s.state === "idle") {
        const standby = getStaffStandbyPointForRole(s.role, i);
        s.targetX = standby.x;
        s.targetY = standby.y;
      }
    }
  }

  function updateStaffPanel() {
    updateHireButtonsState();
    const roleCounts = {};
    for (const s of state.staff) {
      roleCounts[s.role] = (roleCounts[s.role] || 0) + 1;
    }
    hireRoleButtons.forEach((btn) => {
      const roleId = btn.dataset.hireRole;
      const nameWrap = btn.querySelector(".hire-role-name");
      if (!nameWrap) return;
      let pill = nameWrap.querySelector(".hire-count-pill");
      const count = roleCounts[roleId] || 0;
      if (count > 0) {
        if (!pill) {
          pill = document.createElement("span");
          pill.className = "hire-count-pill";
          nameWrap.appendChild(pill);
        }
        pill.textContent = String(count);
      } else if (pill) {
        pill.remove();
      }
    });
    if (!staffCountEl || !staffListEl) return;
    staffCountEl.textContent = `${state.staff.length} Staf`;
    if (staffTotalWageEl) {
      staffTotalWageEl.textContent = `Total gaji: ${getTotalStaffDailyWage()}/hari`;
    }

    if (state.staff.length === 0) {
      staffListEl.innerHTML = '<li class="staff-empty">Belum ada staf direkrut.</li>';
      return;
    }

    let html = "";
    for (const s of state.staff) {
      let statusText = s.statusLabel || "Siaga";
      if (s.state === "working" && s.workDuration > 0 && s.role !== "reception" && s.role !== "chef") {
        const pct = Math.min(
          100,
          Math.max(0, Math.round((1 - s.workTimer / s.workDuration) * 100))
        );
        statusText = `${s.statusLabel} ${pct}%`;
      }

      html += `<li class="staff-item">
        <span class="staff-name-wrap">
          <span class="staff-dot role-${s.role}"></span>
          <span>${s.name}</span>
        </span>
        <span class="staff-status-text ${s.state}">${statusText}</span>
      </li>`;
    }
    staffListEl.innerHTML = html;
  }

  function updateDailySummaryCard() {
    const staffWages = getTotalStaffDailyWage();
    const cabinMaintenance = countCabins() * CABIN_DAILY_MAINTENANCE;
    const todayExpense = staffWages + cabinMaintenance;
    const todayIncome = state.dayIncome;
    const todayProfit = todayIncome - todayExpense;

    if (todaySummaryEl) {
      const todaySign = todayProfit >= 0 ? "+" : "";
      todaySummaryEl.innerHTML =
        `<span>H${state.day}: <strong class="summary-val income">+${todayIncome}</strong> · ` +
        `<strong class="summary-val expense">-${todayExpense}</strong></span>` +
        `<span class="today-profit ${todayProfit > 0 ? "positive" : todayProfit < 0 ? "negative" : ""}">` +
        `Profit ${todaySign}${todayProfit}</span>`;
    }

    if (!summaryTitleEl) return;
    const summary = state.lastDaySummary;
    const showLastCompleted = Boolean(summary && state.dayIncome === 0 && state.dayProgress < 0.15);

    if (showLastCompleted) {
      summaryTitleEl.textContent = `Ringkasan Hari ${summary.day}`;
      summaryDetailEl.textContent = `Gaji ${summary.staffWages} · Rawat ${summary.cabinMaintenance}`;
      summaryIncomeEl.textContent = `+${summary.income}`;
      summaryExpenseEl.textContent = `-${summary.expense}`;

      const sign = summary.profit >= 0 ? "+" : "";
      summaryProfitEl.textContent = `${sign}${summary.profit}`;
      summaryProfitEl.classList.remove("positive", "negative");
      if (summary.profit > 0) summaryProfitEl.classList.add("positive");
      else if (summary.profit < 0) summaryProfitEl.classList.add("negative");
      return;
    }

    summaryTitleEl.textContent = `Hari ${state.day} (Berjalan)`;
    const lastNote = summary
      ? ` · H${summary.day} ${summary.profit >= 0 ? "+" : ""}${summary.profit}`
      : "";
    summaryDetailEl.textContent = `Gaji ${staffWages} · Rawat ${cabinMaintenance}${lastNote}`;
    summaryIncomeEl.textContent = `+${todayIncome}`;
    summaryExpenseEl.textContent = `-${todayExpense}`;

    const sign = todayProfit >= 0 ? "+" : "";
    summaryProfitEl.textContent = `${sign}${todayProfit}`;
    summaryProfitEl.classList.remove("positive", "negative");
    if (todayProfit > 0) summaryProfitEl.classList.add("positive");
    else if (todayProfit < 0) summaryProfitEl.classList.add("negative");
  }

  function showEndGameOverlay(status) {
    closeBuildConfirm();
    state.gameStatus = status;
    const isWin = status === "won";

    overlayCardEl.classList.remove("won", "lost");
    overlayCardEl.classList.add(status);
    overlayBadgeEl.textContent = isWin ? "TARGET TERCAPAI" : "KALAH";
    overlayTitleEl.textContent = isWin ? "Selamat, Target Tercapai!" : "Resort Bangkrut!";
    overlayDescEl.textContent = isWin
      ? `Profit total Bobocabin Cikole mencapai ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")}! Kamu tetap bisa melanjutkan membangun resort.`
      : "Saldo resort turun di bawah 0 setelah memotong gaji staf dan biaya perawatan.";

    overlayDaysEl.textContent = state.day;
    overlayBalanceEl.textContent = Math.round(state.balance).toLocaleString("id-ID");
    overlayProfitEl.textContent = `${state.profit >= 0 ? "+" : ""}${state.profit.toLocaleString("id-ID")}`;

    if (continueGameBtn) {
      continueGameBtn.classList.toggle("hidden", !isWin);
    }
    if (restartGameBtn) {
      restartGameBtn.textContent = isWin ? "Mulai Baru" : "Main Lagi";
    }

    gameOverOverlayEl.classList.remove("hidden");
  }

  function continueAfterGoal() {
    state.goalReached = true;
    state.gameStatus = "playing";
    gameOverOverlayEl.classList.add("hidden");
    if (goalBadgeEl) {
      goalBadgeEl.textContent = `Target ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")} ✓`;
    }
    updateHUD();
    showToast(`Target ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")} tercapai! Lanjutkan membangun resort.`);
  }

  function checkWinLose() {
    if (state.gameStatus !== "playing") return true;

    if (state.balance < 0) {
      showEndGameOverlay("lost");
      return true;
    }

    if (!state.goalReached && state.profit >= WIN_TOTAL_PROFIT) {
      state.goalReached = true;
      if (goalBadgeEl) {
        goalBadgeEl.textContent = `Target ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")} ✓`;
      }
      showEndGameOverlay("won");
      return true;
    }

    return false;
  }

  // =========================================================================
  // SIMPAN & MUAT PROGRES (localStorage)
  // =========================================================================
  function hasSavedProgress() {
    try {
      return Boolean(window.localStorage.getItem(SAVE_STORAGE_KEY));
    } catch {
      return false;
    }
  }

  function updateSaveButtons() {
    const saved = hasSavedProgress();
    const title = saved
      ? "Muat progres terakhir dari localStorage"
      : "Belum ada progres tersimpan di localStorage";
    for (const btn of [loadGameBtn, loadInfoBtn]) {
      if (!btn) continue;
      btn.classList.toggle("has-save", saved);
      btn.classList.toggle("no-save", !saved);
      btn.title = title;
    }
    const landingContinueBtn = document.getElementById("landingContinueBtn");
    if (landingContinueBtn) {
      landingContinueBtn.classList.toggle("hidden", !saved);
    }
  }

  function buildSavePayload() {
    const serializedGrid = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        row.push(
          cell
            ? {
                type: cell.type,
                cabinType:
                  (cell.cabin && cell.cabin.type) ||
                  cell.cabinType ||
                  (cell.type === "deluxe" ? "deluxe" : "standard"),
                cabin:
                  cell.type === "bobocabin" || cell.type === "standard" || cell.type === "deluxe"
                    ? {
                        type:
                          (cell.cabin && cell.cabin.type) ||
                          cell.cabinType ||
                          (cell.type === "deluxe" ? "deluxe" : "standard"),
                      }
                    : null,
                status: cell.status,
                isBroken: Boolean(cell.isBroken),
                useCount: cell.useCount || 0,
                reservedBy: cell.reservedBy ?? null,
                assignedStaffId: cell.assignedStaffId ?? null,
                assignedServiceStaffId: cell.assignedServiceStaffId ?? null,
                assignedTechId: cell.assignedTechId ?? null,
                assignedGardenerId: cell.assignedGardenerId ?? null,
                roomServiceDelivered: Boolean(cell.roomServiceDelivered),
                foodPending: Boolean(cell.foodPending),
                foodServed: Boolean(cell.foodServed),
                health:
                  typeof cell.health === "number"
                    ? cell.health
                    : isPlantType(cell.type)
                      ? ECONOMY.plant.maxHealth
                      : null,
                plantStatus: isPlantType(cell.type) ? getPlantHealthStatus(cell) : null,
                stayProgress: cell.stayProgress || 0,
                cleanProgress: cell.cleanProgress || 0,
                repairProgress: cell.repairProgress || 0,
              }
            : null
        );
      }
      serializedGrid.push(row);
    }

    return {
      version: 1,
      savedAt: Date.now(),
      balance: state.balance,
      day: state.day,
      dayProgress: state.dayProgress,
      weather: state.weather,
      dailyEvent: state.dailyEvent || "normal",
      parkingSlots: state.parkingSlots || ECONOMY.parking.slots,
      rating: typeof state.rating === "number" ? state.rating : 4.2,
      ratingCount: typeof state.ratingCount === "number" ? state.ratingCount : 3,
      reviews: Array.isArray(state.reviews) ? state.reviews.slice(0, 6) : [],
      dailyMissions: Array.isArray(state.dailyMissions) ? state.dailyMissions : [],
      profit: state.profit,
      dayIncome: state.dayIncome,
      dayProfit: state.dayProfit,
      gameStatus: state.gameStatus,
      goalReached: Boolean(state.goalReached),
      lastDaySummary: state.lastDaySummary,
      guestSpawnTimer: state.guestSpawnTimer,
      nextGuestId: state.nextGuestId,
      nextStaffId: state.nextStaffId,
      roleCounters: { ...state.roleCounters },
      grid: serializedGrid,
      staff: state.staff.map((s) => ({
        id: s.id,
        role: s.role,
        roleLabel: s.roleLabel,
        name: s.name,
        wage: s.wage,
        color: s.color,
        speed: s.speed,
        state: s.state,
        statusLabel: s.statusLabel,
        cabin: s.cabin ? { r: s.cabin.r, c: s.cabin.c } : null,
        workTimer: s.workTimer,
        workDuration: s.workDuration,
        idleCooldown: s.idleCooldown,
        x: s.x,
        y: s.y,
        targetX: s.targetX,
        targetY: s.targetY,
      })),
      guests: state.guests.map((g) => ({
        id: g.id,
        state: g.state,
        cabin: g.cabin ? { r: g.cabin.r, c: g.cabin.c } : null,
        parkingSlot: g.parkingSlot ?? null,
        parkingProgress: g.parkingProgress || 0,
        parkTimer: g.parkTimer || 0,
        parkingWaitTimer: g.parkingWaitTimer || 0,
        carFromX: g.carFromX,
        carFromZ: g.carFromZ,
        carColor: g.carColor,
        stayDuration: g.stayDuration,
        stayTimer: g.stayTimer,
        waitTimer: g.waitTimer,
        paid: Boolean(g.paid),
        color: g.color,
        speed: g.speed,
        x: g.x,
        y: g.y,
        targetX: g.targetX,
        targetY: g.targetY,
      })),
    };
  }

  function saveProgress() {
    if (state.isVisiting) return false;
    try {
      const payload = buildSavePayload();
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      updateSaveButtons();
      if (
        window.BobocabinAuth &&
        typeof window.BobocabinAuth.getUser === "function" &&
        window.BobocabinAuth.getUser() &&
        typeof window.BobocabinAuth.saveCloud === "function"
      ) {
        window.BobocabinAuth.saveCloud(payload).catch(() => {});
      }
      return true;
    } catch {
      // Abaikan jika localStorage tidak tersedia
      return false;
    }
  }

  function applySavePayload(data, options = {}) {
    closeBuildConfirm();
    if (!data || !Array.isArray(data.grid) || data.grid.length < 4 || data.grid.length > GRID_SIZE) {
      if (!options.silent) showToast("Format data simpanan tidak valid.", true);
      return false;
    }

    const oldGridSize = data.grid.length;
    const gridOffset = Math.floor((GRID_SIZE - oldGridSize) / 2);

    state.balance = typeof data.balance === "number" ? data.balance : INITIAL_BALANCE;
    state.day = typeof data.day === "number" ? data.day : 1;
    state.dayProgress = typeof data.dayProgress === "number" ? data.dayProgress : 0;
    state.weather = data.weather === "rain" || data.weather === "sunny" ? data.weather : "sunny";
    state.dailyEvent = DAILY_EVENTS[data.dailyEvent] ? data.dailyEvent : "normal";
    state.parkingSlots =
      typeof data.parkingSlots === "number"
        ? Math.max(ECONOMY.parking.slots, Math.min(ECONOMY.parking.maxSlots, data.parkingSlots))
        : ECONOMY.parking.slots;
    state.rating =
      typeof data.rating === "number" ? Math.max(1, Math.min(5, data.rating)) : 4.2;
    state.ratingCount = typeof data.ratingCount === "number" ? data.ratingCount : 3;
    state.reviews = Array.isArray(data.reviews) ? data.reviews.slice(0, 6) : [];
    state.dailyMissions =
      Array.isArray(data.dailyMissions) && data.dailyMissions.length > 0
        ? data.dailyMissions
        : generateDailyMissions(state.day);
    rebuildParkingLot3D();
    state.profit = typeof data.profit === "number" ? data.profit : 0;
    state.dayIncome = typeof data.dayIncome === "number" ? data.dayIncome : 0;
    state.dayProfit = typeof data.dayProfit === "number" ? data.dayProfit : 0;
    state.gameStatus = data.gameStatus || "playing";
    state.goalReached = Boolean(data.goalReached || data.gameStatus === "won");
    state.lastDaySummary = data.lastDaySummary || null;
    state.guestSpawnTimer = typeof data.guestSpawnTimer === "number" ? data.guestSpawnTimer : 2.2;
    state.nextGuestId = typeof data.nextGuestId === "number" ? data.nextGuestId : 1;
    state.nextStaffId = typeof data.nextStaffId === "number" ? data.nextStaffId : 1;
    state.roleCounters = {
      housekeeping: 0,
      reception: 0,
      room_service: 0,
      gardener: 0,
      technician: 0,
      ...(data.roleCounters || {}),
    };

    // Pulihkan grid kabin & bangunan (otomatis pusatkan simpanan lama 10x10 ke 18x18)
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const srcR = r - gridOffset;
        const srcC = c - gridOffset;
        const savedCell =
          srcR >= 0 && srcR < oldGridSize && srcC >= 0 && srcC < oldGridSize && data.grid[srcR]
            ? data.grid[srcR][srcC]
            : null;
        const restoredCabinVariant =
          (savedCell && savedCell.cabin && savedCell.cabin.type) ||
          (savedCell && savedCell.cabinType) ||
          (savedCell && savedCell.type === "deluxe" ? "deluxe" : "standard");
        state.grid[r][c] = savedCell
          ? {
              type: savedCell.type,
              cabinType: restoredCabinVariant,
              cabin:
                savedCell.type === "bobocabin" ||
                savedCell.type === "standard" ||
                savedCell.type === "deluxe"
                  ? { type: restoredCabinVariant }
                  : null,
              builtAt: state.elapsedTime,
              popScale: 1,
              status: savedCell.status ?? null,
              isBroken: Boolean(savedCell.isBroken),
              useCount: savedCell.useCount || 0,
              reservedBy: savedCell.reservedBy ?? null,
              assignedStaffId: savedCell.assignedStaffId ?? null,
              assignedServiceStaffId: savedCell.assignedServiceStaffId ?? null,
              assignedTechId: savedCell.assignedTechId ?? null,
              assignedGardenerId: savedCell.assignedGardenerId ?? null,
              roomServiceDelivered: Boolean(savedCell.roomServiceDelivered),
              foodPending: Boolean(savedCell.foodPending),
              foodServed: Boolean(savedCell.foodServed),
              health:
                typeof savedCell.health === "number"
                  ? savedCell.health
                  : isPlantType(savedCell.type)
                    ? ECONOMY.plant.maxHealth
                    : null,
              plantStatus: isPlantType(savedCell.type)
                ? savedCell.plantStatus ||
                  ((typeof savedCell.health === "number"
                    ? savedCell.health
                    : ECONOMY.plant.maxHealth) <= ECONOMY.plant.wiltedThreshold
                    ? "layu"
                    : "sehat")
                : null,
              stayProgress: savedCell.stayProgress || 0,
              cleanProgress: savedCell.cleanProgress || 0,
              repairProgress: savedCell.repairProgress || 0,
            }
          : null;
      }
    }

    // Pulihkan staf (geser referensi kabin jika migrasi dari grid lama & sesuaikan kecepatan jalan santai)
    state.staff = Array.isArray(data.staff)
      ? data.staff.map((s) => ({
          ...s,
          speed: STAFF_ROLES[s.role] ? STAFF_ROLES[s.role].speed : Math.min(48, s.speed || 44),
          cabin: s.cabin ? { r: s.cabin.r + gridOffset, c: s.cabin.c + gridOffset } : null,
          bobPhase: Math.random() * Math.PI * 2,
        }))
      : [];

    // Pulihkan tamu
    state.guests = Array.isArray(data.guests)
      ? data.guests.map((g) => ({
          ...g,
          speed: Math.min(54, g.speed || 44),
          cabin: g.cabin ? { r: g.cabin.r + gridOffset, c: g.cabin.c + gridOffset } : null,
          bobPhase: Math.random() * Math.PI * 2,
        }))
      : [];

    state.floatingTexts = [];
    state.embers = [];
    state.departingCars = [];
    state.chefs = [];
    state.foodQueue = [];
    rebuildCabinPaths();
    syncGuestsToBoard();
    syncStaffToBoard();

    if (state.gameStatus === "won" || state.gameStatus === "lost") {
      showEndGameOverlay(state.gameStatus);
    } else {
      gameOverOverlayEl.classList.add("hidden");
    }

    if (goalBadgeEl) {
      goalBadgeEl.textContent = state.goalReached
        ? `Target ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")} ✓`
        : `Target ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")}`;
    }

    updateHUD();
    updateStaffPanel();
    updateDailySummaryCard();
    updateResortExtrasUI();
    updateSaveButtons();
    if (!options.silent) {
      showToast(options.toastMessage || `Progres Hari ${state.day} berhasil dimuat!`);
    }
    return true;
  }

  function loadProgress() {
    if (state.isVisiting) return false;
    closeBuildConfirm();
    let raw = null;
    try {
      raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    } catch {
      raw = null;
    }

    if (!raw) {
      showToast("Belum ada progres tersimpan di localStorage.", true);
      updateSaveButtons();
      return false;
    }

    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      showToast("Data simpanan rusak dan tidak bisa dimuat.", true);
      return false;
    }

    return applySavePayload(data);
  }

  function restartGame() {
    state.balance = INITIAL_BALANCE;
    state.day = 1;
    state.dayProgress = 0;
    state.weather = rollDailyWeather();
    state.dailyEvent = "normal";
    state.parkingSlots = ECONOMY.parking.slots;
    state.rating = 4.2;
    state.ratingCount = 3;
    state.reviews = [];
    state.dailyMissions = generateDailyMissions(1);
    rebuildParkingLot3D();
    state.profit = 0;
    state.dayIncome = 0;
    state.dayProfit = 0;
    state.gameStatus = "playing";
    state.goalReached = false;
    state.lastDaySummary = null;
    if (goalBadgeEl) {
      goalBadgeEl.textContent = `Target ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")}`;
    }
    state.guests = [];
    state.staff = [];
    state.floatingTexts = [];
    state.embers = [];
    state.departingCars = [];
    state.chefs = [];
    state.foodQueue = [];
    state.guestSpawnTimer = 2.2;
    state.nextGuestId = 1;
    state.nextStaffId = 1;
    state.roleCounters = {
      housekeeping: 0,
      reception: 0,
      room_service: 0,
      gardener: 0,
      technician: 0,
    };
    state.staffUiTimer = 0;

    initGrid();
    rebuildCabinPaths();
    setSpeed(1);
    selectTool("bobocabin");
    gameOverOverlayEl.classList.add("hidden");
    updateHUD();
    updateStaffPanel();
    updateDailySummaryCard();
    updateSaveButtons();
    showToast("Permainan baru dimulai! Capai profit total 5.000.");
  }

  function isPlantType(type) {
    return Boolean(type && BUILDINGS[type] && BUILDINGS[type].isPlant);
  }

  function isPlantWilted(cell) {
    if (!cell || !isPlantType(cell.type)) return false;
    const hp = typeof cell.health === "number" ? cell.health : ECONOMY.plant.maxHealth;
    return hp <= ECONOMY.plant.wiltedThreshold;
  }

  function getPlantHealthStatus(cell) {
    return isPlantWilted(cell) ? "layu" : "sehat";
  }

  function wiltPlantsDaily() {
    if (getCurrentDailyEvent().noPlantWilt) return;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (!cell || !isPlantType(cell.type)) continue;
        const currentHp =
          typeof cell.health === "number" ? cell.health : ECONOMY.plant.maxHealth;
        cell.health = Math.max(0, currentHp - ECONOMY.plant.wiltPerDay);
        cell.plantStatus = getPlantHealthStatus(cell);
      }
    }
  }

  function findWiltedPlant(fromX, fromY) {
    let best = null;
    let bestDist = Infinity;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (!cell || !isPlantType(cell.type)) continue;
        if (!isPlantWilted(cell) || cell.assignedGardenerId !== null) continue;
        const pos = tileToPixelCenter(r, c);
        const dist = Math.hypot(pos.x - fromX, pos.y - fromY);
        if (dist < bestDist) {
          bestDist = dist;
          best = { r, c, cell, pos };
        }
      }
    }
    return best;
  }

  function getCabinPlantBonuses(r, c) {
    let pineCount = 0;
    let flowerCount = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
        const neighbor = state.grid[nr][nc];
        if (!neighbor) continue;
        if (neighbor.type === "pine") pineCount++;
        else if (neighbor.type === "flower") flowerCount++;
      }
    }
    return {
      pineCount,
      flowerCount,
      pineDailyBonus: Math.min(PINE_MAX_BONUS_PER_CABIN, pineCount * PINE_BONUS_PER_CABIN),
      flowerStayBonus: Math.min(FLOWER_MAX_BONUS_PER_CABIN, flowerCount * FLOWER_BONUS_PER_CABIN),
    };
  }

  function countAdjacentCabins(r, c) {
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
        const neighbor = state.grid[nr][nc];
        if (neighbor && neighbor.type === "bobocabin") count++;
      }
    }
    return count;
  }

  function getTotalDailyPineBonus() {
    let total = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && cell.type === "bobocabin") {
          total += getCabinPlantBonuses(r, c).pineDailyBonus;
        }
      }
    }
    return total;
  }

  function getCabinFacilityBonus(r, c) {
    let campfireBonus = 0;
    let bbqBonus = 0;
    let pathBonus = 0;
    let toiletBonus = 0;
    let playgroundBonus = 0;
    const neighbors = getNeighbors(r, c, true);
    for (const n of neighbors) {
      if (!n.cell) continue;
      const nDef = BUILDINGS[n.cell.type];
      if (!nDef || !nDef.bonusPerCabin) continue;
      if (nDef.orthogonalOnly) {
        const isOrtho = Math.abs(n.r - r) + Math.abs(n.c - c) === 1;
        if (!isOrtho) continue;
      }
      if (n.cell.type === "campfire") campfireBonus += nDef.bonusPerCabin;
      else if (n.cell.type === "bbq") bbqBonus += nDef.bonusPerCabin;
      else if (n.cell.type === "path") pathBonus += nDef.bonusPerCabin;
      else if (n.cell.type === "toilet") toiletBonus += nDef.bonusPerCabin;
      else if (n.cell.type === "playground") playgroundBonus += nDef.bonusPerCabin;
    }
    const ev = getCurrentDailyEvent();
    campfireBonus = Math.round(
      Math.min(ECONOMY.facilities.campfire.maxBonusPerCabin, campfireBonus) * (ev.campfireMult || 1)
    );
    bbqBonus = Math.round(
      Math.min(ECONOMY.facilities.bbq.maxBonusPerCabin, bbqBonus) * (ev.campfireMult || 1)
    );
    pathBonus = Math.min(ECONOMY.facilities.path.maxBonusPerCabin, pathBonus);
    toiletBonus = Math.min(ECONOMY.facilities.toilet.maxBonusPerCabin, toiletBonus);
    playgroundBonus = Math.round(
      Math.min(ECONOMY.facilities.playground.maxBonusPerCabin, playgroundBonus) *
        (ev.playgroundMult || 1)
    );
    return campfireBonus + bbqBonus + pathBonus + toiletBonus + playgroundBonus;
  }

  function getTotalDailyFacilityBonus() {
    let total = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && cell.type === "bobocabin") {
          total += getCabinFacilityBonus(r, c);
        }
      }
    }
    return total;
  }

  function countBuildingsByType(type) {
    let count = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && cell.type === type) count++;
      }
    }
    return count;
  }

  function getKitchenHourlyBonus() {
    const kitchenCount =
      countBuildingsByType("reception_kitchen") + countBuildingsByType("kitchen");
    return Math.min(
      ECONOMY.facilities.reception_kitchen.maxBonusPerHour,
      kitchenCount * ECONOMY.facilities.reception_kitchen.bonusPerHour
    );
  }

  function countCabins() {
    return countBuildingsByType("bobocabin");
  }

  function completeDay() {
    if (state.isVisiting) return;
    if (state.gameStatus !== "playing") return;

    const finishedDay = state.day;
    const finishedEv = getCurrentDailyEvent();
    const pineAtmosphereBonus = Math.round(
      getTotalDailyPineBonus() * (finishedEv.plantBonusMult || 1)
    );
    const facilityDailyBonus = getTotalDailyFacilityBonus();

    // Bonus Tantangan Badai Cikole: jika tidak ada kabin rusak saat akhir hari
    let stormBonus = 0;
    if (finishedEv.stormSurviveReward && countCabins() > 0) {
      let brokenAtEnd = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = state.grid[r][c];
          if (cell && cell.type === "bobocabin" && cell.isBroken) brokenAtEnd++;
        }
      }
      if (brokenAtEnd === 0) {
        stormBonus = finishedEv.stormSurviveReward;
        state.rating = Math.min(5, (state.rating || 4.2) + (finishedEv.stormSurviveRating || 0.2));
        showToast(`⛈️ Resort Tangguh! Bertahan tanpa kabin rusak: +${stormBonus} & +0.2 ★`);
      }
    }

    const endOfDayBonus = pineAtmosphereBonus + facilityDailyBonus + stormBonus;
    if (endOfDayBonus > 0) {
      state.balance += endOfDayBonus;
      state.profit += endOfDayBonus;
      state.dayIncome += endOfDayBonus;
      state.dayProfit += endOfDayBonus;
    }

    const dailyIncome = state.dayIncome;
    const staffWages = getTotalStaffDailyWage();
    const cabinMaintenance = countCabins() * CABIN_DAILY_MAINTENANCE;
    const dailyExpense = staffWages + cabinMaintenance;
    const dailyProfit = dailyIncome - dailyExpense;

    if (dailyExpense > 0) {
      state.balance -= dailyExpense;
      state.profit -= dailyExpense;
    }

    state.lastDaySummary = {
      day: finishedDay,
      income: dailyIncome,
      staffWages,
      cabinMaintenance,
      expense: dailyExpense,
      profit: dailyProfit,
    };

    const profitSign = dailyProfit >= 0 ? "+" : "";
    const bonusParts = [];
    if (facilityDailyBonus > 0) bonusParts.push(`Fasilitas +${facilityDailyBonus}`);
    if (pineAtmosphereBonus > 0) bonusParts.push(`Pinus +${pineAtmosphereBonus}`);
    const bonusNote = bonusParts.length > 0 ? ` · ${bonusParts.join(" · ")}` : "";
    showToast(
      `Hari ${finishedDay} · Masuk +${dailyIncome}${bonusNote} · Keluar -${dailyExpense} · Profit ${profitSign}${dailyProfit} (Tersimpan)`,
      dailyProfit < 0
    );

    if (checkWinLose()) {
      updateHUD();
      updateDailySummaryCard();
      saveProgress();
      return;
    }

    state.day += 1;
    state.dayProgress = 0;
    state.dailyEvent = rollDailyEvent(state.day);
    const ev = getCurrentDailyEvent();
    state.weather = ev.forceWeather || rollDailyWeather();
    state.dailyMissions = generateDailyMissions(state.day);
    wiltPlantsDaily();
    state.dayIncome = 0;
    state.dayProfit = 0;
    if (ev.id !== "normal") {
      showToast(`${ev.shortBadge} ${ev.label}: ${ev.desc}`);
    }
    updateHUD();
    updateDailySummaryCard();
    updateResortExtrasUI();
    saveProgress();
  }

  // =========================================================================
  // KONFIRMASI & INTERAKSI BANGUN / TANAM / BONGKAR
  // =========================================================================
  function getTileScreenCoords(r, c) {
    if (threeState.initialized && threeState.camera && threeState.projVec) {
      const wp = tileToWorld(r, c);
      threeState.projVec.set(wp.x, 0.25, wp.z);
      threeState.projVec.project(threeState.camera);
      const rect = canvas.getBoundingClientRect();
      return {
        x: rect.left + (threeState.projVec.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-threeState.projVec.y * 0.5 + 0.5) * rect.height,
      };
    }
    return { x: state.mouseX, y: state.mouseY };
  }

  function positionBuildConfirmPanel() {
    if (!state.pendingAction || !buildConfirmPanelEl || !buildConfirmLayerEl) return;
    const layerRect = buildConfirmLayerEl.getBoundingClientRect();
    const panelRect = buildConfirmPanelEl.getBoundingClientRect();
    const panelW = panelRect.width || 230;
    const panelH = panelRect.height || 108;

    const anchor = getTileScreenCoords(state.pendingAction.r, state.pendingAction.c);
    const relX = anchor.x - layerRect.left;
    const relY = anchor.y - layerRect.top;

    // Posisikan sedikit di atas sel; jika terlalu dekat tepi atas, taruh di bawah sel
    const gap = 18;
    let left = relX - panelW / 2;
    let top = relY - panelH - gap;
    if (top < 6) {
      top = relY + gap + 12;
    }

    const maxLeft = Math.max(0, layerRect.width - panelW);
    const maxTop = Math.max(0, layerRect.height - panelH);
    left = Math.max(0, Math.min(left, maxLeft));
    top = Math.max(0, Math.min(top, maxTop));

    buildConfirmPanelEl.style.left = `${Math.round(left)}px`;
    buildConfirmPanelEl.style.top = `${Math.round(top)}px`;
  }

  function updateBuildConfirmUI() {
    if (!state.pendingAction || !buildConfirmPanelEl) return;

    if (state.pendingAction.mode === "upgrade") {
      const cell = state.grid[state.pendingAction.r]
        ? state.grid[state.pendingAction.r][state.pendingAction.c]
        : null;
      const curTier = cell && cell.type === "bobocabin" ? CABIN_TIERS[getCabinVariant(cell)] : null;
      if (!curTier || !curTier.nextTier) {
        closeBuildConfirm();
        return;
      }

      const nextTierDef = CABIN_TIERS[curTier.nextTier];
      const cost = curTier.upgradeCost;
      const affordable = state.balance >= cost;
      const actionLabel = `Upgrade ke ${nextTierDef.shortLabel}`;
      if (buildConfirmNameEl) buildConfirmNameEl.textContent = actionLabel;
      if (buildConfirmCostEl) buildConfirmCostEl.textContent = `Biaya ${cost}`;
      if (confirmBuildBtn) {
        confirmBuildBtn.textContent = actionLabel;
        confirmBuildBtn.disabled = !affordable;
      }
      if (buildConfirmWarnEl) {
        if (affordable) {
          buildConfirmWarnEl.classList.add("hidden");
        } else {
          buildConfirmWarnEl.textContent = `Saldo tidak cukup (saldo ${Math.round(state.balance).toLocaleString("id-ID")})`;
          buildConfirmWarnEl.classList.remove("hidden");
        }
      }

      positionBuildConfirmPanel();
      return;
    }

    const def = BUILDINGS[state.pendingAction.tool];
    if (!def) {
      closeBuildConfirm();
      return;
    }

    const affordable = state.balance >= def.cost;
    if (buildConfirmNameEl) buildConfirmNameEl.textContent = def.name;
    if (buildConfirmCostEl) buildConfirmCostEl.textContent = `Biaya ${def.cost}`;
    if (confirmBuildBtn) {
      confirmBuildBtn.textContent = "Konfirmasi";
      confirmBuildBtn.disabled = !affordable;
    }
    if (buildConfirmWarnEl) {
      if (affordable) {
        buildConfirmWarnEl.classList.add("hidden");
      } else {
        buildConfirmWarnEl.textContent = `Saldo tidak cukup (saldo ${Math.round(state.balance).toLocaleString("id-ID")})`;
        buildConfirmWarnEl.classList.remove("hidden");
      }
    }

    positionBuildConfirmPanel();
  }

  function openBuildConfirm(r, c, tool) {
    state.pendingAction = { mode: "build", r, c, tool };
    tileTooltipEl.classList.add("hidden");
    if (buildConfirmPanelEl) {
      buildConfirmPanelEl.classList.remove("hidden");
    }
    updateBuildConfirmUI();
  }

  function openUpgradeConfirm(r, c) {
    state.pendingAction = { mode: "upgrade", r, c, tool: "bobocabin" };
    tileTooltipEl.classList.add("hidden");
    if (buildConfirmPanelEl) {
      buildConfirmPanelEl.classList.remove("hidden");
    }
    updateBuildConfirmUI();
  }

  function closeBuildConfirm() {
    state.pendingAction = null;
    if (buildConfirmPanelEl) {
      buildConfirmPanelEl.classList.add("hidden");
    }
  }

  function executeUpgradeCabin(r, c) {
    if (state.gameStatus !== "playing") return;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return;
    const cell = state.grid[r][c];
    if (!cell || cell.type !== "bobocabin") return;

    const curTier = CABIN_TIERS[getCabinVariant(cell)];
    if (!curTier || !curTier.nextTier) return;

    const nextTier = CABIN_TIERS[curTier.nextTier];
    const cost = curTier.upgradeCost;
    if (state.balance < cost) {
      showToast(`Saldo tidak cukup! Butuh ${cost} untuk upgrade ke ${nextTier.label}.`, true);
      return;
    }

    state.balance -= cost;
    cell.cabinType = nextTier.id;
    cell.cabin = { type: nextTier.id };
    cell.popScale = 0.65;

    const pos = tileToPixelCenter(r, c);
    addFloatingText(pos.x, pos.y - 8, `${nextTier.shortLabel} -${cost}`, PALETTE.warmGlow);
    showToast(
      `Kabin di-upgrade ke ${nextTier.label}! (+${nextTier.incomePerHour}/jam · +${nextTier.guestPayment}/tamu)`
    );
    playSfx("upgrade");
    recordMissionProgress("build_or_upgrade", 1);
    updateHUD();
    saveProgress();
  }

  function executeBuildAction(r, c, tool) {
    if (state.gameStatus !== "playing") return;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return;
    const def = BUILDINGS[tool];
    if (!def) return;

    const existing = state.grid[r][c];
    // Tanaman hanya bisa ditanam di sel kosong; bangunan/kabin boleh menimpa tanaman agar tanaman tidak menghalangi pembangunan
    if (existing && (def.isPlant || !isPlantType(existing.type))) {
      showToast(
        def.isPlant
          ? "Sel sudah terisi! Pilih sel kosong untuk menanam."
          : "Sel sudah terisi! Pilih sel kosong untuk membangun.",
        true
      );
      return;
    }

    if (state.balance < def.cost) {
      showToast(
        `Saldo tidak cukup! Butuh ${def.cost} untuk ${def.isPlant ? "menanam" : "membangun"} ${def.name}.`,
        true
      );
      return;
    }

    state.balance -= def.cost;
    state.grid[r][c] = {
      type: tool,
      cabinType: def.isCabin ? "standard" : null,
      cabin: def.isCabin ? { type: "standard" } : null,
      builtAt: state.elapsedTime,
      popScale: 0.4,
      status: def.isCabin ? "clean" : null,
      isBroken: false,
      useCount: 0,
      reservedBy: null,
      assignedStaffId: null,
      assignedServiceStaffId: null,
      assignedTechId: null,
      assignedGardenerId: null,
      roomServiceDelivered: false,
      foodPending: false,
      foodServed: false,
      health: def.isPlant ? ECONOMY.plant.maxHealth : null,
      plantStatus: def.isPlant ? "sehat" : null,
      stayProgress: 0,
      cleanProgress: 0,
      repairProgress: 0,
    };

    const pos = tileToPixelCenter(r, c);
    addFloatingText(pos.x, pos.y - 6, `-${def.cost}`, "#f5cba7");
    playSfx("build");
    if (!def.isPlant) {
      recordMissionProgress("build_or_upgrade", 1);
    }
    rebuildCabinPaths();
    updateHUD();
  }

  function interactWithTile(r, c) {
    if (state.isVisiting) return;
    if (state.gameStatus !== "playing") return;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return;
    if (isParkingZoneTile(r, c)) {
      showToast("Area ini khusus Parkiran Mobil & Motor di dalam resort.", true);
      return;
    }
    const existing = state.grid[r][c];
    const tool = state.selectedTool;

    if (tool === "demolish") {
      if (!existing) return;
      releaseGuestFromTile(r, c);
      releaseStaffFromTile(r, c);
      const totalCost =
        existing.type === "bobocabin"
          ? CABIN_TIERS[getCabinVariant(existing)].totalInvested
          : BUILDINGS[existing.type].cost;
      const refund = Math.floor(totalCost * 0.5);
      state.grid[r][c] = null;
      state.balance += refund;

      const pos = tileToPixelCenter(r, c);
      addFloatingText(pos.x, pos.y, `+${refund}`, PALETTE.warmGlow);
      rebuildCabinPaths();
      updateHUD();
      return;
    }

    // Pilih kabin yang belum maksimal untuk membuka konfirmasi Upgrade berjenjang
    if (
      existing &&
      existing.type === "bobocabin" &&
      CABIN_TIERS[getCabinVariant(existing)] &&
      CABIN_TIERS[getCabinVariant(existing)].nextTier
    ) {
      openUpgradeConfirm(r, c);
      return;
    }

    if (!tool) return;

    const def = BUILDINGS[tool];
    if (!def) return;

    // Tanaman hanya bisa ditanam di sel kosong; bangunan/kabin boleh menimpa tanaman agar tanaman tidak menghalangi pembangunan
    if (existing) {
      if (def.isPlant || !isPlantType(existing.type)) {
        showToast(
          def.isPlant
            ? "Sel sudah terisi! Pilih sel kosong untuk menanam."
            : "Sel sudah terisi! Pilih sel kosong untuk membangun.",
          true
        );
        return;
      }
    }

    // Tampilkan konfirmasi sebelum membangun atau menanam
    openBuildConfirm(r, c, tool);
  }

  function addFloatingText(x, y, text, color) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  function showToast(message, isError = false) {
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " error" : ""}`;
    toast.textContent = message;
    toastContainerEl.appendChild(toast);

    // Batasi maksimal 3 toast agar layar tetap bersih
    while (toastContainerEl.children.length > 3) {
      toastContainerEl.removeChild(toastContainerEl.firstChild);
    }

    setTimeout(() => {
      toast.remove();
    }, 2650);
  }

  // =========================================================================
  // UPDATE HUD DOM
  // =========================================================================
  function getTimeOfDayLabel(progress) {
    if (progress < 0.25) return "Pagi Berkabut";
    if (progress < 0.55) return "Siang Sejuk";
    if (progress < 0.78) return "Sore Hangat";
    return "Malam Cikole";
  }

  function updateHUD() {
    balanceEl.textContent = Math.round(state.balance).toLocaleString("id-ID");
    dayEl.textContent = state.day;

    const profit = state.profit;
    profitEl.textContent = `${profit >= 0 ? "+" : ""}${profit}`;
    profitEl.classList.remove("positive", "negative", "neutral");
    if (profit > 0) profitEl.classList.add("positive");
    else if (profit < 0) profitEl.classList.add("negative");
    else profitEl.classList.add("neutral");

    let cleanCount = 0;
    let dirtyCount = 0;
    let brokenCount = 0;
    let stayingCount = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && cell.type === "bobocabin") {
          if (cell.isBroken) brokenCount++;
          if (cell.status === "clean" && !cell.isBroken) cleanCount++;
          else if (cell.status === "dirty") dirtyCount++;
          else if (cell.status === "occupied") stayingCount++;
        }
      }
    }

    let guestSummary = `Tamu: ${stayingCount} · Bersih: ${cleanCount}`;
    if (dirtyCount > 0) guestSummary += ` · Kotor: ${dirtyCount}`;
    if (brokenCount > 0) guestSummary += ` · Rusak: ${brokenCount}`;
    guestEl.textContent = guestSummary;
    timeOfDayEl.textContent = getTimeOfDayLabel(state.dayProgress);
    if (weatherEl) {
      const isRain = state.weather === "rain";
      weatherEl.textContent = isRain ? "🌧 Hujan" : "☀ Cerah";
      weatherEl.classList.toggle("rain", isRain);
      weatherEl.classList.toggle("sunny", !isRain);
      weatherEl.title = isRain
        ? "Cuaca Hujan: laju kedatangan tamu berkurang 50%"
        : "Cuaca Cerah: kedatangan tamu normal";
    }
    dayProgressFillEl.style.width = `${Math.floor(state.dayProgress * 100)}%`;
    updateDailySummaryCard();
    updateHireButtonsState();
    updateResortAlerts();
    updateResortExtrasUI();
    updateAudioAmbience();
    if (state.pendingAction) {
      updateBuildConfirmUI();
    }
  }

  function updateTooltip() {
    if (state.pendingAction || !state.hoveredTile) {
      tileTooltipEl.classList.add("hidden");
      return;
    }

    const { r, c } = state.hoveredTile;
    const cell = state.grid[r][c];

    if (!cell) {
      tileTooltipEl.classList.add("hidden");
      return;
    }

    const def = BUILDINGS[cell.type];
    const cabinTier = def.isCabin ? CABIN_TIERS[getCabinVariant(cell)] : null;
    const titleName = cabinTier ? cabinTier.label : def.name;
    let html = `<strong>${titleName}</strong><br/>`;
    if (def.isCabin && cabinTier) {
      let statusLabel = "Bersih & Kosong";
      if (cell.status === "occupied") statusLabel = "Sedang Dihuni Tamu";
      else if (cell.status === "dirty") statusLabel = "Kotor (Setelah Check-out)";
      html += `Status: <strong>${statusLabel}</strong><br/>`;
      if (cell.isBroken) {
        html += `Kondisi: <strong style="color:#6ea8fe">Rusak (Butuh Technician)</strong><br/>`;
      }
      const { pineDailyBonus, flowerStayBonus } = getCabinPlantBonuses(r, c);
      const facilityDailyBonus = getCabinFacilityBonus(r, c);
      const kitchenHourlyBonus = getKitchenHourlyBonus();
      const baseCheckout = cabinTier.guestPayment;
      const totalCheckout = baseCheckout + flowerStayBonus;
      html += `Bayar Check-out: +${totalCheckout}`;
      if (cabinTier.id !== "standard") {
        html += ` <span style="color:#ffe066">(${cabinTier.shortLabel} +${cabinTier.incomePerHour}/jam)</span>`;
      }
      if (flowerStayBonus > 0) {
        html += ` <span style="color:#ffb3ba">(Bunga +${flowerStayBonus}, maks. +${FLOWER_MAX_BONUS_PER_CABIN})</span>`;
      }
      if (kitchenHourlyBonus > 0) {
        html += `<br/><span style="color:#f5b971">Bonus Dapur: +${kitchenHourlyBonus}/jam saat ditempati</span>`;
      }
      if (facilityDailyBonus > 0) {
        html += `<br/><span style="color:#f4c95d">Bonus Fasilitas: +${facilityDailyBonus}/hari</span>`;
      }
      if (pineDailyBonus > 0) {
        html += `<br/><span style="color:#8ce99a">Suasana Pinus: +${pineDailyBonus}/hari (maks. +${PINE_MAX_BONUS_PER_CABIN})</span>`;
      }
      html += `<br/>Perawatan: -${CABIN_DAILY_MAINTENANCE}/hari`;
      if (cabinTier.nextTier) {
        const nextDef = CABIN_TIERS[cabinTier.nextTier];
        html += `<br/><span style="color:#f4c95d">Tap kabin untuk Upgrade ke ${nextDef.shortLabel} (${cabinTier.upgradeCost})</span>`;
      }
    } else if (cell.type === "pine") {
      const nearbyCabins = countAdjacentCabins(r, c);
      const hp = typeof cell.health === "number" ? cell.health : ECONOMY.plant.maxHealth;
      const wilted = isPlantWilted(cell);
      html += `Kondisi: <strong style="color:${wilted ? "#e6a95c" : "#8ce99a"}">${wilted ? "Layu (Butuh Gardener)" : "Sehat"} (${hp}/${ECONOMY.plant.maxHealth})</strong><br/>`;
      html += `${def.description}<br/>`;
      html += `<span style="color:#8ce99a">Kabin sekitar: ${nearbyCabins} (+${PINE_BONUS_PER_CABIN}/hari per kabin)</span>`;
    } else if (cell.type === "flower") {
      const nearbyCabins = countAdjacentCabins(r, c);
      const hp = typeof cell.health === "number" ? cell.health : ECONOMY.plant.maxHealth;
      const wilted = isPlantWilted(cell);
      html += `Kondisi: <strong style="color:${wilted ? "#e6a95c" : "#8ce99a"}">${wilted ? "Layu (Butuh Gardener)" : "Sehat"} (${hp}/${ECONOMY.plant.maxHealth})</strong><br/>`;
      html += `${def.description}<br/>`;
      html += `<span style="color:#ffb3ba">Kabin sekitar: ${nearbyCabins} (+${FLOWER_BONUS_PER_CABIN}/tamu per kabin)</span>`;
    } else {
      html += `${def.description}`;
    }

    tileTooltipEl.innerHTML = html;
    tileTooltipEl.classList.remove("hidden");

    const pad = 16;
    const tipX = Math.max(10, Math.min(state.mouseX + pad, state.viewport.width - 230));
    const tipY = Math.max(12, state.mouseY - 76);
    tileTooltipEl.style.left = `${tipX}px`;
    tileTooltipEl.style.top = `${tipY}px`;
  }

  function updateGuests(dt) {
    if (state.speed <= 0) return;

    const scaledDt = dt * state.speed;
    const receptionCount = getReceptionCount();
    const receptionBuildingCount =
      countBuildingsByType("reception_kitchen") + countBuildingsByType("reception");
    // Staf reception & bangunan Resepsionis mempercepat proses kedatangan & jalan check-in tamu
    const checkInSpeedMult =
      1 +
      Math.min(
        1.4,
        receptionCount * 0.3 +
          receptionBuildingCount * ECONOMY.facilities.reception.checkInSpeedBonus
      );
    const receptionSpawnBoost = Math.min(
      0.6,
      receptionCount * 0.15 +
        receptionBuildingCount * ECONOMY.facilities.reception.spawnRateBonus
    );
    const weatherSpawnMult = state.weather === "rain" ? WEATHER.rainGuestSpawnMultiplier : 1;
    const ev = getCurrentDailyEvent();
    const ratingSpawnMult = Math.max(0.75, Math.min(1.25, 1 + (state.rating - 4.0) * 0.2));

    // 1. Spawn tamu baru secara acak setiap beberapa detik
    state.guestSpawnTimer -=
      scaledDt * (1 + receptionSpawnBoost) * weatherSpawnMult * (ev.spawnMult || 1) * ratingSpawnMult;
    if (state.guestSpawnTimer <= 0) {
      spawnGuest();
      state.guestSpawnTimer =
        GUEST_SPAWN_MIN_SEC + Math.random() * (GUEST_SPAWN_MAX_SEC - GUEST_SPAWN_MIN_SEC);
    }

    // 1b. Update animasi mobil yang keluar dari parkiran
    for (let i = state.departingCars.length - 1; i >= 0; i--) {
      const car = state.departingCars[i];
      car.progress += scaledDt / Math.max(0.2, car.duration);
      if (car.progress >= 1) {
        state.departingCars.splice(i, 1);
      }
    }

    // 2. Update status dan pergerakan setiap tamu
    const exit = getEntrancePoint();
    let waitQueueIdx = 0;
    for (let i = state.guests.length - 1; i >= 0; i--) {
      const g = state.guests[i];

      if (g.state === "parking_wait") {
        const vType = g.vehicleType || "car";
        const cell = g.cabin ? state.grid[g.cabin.r][g.cabin.c] : null;
        if (!cell || cell.type !== "bobocabin" || cell.isBroken) {
          if (cell && cell.reservedBy === g.id) cell.reservedBy = null;
          const wp = getParkingWaitWorldPos(waitQueueIdx++);
          spawnDepartingCar(wp.x, wp.z, g.carColor || getCarColorForGuest(g.id), vType);
          state.guests.splice(i, 1);
          continue;
        }

        const freeSlot = findFreeParkingSlot(vType);
        if (freeSlot !== null) {
          const waitPos = getParkingWaitWorldPos(waitQueueIdx++);
          g.parkingSlot = freeSlot;
          g.carFromX = waitPos.x;
          g.carFromZ = waitPos.z;
          g.parkingProgress = 0;
          g.parkTimer = ECONOMY.parking.parkSeconds;
          g.state = "parking_in";
          continue;
        }

        g.parkingWaitTimer = (g.parkingWaitTimer || 0) + scaledDt;
        const waitPos = getParkingWaitWorldPos(waitQueueIdx++);
        if (g.parkingWaitTimer >= ECONOMY.parking.maxWaitSeconds) {
          if (cell && cell.reservedBy === g.id) cell.reservedBy = null;
          const px = worldToPixel(waitPos.x, waitPos.z);
          addFloatingText(px.x, px.y - 12, "Parkir Penuh!", "#f5b7b1");
          spawnDepartingCar(waitPos.x, waitPos.z, g.carColor || getCarColorForGuest(g.id), vType);
          state.guests.splice(i, 1);
        }
      } else if (g.state === "parking_in") {
        const vType = g.vehicleType || "car";
        const cell = g.cabin ? state.grid[g.cabin.r][g.cabin.c] : null;
        if (!cell || cell.type !== "bobocabin" || cell.isBroken) {
          if (cell && cell.reservedBy === g.id) cell.reservedBy = null;
          const sp = getParkingSlotWorldPos(g.parkingSlot || 0, vType);
          spawnDepartingCar(sp.x, sp.z, g.carColor || getCarColorForGuest(g.id), vType);
          state.guests.splice(i, 1);
          continue;
        }

        g.parkingProgress =
          (g.parkingProgress || 0) + scaledDt / Math.max(0.2, ECONOMY.parking.driveInSeconds);
        if (g.parkingProgress >= 1) {
          g.parkingProgress = 1;
          g.parkTimer = ECONOMY.parking.parkSeconds;
          g.state = "parked";
        }
      } else if (g.state === "parked") {
        const vType = g.vehicleType || "car";
        const cell = g.cabin ? state.grid[g.cabin.r][g.cabin.c] : null;
        if (!cell || cell.type !== "bobocabin" || cell.isBroken) {
          if (cell && cell.reservedBy === g.id) cell.reservedBy = null;
          const sp = getParkingSlotWorldPos(g.parkingSlot || 0, vType);
          spawnDepartingCar(sp.x, sp.z, g.carColor || getCarColorForGuest(g.id), vType);
          state.guests.splice(i, 1);
          continue;
        }

        g.parkTimer = (g.parkTimer ?? ECONOMY.parking.parkSeconds) - scaledDt;
        if (g.parkTimer <= 0) {
          const sp = getParkingSlotWorldPos(g.parkingSlot || 0, vType);
          const slotPx = worldToPixel(sp.x, sp.z);
          g.x = slotPx.x;
          g.y = slotPx.y;
          const cabinPos = tileToPixelCenter(g.cabin.r, g.cabin.c);
          g.targetX = cabinPos.x;
          g.targetY = cabinPos.y;
          spawnDepartingCar(sp.x, sp.z, g.carColor || getCarColorForGuest(g.id), vType);
          g.parkingSlot = null;
          g.state = "to_cabin";
        }
      } else if (g.state === "to_cabin") {
        // Pastikan kabin masih ada dan tidak rusak
        const cell = g.cabin ? state.grid[g.cabin.r][g.cabin.c] : null;
        if (!cell || cell.type !== "bobocabin" || cell.isBroken) {
          if (cell && cell.reservedBy === g.id) cell.reservedBy = null;
          g.cabin = null;
          g.state = "leaving";
          g.targetX = exit.x;
          g.targetY = exit.y + 16;
          continue;
        }

        const dx = g.targetX - g.x;
        const dy = g.targetY - g.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 4) {
          // Check-in ke kabin
          g.x = g.targetX;
          g.y = g.targetY;
          g.state = "staying";
          g.stayDuration =
            GUEST_STAY_MIN_SEC + Math.random() * (GUEST_STAY_MAX_SEC - GUEST_STAY_MIN_SEC);
          g.stayTimer = g.stayDuration;
          cell.status = "occupied";
          cell.stayProgress = 0;
          cell.roomServiceDelivered = false;
          cell.assignedServiceStaffId = null;
          cell.foodServed = false;
          if (
            hasAnyFacility(["reception_kitchen", "kitchen"]) &&
            state.staff.some((s) => s.role === "chef")
          ) {
            cell.foodPending = true;
            enqueueFoodOrder(g.cabin.r, g.cabin.c);
          } else {
            cell.foodPending = false;
          }

          const checkInMsg =
            receptionCount > 0 || receptionBuildingCount > 0 ? "Check-in Cepat!" : "Check-in";
          addFloatingText(g.x, g.y - state.board.tileSize * 0.35, checkInMsg, "#d8f3dc");
          updateHUD();
        } else {
          const step = Math.min(dist, g.speed * checkInSpeedMult * scaledDt);
          g.x += (dx / dist) * step;
          g.y += (dy / dist) * step;
          g.bobPhase += scaledDt * 7.5 * checkInSpeedMult;
        }
      } else if (g.state === "staying") {
        const cell = g.cabin ? state.grid[g.cabin.r][g.cabin.c] : null;
        if (!cell || cell.type !== "bobocabin") {
          g.cabin = null;
          g.state = "leaving";
          g.targetX = exit.x;
          g.targetY = exit.y + 16;
          continue;
        }

        g.stayTimer -= scaledDt;
        cell.stayProgress = Math.min(1, Math.max(0, 1 - g.stayTimer / g.stayDuration));

        if (g.stayTimer <= 0) {
          // Check-out: bayar dasar (Standard / Deluxe / Hot Tub / Executive) + bonus bunga + bonus Dapur + Event & Rating
          const { flowerStayBonus: rawFlowerBonus } = getCabinPlantBonuses(g.cabin.r, g.cabin.c);
          const flowerStayBonus = Math.round(rawFlowerBonus * (ev.plantBonusMult || 1));
          const kitchenStayBonus = Math.round(getKitchenHourlyBonus() * (g.stayDuration || 0));
          const tierDef = CABIN_TIERS[getCabinVariant(cell)] || CABIN_TIERS.standard;
          const hadFoodServed = Boolean(cell.foodServed);
          const isHighTier = tierDef.id === "deluxe_hottub" || tierDef.id === "executive";
          const eventPayMult =
            ev.id === "thick_fog" && tierDef.id === "standard"
              ? 1.0
              : isHighTier && ev.premiumTipMult
                ? ev.premiumTipMult
                : ev.paymentMult || 1.0;
          const ratingPayMult = state.rating >= 4.5 ? 1.1 : 1.0;
          const baseCheckout = Math.round(tierDef.guestPayment * eventPayMult * ratingPayMult);
          const totalPayment = baseCheckout + flowerStayBonus + kitchenStayBonus;
          const cabinR = g.cabin.r;
          const cabinC = g.cabin.c;

          cell.status = "dirty";
          cell.reservedBy = null;
          cell.assignedServiceStaffId = null;
          cell.roomServiceDelivered = false;
          cell.foodPending = false;
          cell.foodServed = false;
          cell.stayProgress = 0;
          cell.useCount = (cell.useCount || 0) + 1;

          // Setelah dipakai >= 2 kali, kabin berpeluang rusak & butuh Technician (2x saat Badai Cikole)
          const breakProb = Math.min(0.85, 0.35 * (ev.breakChanceMult || 1));
          if (cell.useCount >= 2 && !cell.isBroken && Math.random() < breakProb) {
            cell.isBroken = true;
            cell.repairProgress = 0;
            addFloatingText(g.x, g.y - state.board.tileSize * 0.58, "Kabin Rusak!", "#6ea8fe");
          }

          state.balance += totalPayment;
          state.profit += totalPayment;
          state.dayIncome += totalPayment;
          state.dayProfit += totalPayment;

          computeGuestReviewForCheckout(cell, cabinR, cabinC, hadFoodServed);
          playSfx("coin");
          recordMissionProgress("serve_guests", 1);
          recordMissionProgress("earn_income", totalPayment);

          addFloatingText(
            g.x,
            g.y - state.board.tileSize * 0.35,
            `+${totalPayment}`,
            PALETTE.warmYellow
          );

          g.paid = true;
          g.cabin = null;
          g.state = "leaving";
          g.targetX = exit.x + (Math.random() - 0.5) * 20;
          g.targetY = exit.y + 20;
          updateHUD();
          updateTooltip();
          checkWinLose();
        }
      } else if (g.state === "to_entrance") {
        const dx = g.targetX - g.x;
        const dy = g.targetY - g.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 4) {
          g.state = "turned_away";
          g.waitTimer = 0.65;
          addFloatingText(g.x, g.y - 12, "Tidak ada kabin!", "#ffb19f");
        } else {
          const step = Math.min(dist, g.speed * scaledDt);
          g.x += (dx / dist) * step;
          g.y += (dy / dist) * step;
          g.bobPhase += scaledDt * 7.5;
        }
      } else if (g.state === "turned_away") {
        g.waitTimer -= scaledDt;
        if (g.waitTimer <= 0) {
          g.state = "leaving";
          g.targetX = exit.x + (Math.random() - 0.5) * 20;
          g.targetY = exit.y + 20;
        }
      } else if (g.state === "leaving") {
        const dx = g.targetX - g.x;
        const dy = g.targetY - g.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 6 || g.y > state.viewport.height + 14) {
          state.guests.splice(i, 1);
        } else {
          const step = Math.min(dist, g.speed * scaledDt);
          g.x += (dx / dist) * step;
          g.y += (dy / dist) * step;
          g.bobPhase += scaledDt * 7.5;
        }
      }
    }
  }

  function updateStaff(dt) {
    if (state.speed <= 0 || state.staff.length === 0) return;

    const scaledDt = dt * state.speed;
    let statusChanged = false;
    let anyWorking = false;

    const hasIncomingGuest = state.guests.some((g) => g.state === "to_cabin");

    for (let i = 0; i < state.staff.length; i++) {
      const s = state.staff[i];

      // ---------------------------------------------------------------------
      // ROLE 1: RECEPTION (berjaga di gerbang & mempercepat check-in tamu)
      // ---------------------------------------------------------------------
      if (s.role === "reception") {
        const standby = getStaffStandbyPoint(i);
        const dx = standby.x - s.x;
        const dy = standby.y - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const step = Math.min(dist, s.speed * scaledDt);
          s.x += (dx / dist) * step;
          s.y += (dy / dist) * step;
          s.bobPhase += scaledDt * 10;
        }

        const nextState = hasIncomingGuest ? "working" : "idle";
        const nextLabel = hasIncomingGuest ? "Melayani Check-in" : "Siaga";
        if (s.state !== nextState || s.statusLabel !== nextLabel) {
          s.state = nextState;
          s.statusLabel = nextLabel;
          statusChanged = true;
        }
        continue;
      }

      // ---------------------------------------------------------------------
      // ROLE 2: HOUSEKEEPING (membersihkan kabin kotor)
      // ---------------------------------------------------------------------
      if (s.role === "housekeeping") {
        if (s.state === "idle") {
          const dirty = findDirtyCabin(s.x, s.y);
          if (dirty) {
            dirty.cell.assignedStaffId = s.id;
            dirty.cell.cleanProgress = 0;
            s.state = "moving";
            s.statusLabel = "Menuju Kabin";
            s.cabin = { r: dirty.r, c: dirty.c };
            s.targetX = dirty.pos.x;
            s.targetY = dirty.pos.y;
            statusChanged = true;
          } else {
            const standby = getStaffStandbyPoint(i);
            const dx = standby.x - s.x;
            const dy = standby.y - s.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 3) {
              const step = Math.min(dist, s.speed * 0.75 * scaledDt);
              s.x += (dx / dist) * step;
              s.y += (dy / dist) * step;
              s.bobPhase += scaledDt * 9;
            }
          }
        } else if (s.state === "moving") {
          const cell = s.cabin ? state.grid[s.cabin.r][s.cabin.c] : null;
          if (!cell || cell.type !== "bobocabin" || cell.status !== "dirty") {
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            statusChanged = true;
            continue;
          }

          const dx = s.targetX - s.x;
          const dy = s.targetY - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 4) {
            s.x = s.targetX;
            s.y = s.targetY;
            s.state = "working";
            s.statusLabel = "Membersihkan";
            s.workDuration = CLEANING_DURATION_SEC;
            s.workTimer = CLEANING_DURATION_SEC;
            cell.cleanProgress = 0;
            addFloatingText(s.x, s.y - state.board.tileSize * 0.35, "Membersihkan...", "#8ce99a");
            statusChanged = true;
          } else {
            const step = Math.min(dist, s.speed * scaledDt);
            s.x += (dx / dist) * step;
            s.y += (dy / dist) * step;
            s.bobPhase += scaledDt * 7.5;
          }
        } else if (s.state === "working") {
          anyWorking = true;
          const cell = s.cabin ? state.grid[s.cabin.r][s.cabin.c] : null;
          if (!cell || cell.type !== "bobocabin" || cell.status !== "dirty") {
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            s.workTimer = 0;
            statusChanged = true;
            continue;
          }

          s.workTimer -= scaledDt;
          cell.cleanProgress = Math.min(1, Math.max(0, 1 - s.workTimer / s.workDuration));

          if (s.workTimer <= 0) {
            cell.status = "clean";
            cell.assignedStaffId = null;
            cell.cleanProgress = 0;
            addFloatingText(s.x, s.y - state.board.tileSize * 0.35, "Bersih!", "#8ce99a");
            recordMissionProgress("clean_cabins", 1);
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            s.workTimer = 0;
            statusChanged = true;
            updateHUD();
            updateTooltip();
          }
        }
        continue;
      }

      // ---------------------------------------------------------------------
      // ROLE 3: ROOM SERVICE (mengantar layanan ke tamu di kabin terisi)
      // ---------------------------------------------------------------------
      if (s.role === "room_service") {
        if (s.state === "idle") {
          const occupied = findOccupiedCabinForService(s.x, s.y);
          if (occupied) {
            occupied.cell.assignedServiceStaffId = s.id;
            s.state = "moving";
            s.statusLabel = "Menuju Tamu";
            s.cabin = { r: occupied.r, c: occupied.c };
            s.targetX = occupied.pos.x;
            s.targetY = occupied.pos.y;
            statusChanged = true;
          } else {
            const standby = getStaffStandbyPoint(i);
            const dx = standby.x - s.x;
            const dy = standby.y - s.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 3) {
              const step = Math.min(dist, s.speed * 0.75 * scaledDt);
              s.x += (dx / dist) * step;
              s.y += (dy / dist) * step;
              s.bobPhase += scaledDt * 9;
            }
          }
        } else if (s.state === "moving") {
          const cell = s.cabin ? state.grid[s.cabin.r][s.cabin.c] : null;
          if (!cell || cell.type !== "bobocabin" || cell.status !== "occupied") {
            if (cell && cell.assignedServiceStaffId === s.id) cell.assignedServiceStaffId = null;
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            statusChanged = true;
            continue;
          }

          const dx = s.targetX - s.x;
          const dy = s.targetY - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 4) {
            s.x = s.targetX;
            s.y = s.targetY;
            s.state = "working";
            s.statusLabel = "Antar Layanan";
            s.workDuration = ROOM_SERVICE_DURATION_SEC;
            s.workTimer = ROOM_SERVICE_DURATION_SEC;
            addFloatingText(s.x, s.y - state.board.tileSize * 0.35, "Room Service...", "#ff9f68");
            statusChanged = true;
          } else {
            const step = Math.min(dist, s.speed * scaledDt);
            s.x += (dx / dist) * step;
            s.y += (dy / dist) * step;
            s.bobPhase += scaledDt * 7.5;
          }
        } else if (s.state === "working") {
          anyWorking = true;
          const cell = s.cabin ? state.grid[s.cabin.r][s.cabin.c] : null;
          if (!cell || cell.type !== "bobocabin" || cell.status !== "occupied") {
            if (cell && cell.assignedServiceStaffId === s.id) cell.assignedServiceStaffId = null;
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            s.workTimer = 0;
            statusChanged = true;
            continue;
          }

          s.workTimer -= scaledDt;
          if (s.workTimer <= 0) {
            cell.roomServiceDelivered = true;
            cell.assignedServiceStaffId = null;

            state.balance += ROOM_SERVICE_BONUS;
            state.profit += ROOM_SERVICE_BONUS;
            state.dayIncome += ROOM_SERVICE_BONUS;
            state.dayProfit += ROOM_SERVICE_BONUS;

            addFloatingText(
              s.x,
              s.y - state.board.tileSize * 0.35,
              `Layanan +${ROOM_SERVICE_BONUS}`,
              "#ff9f68"
            );

            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            s.workTimer = 0;
            statusChanged = true;
            updateHUD();
            checkWinLose();
          }
        }
        continue;
      }

      // ---------------------------------------------------------------------
      // ROLE 4: GARDENER (merawat tanaman layu & taman hutan pinus)
      // ---------------------------------------------------------------------
      if (s.role === "gardener") {
        if (s.state === "idle") {
          const wilted = findWiltedPlant(s.x, s.y);
          if (wilted) {
            wilted.cell.assignedGardenerId = s.id;
            s.cabin = { r: wilted.r, c: wilted.c };
            s.targetX = wilted.pos.x;
            s.targetY = wilted.pos.y;
            s.state = "moving";
            s.statusLabel = "Menuju Tanaman";
            statusChanged = true;
          } else {
            s.idleCooldown -= scaledDt;
            if (s.idleCooldown <= 0) {
              const spot = getOutdoorGardenPoint();
              s.cabin = null;
              s.targetX = spot.x;
              s.targetY = spot.y;
              s.state = "moving";
              s.statusLabel = "Menuju Taman";
              statusChanged = true;
            }
          }
        } else if (s.state === "moving") {
          if (s.cabin) {
            const plantCell = state.grid[s.cabin.r] ? state.grid[s.cabin.r][s.cabin.c] : null;
            if (!plantCell || !isPlantType(plantCell.type) || !isPlantWilted(plantCell)) {
              if (plantCell && plantCell.assignedGardenerId === s.id) {
                plantCell.assignedGardenerId = null;
              }
              s.cabin = null;
              s.state = "idle";
              s.statusLabel = "Siaga";
              statusChanged = true;
              continue;
            }
            const pos = tileToPixelCenter(s.cabin.r, s.cabin.c);
            s.targetX = pos.x;
            s.targetY = pos.y;
          }

          const dx = s.targetX - s.x;
          const dy = s.targetY - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 4) {
            s.x = s.targetX;
            s.y = s.targetY;
            s.state = "working";
            s.statusLabel = s.cabin ? "Merawat Tanaman" : "Merawat Area";
            const dur = s.cabin ? ECONOMY.plant.careSeconds : GARDENER_DURATION_SEC;
            s.workDuration = dur;
            s.workTimer = dur;
            statusChanged = true;
          } else {
            const step = Math.min(dist, s.speed * scaledDt);
            s.x += (dx / dist) * step;
            s.y += (dy / dist) * step;
            s.bobPhase += scaledDt * 10;
          }
        } else if (s.state === "working") {
          anyWorking = true;
          if (s.cabin) {
            const plantCell = state.grid[s.cabin.r] ? state.grid[s.cabin.r][s.cabin.c] : null;
            if (!plantCell || !isPlantType(plantCell.type)) {
              s.cabin = null;
              s.state = "idle";
              s.statusLabel = "Siaga";
              s.workTimer = 0;
              statusChanged = true;
              continue;
            }
          }

          s.workTimer -= scaledDt;
          if (s.workTimer <= 0) {
            if (s.cabin) {
              const plantCell = state.grid[s.cabin.r][s.cabin.c];
              if (plantCell && isPlantType(plantCell.type)) {
                plantCell.health = ECONOMY.plant.maxHealth;
                plantCell.plantStatus = "sehat";
                plantCell.assignedGardenerId = null;
                addFloatingText(s.x, s.y - 12, "Tanaman Sehat!", "#74c69d");
              }
              s.cabin = null;
              s.state = "idle";
              s.statusLabel = "Siaga";
              s.workTimer = 0;
              s.idleCooldown = 0.6;
              statusChanged = true;
              updateHUD();
            } else {
              state.balance += GARDENER_BONUS;
              state.profit += GARDENER_BONUS;
              state.dayIncome += GARDENER_BONUS;
              state.dayProfit += GARDENER_BONUS;

              addFloatingText(s.x, s.y - 12, `Area Rapi +${GARDENER_BONUS}`, "#74c69d");

              s.state = "idle";
              s.statusLabel = "Siaga";
              s.workTimer = 0;
              s.idleCooldown = 1.6;
              statusChanged = true;
              updateHUD();
              checkWinLose();
            }
          }
        }
        continue;
      }

      // ---------------------------------------------------------------------
      // ROLE 5: TECHNICIAN (memperbaiki kabin rusak)
      // ---------------------------------------------------------------------
      if (s.role === "technician") {
        if (s.state === "idle") {
          const broken = findBrokenCabin(s.x, s.y);
          if (broken) {
            broken.cell.assignedTechId = s.id;
            broken.cell.repairProgress = 0;
            s.state = "moving";
            s.statusLabel = "Menuju Kabin";
            s.cabin = { r: broken.r, c: broken.c };
            s.targetX = broken.pos.x;
            s.targetY = broken.pos.y;
            statusChanged = true;
          } else {
            const standby = getStaffStandbyPoint(i);
            const dx = standby.x - s.x;
            const dy = standby.y - s.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 3) {
              const step = Math.min(dist, s.speed * 0.75 * scaledDt);
              s.x += (dx / dist) * step;
              s.y += (dy / dist) * step;
              s.bobPhase += scaledDt * 9;
            }
          }
        } else if (s.state === "moving") {
          const cell = s.cabin ? state.grid[s.cabin.r][s.cabin.c] : null;
          if (!cell || cell.type !== "bobocabin" || !cell.isBroken) {
            if (cell && cell.assignedTechId === s.id) cell.assignedTechId = null;
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            statusChanged = true;
            continue;
          }

          const dx = s.targetX - s.x;
          const dy = s.targetY - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 4) {
            s.x = s.targetX;
            s.y = s.targetY;
            s.state = "working";
            s.statusLabel = "Memperbaiki";
            s.workDuration = REPAIR_DURATION_SEC;
            s.workTimer = REPAIR_DURATION_SEC;
            cell.repairProgress = 0;
            addFloatingText(s.x, s.y - state.board.tileSize * 0.35, "Memperbaiki...", "#6ea8fe");
            statusChanged = true;
          } else {
            const step = Math.min(dist, s.speed * scaledDt);
            s.x += (dx / dist) * step;
            s.y += (dy / dist) * step;
            s.bobPhase += scaledDt * 7.5;
          }
        } else if (s.state === "working") {
          anyWorking = true;
          const cell = s.cabin ? state.grid[s.cabin.r][s.cabin.c] : null;
          if (!cell || cell.type !== "bobocabin" || !cell.isBroken) {
            if (cell && cell.assignedTechId === s.id) cell.assignedTechId = null;
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            s.workTimer = 0;
            statusChanged = true;
            continue;
          }

          s.workTimer -= scaledDt;
          cell.repairProgress = Math.min(1, Math.max(0, 1 - s.workTimer / s.workDuration));

          if (s.workTimer <= 0) {
            cell.isBroken = false;
            cell.assignedTechId = null;
            cell.repairProgress = 0;
            addFloatingText(s.x, s.y - state.board.tileSize * 0.35, "Diperbaiki!", "#6ea8fe");
            s.cabin = null;
            s.state = "idle";
            s.statusLabel = "Siaga";
            s.workTimer = 0;
            statusChanged = true;
            updateHUD();
            updateTooltip();
          }
        }
      }
    }

    state.staffUiTimer += dt;
    if (statusChanged || (anyWorking && state.staffUiTimer >= 0.15)) {
      state.staffUiTimer = 0;
      updateStaffPanel();
    }
  }

  function enqueueFoodOrder(r, c) {
    if (state.foodQueue.some((item) => item.r === r && item.c === c)) return;
    state.foodQueue.push({ r, c });
  }

  function syncChefsToKitchens() {
    const kitchens = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && (cell.type === "reception_kitchen" || cell.type === "kitchen")) {
          kitchens.push({ r, c });
        }
      }
    }

    const hiredChefs = state.staff.filter((s) => s.role === "chef");
    const activeIds = new Set();

    if (kitchens.length > 0 && hiredChefs.length > 0) {
      for (let i = 0; i < hiredChefs.length; i++) {
        const staffMember = hiredChefs[i];
        const kitchen = kitchens[i % kitchens.length];
        const id = `chef_staff_${staffMember.id}`;
        activeIds.add(id);

        let existing = state.chefs.find((ch) => ch.id === id);
        if (!existing) {
          const kPos = tileToPixelCenter(kitchen.r, kitchen.c);
          const jitter = ((i % 3) - 1) * 7;
          existing = {
            id,
            staffId: staffMember.id,
            kitchenR: kitchen.r,
            kitchenC: kitchen.c,
            x: kPos.x + jitter,
            y: kPos.y + state.board.tileSize * 0.22,
            targetX: kPos.x + jitter,
            targetY: kPos.y + state.board.tileSize * 0.22,
            state: "idle", // "idle" | "delivering" | "returning"
            targetCabin: null,
            bobPhase: Math.random() * Math.PI * 2,
          };
          state.chefs.push(existing);
        } else {
          existing.kitchenR = kitchen.r;
          existing.kitchenC = kitchen.c;
        }

        // Sinkronkan status Koki ke panel Staf Resort
        staffMember.state = existing.state === "idle" ? "idle" : "moving";
        staffMember.statusLabel =
          existing.state === "delivering"
            ? "Antar Makanan"
            : existing.state === "returning"
              ? "Kembali"
              : "Siaga";
      }
    } else {
      for (const staffMember of hiredChefs) {
        staffMember.state = "idle";
        staffMember.statusLabel = kitchens.length === 0 ? "Butuh Dapur" : "Siaga";
      }
    }

    // Hapus chef yang sudah tidak aktif
    for (let i = state.chefs.length - 1; i >= 0; i--) {
      if (!activeIds.has(state.chefs[i].id)) {
        state.chefs.splice(i, 1);
      }
    }

    // Jika tidak ada Resepsionis & Dapur atau belum ada Koki, bersihkan ikon & antrian makanan
    if (activeIds.size === 0) {
      state.foodQueue = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = state.grid[r][c];
          if (cell && cell.foodPending) {
            cell.foodPending = false;
          }
        }
      }
    }
  }

  function updateChefs(dt) {
    syncChefsToKitchens();
    if (state.chefs.length === 0) return;

    // Pastikan kabin yang sudah terisi tamu saat Dapur baru dibangun ikut mendapat ikon & antrian makanan
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (
          cell &&
          cell.type === "bobocabin" &&
          cell.status === "occupied" &&
          !cell.foodPending &&
          !cell.foodServed
        ) {
          cell.foodPending = true;
          enqueueFoodOrder(r, c);
        }
      }
    }

    if (state.speed <= 0) return;
    const scaledDt = dt * state.speed;
    const chefSpeed = ECONOMY.food.chefSpeed;

    for (const chef of state.chefs) {
      const kPos = tileToPixelCenter(chef.kitchenR, chef.kitchenC);

      if (chef.state === "idle") {
        chef.x = kPos.x;
        chef.y = kPos.y;
        chef.targetX = kPos.x;
        chef.targetY = kPos.y;

        // Ambil pesanan berikutnya dari antrian jika ada
        while (state.foodQueue.length > 0) {
          const order = state.foodQueue.shift();
          const targetCell = state.grid[order.r] ? state.grid[order.r][order.c] : null;
          if (
            targetCell &&
            targetCell.type === "bobocabin" &&
            targetCell.status === "occupied" &&
            targetCell.foodPending
          ) {
            const cPos = tileToPixelCenter(order.r, order.c);
            chef.targetCabin = { r: order.r, c: order.c };
            chef.targetX = cPos.x;
            chef.targetY = cPos.y;
            chef.state = "delivering";
            break;
          }
        }
      } else if (chef.state === "delivering") {
        const tc = chef.targetCabin;
        const targetCell = tc && state.grid[tc.r] ? state.grid[tc.r][tc.c] : null;
        if (
          !targetCell ||
          targetCell.type !== "bobocabin" ||
          targetCell.status !== "occupied" ||
          !targetCell.foodPending
        ) {
          chef.targetCabin = null;
          chef.state = "returning";
          chef.targetX = kPos.x;
          chef.targetY = kPos.y;
          continue;
        }

        const cPos = tileToPixelCenter(tc.r, tc.c);
        chef.targetX = cPos.x;
        chef.targetY = cPos.y;
        const dx = chef.targetX - chef.x;
        const dy = chef.targetY - chef.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 5) {
          // Makanan sampai! Hapus ikon piring & beri bonus pendapatan kecil
          targetCell.foodPending = false;
          targetCell.foodServed = true;
          const foodBonus = ECONOMY.food.bonus;
          state.balance += foodBonus;
          state.profit += foodBonus;
          state.dayIncome += foodBonus;
          state.dayProfit += foodBonus;
          addFloatingText(
            cPos.x,
            cPos.y - state.board.tileSize * 0.45,
            `Makanan +${foodBonus}`,
            "#ffe066"
          );
          updateHUD();

          chef.targetCabin = null;
          chef.state = "returning";
          chef.targetX = kPos.x;
          chef.targetY = kPos.y;
        } else {
          const step = Math.min(dist, chefSpeed * scaledDt);
          chef.x += (dx / dist) * step;
          chef.y += (dy / dist) * step;
          chef.bobPhase += scaledDt * 7.5;
        }
      } else if (chef.state === "returning") {
        chef.targetX = kPos.x;
        chef.targetY = kPos.y;
        const dx = chef.targetX - chef.x;
        const dy = chef.targetY - chef.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 5) {
          chef.x = kPos.x;
          chef.y = kPos.y;
          chef.state = "idle";
        } else {
          const step = Math.min(dist, chefSpeed * scaledDt);
          chef.x += (dx / dist) * step;
          chef.y += (dy / dist) * step;
          chef.bobPhase += scaledDt * 7.5;
        }
      }
    }
  }

  // =========================================================================
  // UPDATE LOOP (LOGIKA & ANIMASI)
  // =========================================================================
  function update(dt) {
    state.elapsedTime += dt;

    // 1. Progres siklus hari (hanya saat bermain)
    if (state.gameStatus === "playing" && state.speed > 0) {
      state.dayProgress += (dt * state.speed) / DAY_DURATION_SEC;
      if (state.dayProgress >= 1) {
        completeDay();
      } else {
        dayProgressFillEl.style.width = `${Math.floor(state.dayProgress * 100)}%`;
        timeOfDayEl.textContent = getTimeOfDayLabel(state.dayProgress);
      }
    }

    // 2. Animasi pop-in bangunan baru
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && cell.popScale < 1) {
          cell.popScale = Math.min(1, cell.popScale + dt * 4.5);
        }
      }
    }

    // 3. Gerakan kabut tipis Cikole
    const { width } = state.viewport;
    for (const cloud of state.mistClouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - cloud.rx > width) {
        cloud.x = -cloud.rx;
      }
    }

    // 4. Partikel bara api unggun
    const simSpeed = state.speed === 0 ? 0.35 : state.speed;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        if (cell && cell.type === "campfire" && Math.random() < dt * 3.5 * simSpeed) {
          const pos = tileToPixelCenter(r, c);
          state.embers.push({
            x: pos.x + (Math.random() - 0.5) * 8,
            y: pos.y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 10,
            vy: -(14 + Math.random() * 14),
            life: 0.9 + Math.random() * 0.6,
            maxLife: 1.5,
            size: 1.5 + Math.random() * 1.8,
          });
        }
      }
    }

    for (let i = state.embers.length - 1; i >= 0; i--) {
      const e = state.embers[i];
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.life -= dt;
      if (e.life <= 0) state.embers.splice(i, 1);
    }

    if (state.gameStatus === "playing") {
      // 5. Kedatangan tamu, check-in, menginap, check-out (+100), dan pergi
      updateGuests(dt);

      // 6. Staf housekeeping membersihkan kabin kotor
      updateStaff(dt);

      // 6b. Chef dari Dapur mengantar makanan ke kabin yang ditempati tamu
      updateChefs(dt);
    }

    // 7. Floating text profit / biaya
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  // =========================================================================
  // RENDERER THREE.JS (KAMERA ORTOGRAFIS ISOMETRIK + BAYANGAN)
  // =========================================================================
  function getNightFactor() {
    // 0 saat siang, meningkat halus saat sore menuju malam
    if (state.dayProgress < 0.55) return 0;
    if (state.dayProgress < 0.78) {
      return ((state.dayProgress - 0.55) / 0.23) * 0.55;
    }
    return 0.55 + ((state.dayProgress - 0.78) / 0.22) * 0.3;
  }

  function tileToWorld(r, c) {
    return {
      x: c - (GRID_SIZE - 1) / 2,
      z: r - (GRID_SIZE - 1) / 2,
    };
  }

  // Elevasi medan pegunungan Cikole: lembah landai di gerbang/parkiran (+Z), perbukitan halus di area resort, dan pegunungan berlapis di sekeliling
  function getTerrainElevation(x, z) {
    const half = GRID_SIZE / 2;
    // Area gerbang & parkiran depan (+Z) landai mulus di y = 0
    const gateMaskZ = Math.max(0, Math.min(1, (half - 0.4 - z) / 5.5));
    const gateLaneX = Math.max(0, Math.min(1, (Math.abs(x) - 4.2) / 4.2));
    const entranceFlatMask = Math.max(
      gateMaskZ * gateMaskZ * (3 - 2 * gateMaskZ),
      gateLaneX * (z < half + 3.5 ? 0.45 : 0.15)
    );

    // Lereng bukit lembut di dalam area resort (maks ~1.35 agar nyaman & alami tanpa anak tangga tajam)
    const normZ = Math.max(0, Math.min(1, (half - z) / GRID_SIZE));
    const gentleSlope = normZ * normZ * 0.95;
    const rollingHills =
      Math.sin(x * 0.21 + 0.6) * Math.cos(z * 0.19 - 0.3) * 0.26 +
      Math.sin((x * 0.15 - z * 0.14) + 1.2) * 0.18 +
      Math.cos((x + z) * 0.28) * 0.07;

    let h = Math.max(0, (gentleSlope + rollingHills + 0.12) * entranceFlatMask);

    // Pegunungan alami berlapis di luar area resort (belakang -Z & sisi kiri/kanan)
    const outX = Math.max(0, Math.abs(x) - (half + 1.4));
    const outZBack = Math.max(0, -(z + half + 1.2));
    const outZFront = Math.max(0, z - (half + 5.5));
    if (outX > 0 || outZBack > 0) {
      const distOut = Math.hypot(outX * 0.92, outZBack * 1.05);
      // Smoothstep agar transisi dari lahan resort ke lereng gunung sangat halus
      const s = Math.min(1, distOut / 18);
      const smoothRise = s * s * (3 - 2 * s);
      const frontGuard = Math.max(0, Math.min(1, (half + 3.5 - z) / 14));
      const ridgeA = 0.65 + 0.35 * Math.sin(x * 0.11 + 0.9) * Math.cos(z * 0.1 - 0.5);
      const ridgeB = 0.28 * Math.sin(x * 0.22 - z * 0.18 + 2.1);
      const ridgeC = 0.14 * Math.cos(x * 0.37 + z * 0.29);
      const mountainH = (smoothRise * 10.5 + distOut * 0.22) * (ridgeA + ridgeB + ridgeC) * frontGuard;
      h += Math.max(0, mountainH);
    }
    if (outZFront > 0) {
      h = Math.max(-0.35, h - outZFront * 0.03);
    }
    return h;
  }

  function getTileElevation(r, c) {
    const pos = tileToWorld(r, c);
    return getTerrainElevation(pos.x, pos.z);
  }

  function pixelToWorld(px, py) {
    const tileSize = Math.max(1, state.board.tileSize || 48);
    const centerX = state.board.x + state.board.size / 2;
    const centerY = state.board.y + state.board.size / 2;
    return {
      x: (px - centerX) / tileSize,
      z: (py - centerY) / tileSize,
    };
  }

  function getCabinVariant(cell) {
    const raw = (cell.cabin && cell.cabin.type) || cell.cabinType || cell.type || "standard";
    if (raw === "executive" || raw === "deluxe_hottub" || raw === "deluxe") {
      return raw;
    }
    return "standard";
  }

  function createInstancedPineForest(treeSpecs) {
    const group = new THREE.Group();
    const count = treeSpecs.length;
    if (count === 0) return group;

    // 4 InstancedMesh low-poly: 1 batang + 3 lapis kerucut pinus (hanya 4 draw call total)
    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.45, 5);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      flatShading: true,
    });
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;

    const tierConfigs = [
      { geo: new THREE.ConeGeometry(0.5, 0.7, 6), baseY: 0.62 },
      { geo: new THREE.ConeGeometry(0.39, 0.62, 6), baseY: 1.05 },
      { geo: new THREE.ConeGeometry(0.26, 0.54, 6), baseY: 1.44 },
    ];
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      flatShading: true,
    });
    const tierInsts = tierConfigs.map((cfg) => {
      const inst = new THREE.InstancedMesh(cfg.geo, foliageMat, count);
      inst.castShadow = true;
      inst.receiveShadow = true;
      return inst;
    });

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const t = treeSpecs[i];
      const sx = t.scaleR;
      const sy = t.scaleH;
      const groundY = t.y || 0;

      // Batang pohon mengikuti elevasi lereng gunung
      dummy.position.set(t.x, groundY + 0.225 * sy, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(t.trunkHex);
      trunkInst.setColorAt(i, tmpColor);

      // 3 lapis daun pinus low-poly
      for (let layer = 0; layer < tierInsts.length; layer++) {
        dummy.position.set(t.x, groundY + tierConfigs[layer].baseY * sy, t.z);
        dummy.rotation.set(0, t.rotY + layer * 0.45, 0);
        dummy.scale.set(sx, sy, sx);
        dummy.updateMatrix();
        tierInsts[layer].setMatrixAt(i, dummy.matrix);

        tmpColor.set(t.colors[Math.min(layer, t.colors.length - 1)] || "#1e3d2b");
        tierInsts[layer].setColorAt(i, tmpColor);
      }
    }

    trunkInst.instanceMatrix.needsUpdate = true;
    if (trunkInst.instanceColor) trunkInst.instanceColor.needsUpdate = true;
    group.add(trunkInst);

    for (const inst of tierInsts) {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      group.add(inst);
    }

    group.userData.windData = {
      treeSpecs,
      tierConfigs,
      tierInsts,
      dummy: new THREE.Object3D(),
    };

    return group;
  }

  function createCabinMesh(variant) {
    const isStandard = variant === "standard";
    const isHotTub = variant === "deluxe_hottub";
    const isExecutive = variant === "executive";
    const isDeluxeFamily = !isStandard;
    const group = new THREE.Group();
    const tex = threeState.textures || {};

    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x202328,
      roughness: 0.6,
      metalness: 0.36,
      flatShading: true,
    });
    const ribMetalMat = new THREE.MeshStandardMaterial({
      color: 0x15171b,
      roughness: 0.66,
      metalness: 0.4,
    });
    const blackFrameMat = new THREE.MeshStandardMaterial({
      color: 0x17191d,
      roughness: 0.45,
      metalness: 0.4,
    });
    const gravelMat = new THREE.MeshStandardMaterial({
      color: 0x9b968e,
      roughness: 0.96,
    });
    const woodDeckMat = new THREE.MeshStandardMaterial({
      map: tex.woodDeck || null,
      color: tex.woodDeck ? 0xc2a182 : 0x6f4d32,
      roughness: 0.86,
    });
    const benchWoodMat = new THREE.MeshStandardMaterial({
      color: 0xb36b2c,
      roughness: 0.82,
    });

    // Jendela dengan MeshStandardMaterial & emissive kuning (malam / ditempati tamu)
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x5c7378,
      emissive: 0xffd54f,
      emissiveIntensity: 0.0,
      roughness: 0.18,
      metalness: 0.16,
    });

    const baseWallColor = tex.woodVertical
      ? isExecutive
        ? 0xf0ddb8
        : isHotTub
          ? 0xf5e5c4
          : isDeluxeFamily
            ? 0xebd4aa
            : 0xe6cb99
      : isDeluxeFamily
        ? 0xcfa66a
        : 0xcca15c;
    const dirtyWallColor = isDeluxeFamily ? 0x8f734a : 0x8a6d42;
    const wallMat = new THREE.MeshStandardMaterial({
      map: tex.woodVertical || null,
      color: baseWallColor,
      roughness: 0.82,
      flatShading: true,
    });

    let porchLampMat = null;
    let porchLight = null;
    const steamPuffs = [];
    let badgeX = 0.28;
    let badgeY = 0.8;
    let roofTopY = 0.8;

    if (isStandard) {
      // ==========================================================
      // BOBOCABIN STANDARD (Foto 1) — skala lebih ringkas dari Deluxe
      // Cangkang metal hitam asimetris miring + teras kayu dalam
      // + pintu kiri + dua jendela horizontal rendah di kanan
      // ==========================================================
      const stdGroup = new THREE.Group();
      stdGroup.scale.set(0.84, 0.84, 0.84);
      group.add(stdGroup);

      const shellDepth = 0.72;
      const zBack = -0.36;
      const zFront = zBack + shellDepth; // +0.36
      const zRecess = 0.16; // kedalaman teras menjorok 0.20

      // Alas kerikil tipis
      const gravelPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.03, 0.9),
        gravelMat
      );
      gravelPad.position.set(0, 0.015, 0.02);
      gravelPad.receiveShadow = true;
      stdGroup.add(gravelPad);

      // Profil luar asimetris (CCW: bawah-kiri -> bawah-kanan -> puncak -> atas-kiri)
      const outerShape = new THREE.Shape();
      outerShape.moveTo(-0.37, 0.05);
      outerShape.lineTo(0.4, 0.05);
      outerShape.lineTo(0.16, 0.79);
      outerShape.lineTo(-0.37, 0.56);
      outerShape.closePath();

      // Lubang dalam (CW) untuk membentuk bingkai overhang / cangkang tebal
      const hole = new THREE.Path();
      hole.moveTo(-0.325, 0.075);
      hole.lineTo(-0.325, 0.53);
      hole.lineTo(0.135, 0.735);
      hole.lineTo(0.35, 0.075);
      hole.closePath();
      outerShape.holes.push(hole);

      const shellGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: shellDepth,
        bevelEnabled: false,
      });
      const shellMesh = new THREE.Mesh(shellGeo, darkMetalMat);
      shellMesh.position.z = zBack;
      shellMesh.castShadow = true;
      shellMesh.receiveShadow = true;
      stdGroup.add(shellMesh);

      // Panel kayu cokelat tua di dalam bibir overhang kanan agar terasa hangat
      const innerWalnutMat = new THREE.MeshStandardMaterial({
        color: 0x523622,
        roughness: 0.88,
      });
      const innerRingShape = new THREE.Shape();
      innerRingShape.moveTo(-0.326, 0.076);
      innerRingShape.lineTo(0.351, 0.076);
      innerRingShape.lineTo(0.136, 0.736);
      innerRingShape.lineTo(-0.326, 0.531);
      innerRingShape.closePath();
      const innerHole = new THREE.Path();
      innerHole.moveTo(-0.312, 0.088);
      innerHole.lineTo(-0.312, 0.52);
      innerHole.lineTo(0.128, 0.718);
      innerHole.lineTo(0.334, 0.088);
      innerHole.closePath();
      innerRingShape.holes.push(innerHole);

      const liningMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(innerRingShape, {
          depth: zFront - zRecess - 0.005,
          bevelEnabled: false,
        }),
        innerWalnutMat
      );
      liningMesh.position.z = zRecess;
      stdGroup.add(liningMesh);

      // Isi badan kabin dari belakang hingga dinding depan yang menjorok (CCW)
      const bodyShape = new THREE.Shape();
      bodyShape.moveTo(-0.33, 0.07);
      bodyShape.lineTo(0.355, 0.07);
      bodyShape.lineTo(0.14, 0.74);
      bodyShape.lineTo(-0.33, 0.535);
      bodyShape.closePath();

      const bodyDepth = zRecess - zBack;
      const bodyMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bodyShape, {
          depth: bodyDepth,
          bevelEnabled: false,
        }),
        wallMat
      );
      bodyMesh.position.z = zBack;
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      stdGroup.add(bodyMesh);

      // Penutup belakang metal hitam agar solid dari semua sudut (CCW)
      const backCapShape = new THREE.Shape();
      backCapShape.moveTo(-0.37, 0.05);
      backCapShape.lineTo(0.4, 0.05);
      backCapShape.lineTo(0.16, 0.79);
      backCapShape.lineTo(-0.37, 0.56);
      backCapShape.closePath();
      const backCap = new THREE.Mesh(
        new THREE.ExtrudeGeometry(backCapShape, {
          depth: 0.03,
          bevelEnabled: false,
        }),
        darkMetalMat
      );
      backCap.position.z = zBack - 0.025;
      backCap.castShadow = true;
      stdGroup.add(backCap);

      // Rusuk gelombang metal vertikal di dinding kiri (-X)
      const leftRibGeo = new THREE.BoxGeometry(0.018, 0.5, 0.022);
      for (let i = 0; i < 8; i++) {
        const rib = new THREE.Mesh(leftRibGeo, ribMetalMat);
        rib.position.set(-0.376, 0.305, zBack + 0.06 + i * 0.086);
        stdGroup.add(rib);
      }

      // Garis sambungan atap miring kanan-atas
      const slopeDx = 0.4 - 0.16;
      const slopeDy = 0.79 - 0.05;
      const slopeLen = Math.hypot(slopeDx, slopeDy);
      const slopeAngle = Math.atan2(slopeDy, slopeDx);
      const rightRibGeo = new THREE.BoxGeometry(slopeLen, 0.018, 0.022);
      for (let i = 0; i < 5; i++) {
        const rib = new THREE.Mesh(rightRibGeo, ribMetalMat);
        rib.position.set((0.16 + 0.4) / 2 + 0.008, (0.79 + 0.05) / 2, zBack + 0.09 + i * 0.13);
        rib.rotation.z = -slopeAngle;
        stdGroup.add(rib);
      }

      // Teras kayu depan + anak tangga kiri
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.04, 0.22),
        woodDeckMat
      );
      deck.position.set(0.01, 0.068, zRecess + 0.1);
      deck.receiveShadow = true;
      stdGroup.add(deck);

      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.032, 0.1),
        woodDeckMat
      );
      step.position.set(-0.18, 0.042, zFront + 0.05);
      step.receiveShadow = true;
      stdGroup.add(step);

      // Pintu kayu kiri di dalam bingkai hitam
      const doorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.19, 0.43, 0.02),
        blackFrameMat
      );
      doorFrame.position.set(-0.22, 0.29, zRecess + 0.008);
      stdGroup.add(doorFrame);

      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.155, 0.4, 0.026),
        wallMat
      );
      doorPanel.position.set(-0.22, 0.285, zRecess + 0.012);
      stdGroup.add(doorPanel);

      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.045, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.8 })
      );
      handle.position.set(-0.165, 0.24, zRecess + 0.03);
      stdGroup.add(handle);

      // Panel nomor/kartu kecil di samping pintu
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.045, 0.012),
        new THREE.MeshStandardMaterial({ color: 0x245e40, roughness: 0.6 })
      );
      plaque.position.set(-0.08, 0.31, zRecess + 0.01);
      stdGroup.add(plaque);

      // Dua jendela horizontal rendah khas Bobocabin Standard (Foto 1)
      const twinFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.41, 0.115, 0.024),
        blackFrameMat
      );
      twinFrame.position.set(0.1, 0.195, zRecess + 0.01);
      stdGroup.add(twinFrame);

      for (const offsetX of [-0.095, 0.095]) {
        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(0.175, 0.075, 0.03),
          windowMat
        );
        pane.position.set(0.1 + offsetX, 0.195, zRecess + 0.015);
        stdGroup.add(pane);
      }

      // Bangku kayu kecil di luar kanan depan
      const benchTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.022, 0.09),
        woodDeckMat
      );
      benchTop.position.set(0.35, 0.11, zFront + 0.06);
      benchTop.castShadow = true;
      stdGroup.add(benchTop);

      for (const lx of [-0.06, 0.06]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.02, 0.08, 0.07),
          blackFrameMat
        );
        leg.position.set(0.35 + lx, 0.06, zFront + 0.06);
        stdGroup.add(leg);
      }

      badgeX = 0.22;
      badgeY = 0.64;
      roofTopY = 0.68;
    } else {
      // ==========================================================
      // BOBOCABIN DELUXE (Foto 2) — lebih besar, tinggi, dan panjang
      // Kabin atap pelana memanjang di atas pondasi batu
      // + jendela panoramik besar di depan + pintu samping & kanopi
      // + teras kerikil dengan tangga & meja bangku kayu + plang nomor
      // ==========================================================
      const bodyW = 0.7;
      const bodyHalfW = bodyW / 2;
      const bodyDepth = 0.94;
      const offsetX = -0.1;
      const zBack = -bodyDepth / 2; // -0.47
      const zFront = bodyDepth / 2; // +0.47

      // Alas kerikil & dek samping kanan
      const patioPad = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.03, 1.04),
        gravelMat
      );
      patioPad.position.set(0.02, 0.015, 0.01);
      patioPad.receiveShadow = true;
      group.add(patioPad);

      // Pondasi batu rustic lebih tinggi & kokoh di bawah kabin Deluxe
      const stoneBaseMat = new THREE.MeshStandardMaterial({
        color: 0x7a7165,
        roughness: 0.96,
        flatShading: true,
      });
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.08, 0.13, bodyDepth + 0.08),
        stoneBaseMat
      );
      plinth.position.set(offsetX, 0.075, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      // Aksen batu-batu kecil di sisi depan pondasi
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x5c5347,
        roughness: 0.98,
        flatShading: true,
      });
      for (let i = 0; i < 5; i++) {
        const rockF = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.035), rockMat);
        rockF.position.set(offsetX - 0.28 + i * 0.14, 0.068, zFront + 0.048);
        group.add(rockF);
      }

      // Badan utama atap pelana (gable) metal hitam lebih tinggi & lebar (CCW)
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-bodyHalfW, 0.14);
      gableShape.lineTo(bodyHalfW, 0.14);
      gableShape.lineTo(bodyHalfW, 0.72);
      gableShape.lineTo(0, 0.94);
      gableShape.lineTo(-bodyHalfW, 0.72);
      gableShape.closePath();

      const mainShell = new THREE.Mesh(
        new THREE.ExtrudeGeometry(gableShape, {
          depth: bodyDepth,
          bevelEnabled: false,
        }),
        darkMetalMat
      );
      mainShell.position.set(offsetX, 0, zBack);
      mainShell.castShadow = true;
      mainShell.receiveShadow = true;
      group.add(mainShell);

      // Rusuk metal vertikal di kedua dinding panjang (+X dan -X)
      const sideRibGeo = new THREE.BoxGeometry(0.016, 0.56, 0.022);
      for (let i = 0; i < 9; i++) {
        const rz = zBack + 0.06 + i * 0.102;
        const ribR = new THREE.Mesh(sideRibGeo, ribMetalMat);
        ribR.position.set(offsetX + bodyHalfW + 0.007, 0.43, rz);
        group.add(ribR);
        const ribL = new THREE.Mesh(sideRibGeo, ribMetalMat);
        ribL.position.set(offsetX - bodyHalfW - 0.007, 0.43, rz);
        group.add(ribL);
      }

      // Garis lis bubungan atap tipis
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.032, bodyDepth + 0.04),
        blackFrameMat
      );
      ridge.position.set(offsetX, 0.946, 0);
      group.add(ridge);

      // Fasad depan kayu birch hangat berbentuk gable (CCW, di dalam lis hitam)
      const facadeShape = new THREE.Shape();
      facadeShape.moveTo(-bodyHalfW + 0.018, 0.156);
      facadeShape.lineTo(bodyHalfW - 0.018, 0.156);
      facadeShape.lineTo(bodyHalfW - 0.018, 0.71);
      facadeShape.lineTo(0, 0.918);
      facadeShape.lineTo(-bodyHalfW + 0.018, 0.71);
      facadeShape.closePath();

      const frontFacade = new THREE.Mesh(
        new THREE.ExtrudeGeometry(facadeShape, {
          depth: 0.024,
          bevelEnabled: false,
        }),
        wallMat
      );
      frontFacade.position.set(offsetX, 0, zFront - 0.008);
      frontFacade.receiveShadow = true;
      group.add(frontFacade);

      // Jendela panoramik BESAR di fasad depan (ikonik Foto 2)
      const winFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.36, 0.03),
        blackFrameMat
      );
      winFrame.position.set(offsetX, 0.49, zFront + 0.013);
      group.add(winFrame);

      const bigWin = new THREE.Mesh(
        new THREE.BoxGeometry(0.555, 0.315, 0.034),
        windowMat
      );
      bigWin.position.set(offsetX, 0.49, zFront + 0.019);
      group.add(bigWin);

      // Pintu masuk hitam + kanopi kecil di dinding samping kanan (+X)
      const sideDoorX = offsetX + bodyHalfW + 0.01;
      const sideDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.46, 0.19),
        blackFrameMat
      );
      sideDoor.position.set(sideDoorX, 0.38, -0.02);
      group.add(sideDoor);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.022, 0.28),
        darkMetalMat
      );
      canopy.position.set(sideDoorX + 0.04, 0.625, -0.02);
      canopy.castShadow = true;
      group.add(canopy);

      // Lampu teras hangat di bawah kanopi samping
      porchLampMat = new THREE.MeshStandardMaterial({
        color: 0xffe494,
        emissive: 0xffcf4d,
        emissiveIntensity: 0.3,
        roughness: 0.25,
      });
      const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), porchLampMat);
      lampBulb.position.set(sideDoorX + 0.045, 0.595, -0.02);
      group.add(lampBulb);

      porchLight = new THREE.PointLight(0xffd266, 0, 2.8);
      porchLight.position.set(sideDoorX + 0.16, 0.56, -0.02);
      group.add(porchLight);

      // Dua anak tangga kayu hangat menuju pintu samping
      const stepTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.036, 0.25),
        benchWoodMat
      );
      stepTop.position.set(sideDoorX + 0.065, 0.135, -0.02);
      stepTop.castShadow = true;
      stepTop.receiveShadow = true;
      group.add(stepTop);

      const stepLow = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.034, 0.28),
        benchWoodMat
      );
      stepLow.position.set(sideDoorX + 0.18, 0.052, 0.1);
      stepLow.castShadow = true;
      stepLow.receiveShadow = true;
      group.add(stepLow);

      // Meja bangku kayu outdoor di area kerikil kanan
      const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.024, 0.3),
        benchWoodMat
      );
      tableTop.position.set(0.41, 0.135, -0.2);
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      group.add(tableTop);

      for (const lz of [-0.12, 0.12]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.11, 0.022),
          blackFrameMat
        );
        leg.position.set(0.41, 0.072, -0.2 + lz);
        group.add(leg);
      }

      // Plang nomor kabin hijau khas Bobocabin (seperti "Cabin 34" di Foto 2)
      const signPole = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.25, 0.02),
        blackFrameMat
      );
      signPole.position.set(offsetX - 0.24, 0.145, zFront + 0.06);
      group.add(signPole);

      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.085, 0.016),
        new THREE.MeshStandardMaterial({ color: 0x1b6b43, roughness: 0.55 })
      );
      signBoard.position.set(offsetX - 0.24, 0.275, zFront + 0.06);
      signBoard.castShadow = true;
      group.add(signBoard);

      const signTextBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.054, 0.022, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      signTextBar.position.set(offsetX - 0.24, 0.27, zFront + 0.061);
      group.add(signTextBar);

      if (isHotTub) {
        // ==========================================================
        // DELUXE CABIN HOT TUB (Galeri Resmi Bobocabin Cikole)
        // Dek kayu privat + Hot Tub kotak berlapis kayu gelap & air biru hangat
        // + payung teras gelap + pagar privasi bambu & tanaman hijau
        // ==========================================================
        const hottubDeck = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.05, 0.64),
          woodDeckMat
        );
        hottubDeck.position.set(0.43, 0.045, 0.06);
        hottubDeck.castShadow = true;
        hottubDeck.receiveShadow = true;
        group.add(hottubDeck);

        // Kotak Hot Tub berlapis kayu gelap + bibir putih keramik + air biru hangat berkilau
        const tubWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.78 });
        const tubBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.34), tubWoodMat);
        tubBody.position.set(0.44, 0.15, 0.14);
        tubBody.castShadow = true;
        tubBody.receiveShadow = true;
        group.add(tubBody);

        const tubRim = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.025, 0.32),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25 })
        );
        tubRim.position.set(0.44, 0.24, 0.14);
        group.add(tubRim);

        const tubWater = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.02, 0.26),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.48,
            roughness: 0.12,
            metalness: 0.1,
          })
        );
        tubWater.position.set(0.44, 0.246, 0.14);
        group.add(tubWater);

        // Uap air hangat mengepul pelan di atas Hot Tub
        const steamGeo = new THREE.SphereGeometry(0.045, 7, 6);
        for (let sp = 0; sp < 3; sp++) {
          const steamMat = new THREE.MeshBasicMaterial({
            color: 0xe6f6ff,
            transparent: true,
            opacity: 0.35,
            depthWrite: false,
          });
          const puff = new THREE.Mesh(steamGeo, steamMat);
          puff.position.set(0.44 + (sp - 1) * 0.06, 0.3 + sp * 0.07, 0.14 + (sp % 2 === 0 ? -0.03 : 0.03));
          puff.userData = {
            baseX: 0.44 + (sp - 1) * 0.055,
            baseZ: 0.14 + (sp % 2 === 0 ? -0.03 : 0.03),
            phase: sp * 0.333,
          };
          group.add(puff);
          steamPuffs.push(puff);
        }

        // Payung teras gelap di samping hot tub
        const umbPole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.014, 0.56, 6),
          blackFrameMat
        );
        umbPole.position.set(0.48, 0.35, -0.14);
        umbPole.castShadow = true;
        group.add(umbPole);

        const umbCanopy = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.1, 8),
          new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.72, flatShading: true })
        );
        umbCanopy.position.set(0.48, 0.64, -0.14);
        umbCanopy.castShadow = true;
        group.add(umbCanopy);

        // Pagar privasi bambu/kayu + tanaman tropis di tepi kanan dek
        const screenMat = new THREE.MeshStandardMaterial({ color: 0x8f6b3e, roughness: 0.88 });
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.32, 0.56), screenMat);
        screen.position.set(0.65, 0.22, 0.08);
        screen.castShadow = true;
        group.add(screen);

        const bushMat = new THREE.MeshStandardMaterial({ color: 0x2c6e42, roughness: 0.85, flatShading: true });
        for (const bz of [-0.14, 0.28]) {
          const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), bushMat);
          bush.position.set(0.61, 0.12, bz);
          group.add(bush);
        }
      }

      if (isExecutive) {
        // ==========================================================
        // EXECUTIVE CABIN (Galeri Resmi Bobocabin Cikole)
        // Unit paling besar & megah dengan teras depan beratap,
        // tiang kayu-besi, lampu cove hangat, & dek luas
        // ==========================================================
        group.scale.set(1.08, 1.1, 1.08);

        // Teras depan beratap (covered entry porch) di sisi +Z
        const execPorchDeck = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.06, 0.28),
          woodDeckMat
        );
        execPorchDeck.position.set(offsetX, 0.09, zFront + 0.14);
        execPorchDeck.castShadow = true;
        execPorchDeck.receiveShadow = true;
        group.add(execPorchDeck);

        // Kanopi atap depan Executive + 2 tiang penopang
        const execRoofExt = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.045, 0.32),
          darkMetalMat
        );
        execRoofExt.position.set(offsetX, 0.72, zFront + 0.14);
        execRoofExt.castShadow = true;
        group.add(execRoofExt);

        // Lampu cove hangat di bawah lis atap depan
        const coveLight = new THREE.Mesh(
          new THREE.BoxGeometry(0.66, 0.02, 0.025),
          new THREE.MeshStandardMaterial({
            color: 0xffefba,
            emissive: 0xffcf56,
            emissiveIntensity: 1.1,
          })
        );
        coveLight.position.set(offsetX, 0.69, zFront + 0.27);
        group.add(coveLight);

        for (const px of [offsetX - 0.34, offsetX + 0.34]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.62, 0.036), blackFrameMat);
          col.position.set(px, 0.4, zFront + 0.26);
          col.castShadow = true;
          group.add(col);
        }

        // Kursi santai kayu outdoor di teras depan Executive
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.14), benchWoodMat);
        chair.position.set(offsetX + 0.14, 0.16, zFront + 0.16);
        chair.castShadow = true;
        group.add(chair);

        // Aksen emblem emas kecil di puncak bubungan atap Executive
        const crown = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.065, 0),
          new THREE.MeshStandardMaterial({
            color: 0xffe066,
            emissive: 0xf4c95d,
            emissiveIntensity: 0.6,
            roughness: 0.3,
          })
        );
        crown.position.set(offsetX, 1.03, 0);
        group.add(crown);
      }

      badgeX = 0.28;
      badgeY = isExecutive ? 1.02 : 0.94;
      roofTopY = isExecutive ? 1.05 : 0.97;
    }

    // Indikator kabin kotor (lencana merah kecil di pojok atas)
    const dirtyBadge = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xd96b52,
        emissive: 0xd96b52,
        emissiveIntensity: 0.35,
        roughness: 0.5,
      })
    );
    dirtyBadge.position.set(badgeX, badgeY, 0);
    dirtyBadge.visible = false;
    group.add(dirtyBadge);

    // Indikator kabin rusak (lencana biru di pojok kiri atas)
    const brokenBadge = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0x6ea8fe,
        emissive: 0x6ea8fe,
        emissiveIntensity: 0.4,
        roughness: 0.4,
      })
    );
    brokenBadge.position.set(-badgeX, badgeY, 0);
    brokenBadge.visible = false;
    group.add(brokenBadge);

    // Ikon makanan kecil (piring putih + hidangan hangat) di atas kabin saat menunggu makanan
    const foodBadge = new THREE.Group();
    const plateMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.12, 0.035, 12),
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xe2e8f0,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      })
    );
    foodBadge.add(plateMesh);

    const dishMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.4,
        roughness: 0.45,
      })
    );
    dishMesh.position.y = 0.015;
    foodBadge.add(dishMesh);

    const garnishMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 6, 6),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.35,
      })
    );
    garnishMesh.position.set(0.02, 0.09, 0.01);
    foodBadge.add(garnishMesh);

    const foodBadgeBaseY = roofTopY + 0.28;
    foodBadge.position.set(0, foodBadgeBaseY, 0);
    foodBadge.visible = false;
    group.add(foodBadge);

    // Progress bar 3D tipis di atas atap (menginap / membersihkan / memperbaiki)
    const barBg = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.05, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x101e16 })
    );
    barBg.position.set(0, roofTopY + 0.16, 0);
    barBg.visible = false;
    group.add(barBg);

    const barFillMat = new THREE.MeshBasicMaterial({ color: 0xf4c95d });
    const barFill = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 0.065), barFillMat);
    barFill.position.set(0, roofTopY + 0.16, 0);
    barFill.visible = false;
    group.add(barFill);

    group.userData = {
      kind: "cabin",
      variant,
      wallMat,
      baseWallColor,
      dirtyWallColor,
      windowMat,
      porchLampMat,
      porchLight,
      dirtyBadge,
      brokenBadge,
      foodBadge,
      foodBadgeBaseY,
      barBg,
      barFill,
      barFillMat,
      steamPuffs,
    };

    return group;
  }

  function createFacilityMesh(type) {
    const group = new THREE.Group();
    const tex = threeState.textures || {};

    if (type === "path") {
      // Dek Kayu Cikole: papan kayu bertekstur + tepi kayu + lampu bollard hitam rendah
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.06, 0.92),
        new THREE.MeshStandardMaterial({
          map: tex.woodDeck || null,
          color: tex.woodDeck ? 0xd9bfa3 : 0x9b6e4a,
          roughness: 0.86,
        })
      );
      deck.position.y = 0.04;
      deck.receiveShadow = true;
      group.add(deck);

      // Tiang tepi kayu kecil + lampu bollard hitam rendah khas jalur Cikole
      const bollard = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.2, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.55, metalness: 0.35 })
      );
      bollard.position.set(0.37, 0.14, 0.37);
      bollard.castShadow = true;
      group.add(bollard);

      const lens = new THREE.Mesh(
        new THREE.BoxGeometry(0.064, 0.042, 0.064),
        new THREE.MeshStandardMaterial({
          color: 0xffefba,
          emissive: 0xffcf56,
          emissiveIntensity: 0.95,
          roughness: 0.2,
        })
      );
      lens.position.set(0.37, 0.21, 0.37);
      group.add(lens);
    } else if (type === "campfire") {
      // ==========================================================
      // API UNGGUN CIKOLE (Galeri Resmi)
      // Plaza batu alam (crazy paving) + lingkaran bata merah + kayu bakar
      // + 6 bangku batang kayu gelondongan + 4 tiang besi & lampu string lights
      // ==========================================================
      const plaza = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.5, 0.045, 16),
        new THREE.MeshStandardMaterial({
          map: tex.crazyPaving || null,
          color: tex.crazyPaving ? 0xd6d1c9 : 0x7c766d,
          roughness: 0.92,
        })
      );
      plaza.position.y = 0.025;
      plaza.receiveShadow = true;
      group.add(plaza);

      // Lingkaran bata merah di tengah
      const brickMat = new THREE.MeshStandardMaterial({
        color: 0x9c422c,
        roughness: 0.88,
        flatShading: true,
      });
      const fireRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.045, 6, 12),
        brickMat
      );
      fireRing.rotation.x = Math.PI / 2;
      fireRing.position.y = 0.07;
      fireRing.castShadow = true;
      fireRing.receiveShadow = true;
      group.add(fireRing);

      // 6 bangku batang kayu gelondongan mengitari api unggun
      const stoolBarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.92 });
      const stoolTopMat = new THREE.MeshStandardMaterial({ color: 0xc8995d, roughness: 0.78 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const sx = Math.cos(a) * 0.36;
        const sz = Math.sin(a) * 0.36;
        const stool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.062, 0.13, 7),
          [stoolBarkMat, stoolTopMat, stoolBarkMat]
        );
        stool.position.set(sx, 0.11, sz);
        stool.castShadow = true;
        stool.receiveShadow = true;
        group.add(stool);
      }

      // 4 tiang besi hitam sudut + lampu gantung hangat (string lights)
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.5, metalness: 0.4 });
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        emissive: 0xffd056,
        emissiveIntensity: 1.25,
        roughness: 0.2,
      });
      const poleCorners = [
        [-0.4, -0.4],
        [0.4, -0.4],
        [0.4, 0.4],
        [-0.4, 0.4],
      ];
      for (const [px, pz] of poleCorners) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.68, 6), poleMat);
        pole.position.set(px, 0.36, pz);
        pole.castShadow = true;
        group.add(pole);
      }
      // Kabel & bola lampu gantung di 4 sisi atas
      for (let i = 0; i < 4; i++) {
        const [x1, z1] = poleCorners[i];
        const [x2, z2] = poleCorners[(i + 1) % 4];
        const wireLen = Math.hypot(x2 - x1, z2 - z1);
        const wire = new THREE.Mesh(new THREE.BoxGeometry(wireLen, 0.008, 0.008), poleMat);
        wire.position.set((x1 + x2) / 2, 0.67, (z1 + z2) / 2);
        wire.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
        group.add(wire);

        for (const t of [0.28, 0.5, 0.72]) {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), bulbMat);
          const sag = Math.sin(t * Math.PI) * 0.04;
          bulb.position.set(x1 + (x2 - x1) * t, 0.66 - sag, z1 + (z2 - z1) * t);
          group.add(bulb);
        }
      }

      // Kayu bakar silang
      const logMat = new THREE.MeshStandardMaterial({ color: 0x4e3322, roughness: 0.95 });
      const log1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.06), logMat);
      log1.position.y = 0.08;
      log1.rotation.y = Math.PI / 4;
      group.add(log1);
      const log2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.06), logMat);
      log2.position.y = 0.08;
      log2.rotation.y = -Math.PI / 4;
      group.add(log2);

      // Api unggun menyala
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.3, 6),
        new THREE.MeshStandardMaterial({
          color: 0xffb347,
          emissive: 0xff7b29,
          emissiveIntensity: 1.2,
          roughness: 0.35,
        })
      );
      flame.position.y = 0.22;
      group.add(flame);

      const fireLight = new THREE.PointLight(0xffb84d, 1.0, 4.6);
      fireLight.position.set(0, 0.55, 0);
      group.add(fireLight);

      group.userData = { kind: "campfire", flame, fireLight };
    } else if (type === "playground") {
      // ==========================================================
      // PLAYGROUND ANAK CIKOLE (Galeri Resmi)
      // Gundukan rumput hijau terang + perosotan merah + terowongan putih
      // + ayunan ganda A-frame besi hitam
      // ==========================================================
      const turfPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.045, 0.92),
        new THREE.MeshStandardMaterial({ color: 0x2e8547, roughness: 0.88 })
      );
      turfPad.position.y = 0.025;
      turfPad.receiveShadow = true;
      group.add(turfPad);

      // Gundukan rumput (turf mound) di sisi kiri
      const mound = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: 0x389c54, roughness: 0.86, flatShading: true })
      );
      mound.position.set(-0.18, 0.04, -0.08);
      mound.scale.set(1.05, 0.82, 1.05);
      mound.castShadow = true;
      mound.receiveShadow = true;
      group.add(mound);

      // Terowongan merangkak putih menembus gundukan
      const tunnel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.26, 10, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          roughness: 0.45,
          side: THREE.DoubleSide,
        })
      );
      tunnel.rotation.z = Math.PI / 2;
      tunnel.position.set(-0.18, 0.11, -0.02);
      tunnel.castShadow = true;
      group.add(tunnel);

      // Perosotan merah meluncur dari puncak gundukan ke depan
      const slideMat = new THREE.MeshStandardMaterial({
        color: 0xd93829,
        roughness: 0.35,
        metalness: 0.08,
      });
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.38), slideMat);
      slide.position.set(-0.18, 0.15, 0.2);
      slide.rotation.x = 0.52;
      slide.castShadow = true;
      group.add(slide);

      // Ayunan ganda A-frame besi hitam di sisi kanan (+X)
      const swingFrameMat = new THREE.MeshStandardMaterial({
        color: 0x1e2329,
        roughness: 0.5,
        metalness: 0.45,
      });
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 6), swingFrameMat);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(0.24, 0.44, 0);
      topBar.castShadow = true;
      group.add(topBar);

      for (const sz of [-0.21, 0.21]) {
        for (const tilt of [-0.26, 0.26]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.44, 6), swingFrameMat);
          leg.position.set(0.24 + tilt * 0.35, 0.23, sz);
          leg.rotation.z = tilt;
          leg.castShadow = true;
          group.add(leg);
        }
      }

      // 2 dudukan ayunan oranye-merah tergantung
      const seatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
      for (const sz of [-0.09, 0.09]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.11), seatMat);
        seat.position.set(0.24, 0.16, sz);
        seat.castShadow = true;
        group.add(seat);
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.28, 4), swingFrameMat);
        rope.position.set(0.24, 0.3, sz);
        group.add(rope);
      }

      group.userData = { kind: "playground" };
    } else if (type === "bbq") {
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.06, 0.86),
        new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.9 })
      );
      deck.position.y = 0.04;
      deck.receiveShadow = true;
      group.add(deck);

      // 4 tiang pergola sudut
      const postMat = new THREE.MeshStandardMaterial({ color: 0x4e3322, roughness: 0.92 });
      const corners = [
        [-0.34, -0.34],
        [0.34, -0.34],
        [-0.34, 0.34],
        [0.34, 0.34],
      ];
      for (const [px, pz] of corners) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.07), postMat);
        post.position.set(px, 0.36, pz);
        post.castShadow = true;
        group.add(post);
      }

      // Meja panggangan & bara
      const grill = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.24, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x2d241e, roughness: 0.7 })
      );
      grill.position.y = 0.18;
      grill.castShadow = true;
      group.add(grill);

      const coals = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.04, 0.18),
        new THREE.MeshStandardMaterial({
          color: 0xe68a38,
          emissive: 0xff6b2b,
          emissiveIntensity: 0.9,
        })
      );
      coals.position.y = 0.31;
      group.add(coals);
    } else if (type === "reception_kitchen" || type === "kitchen" || type === "reception") {
      // ==========================================================
      // KANTOR RESEPSIONIS & DAPUR (Foto 2)
      // Pondasi batu rustic + beton, kiri metal gelombang hitam
      // berlogo bulat hijau Bobocabin, depan & kanan dinding kaca
      // penuh berbingkai hitam, interior kayu hangat + meja counter,
      // teras besi hitam berpagar railing + tangga kiri.
      // ==========================================================
      const darkMetalMat = new THREE.MeshStandardMaterial({
        color: 0x1e2228,
        roughness: 0.62,
        metalness: 0.36,
        flatShading: true,
      });
      const ribMat = new THREE.MeshStandardMaterial({
        color: 0x14171b,
        roughness: 0.68,
        metalness: 0.4,
      });
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x15181c,
        roughness: 0.48,
        metalness: 0.42,
      });
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x7a6c59,
        roughness: 0.96,
        flatShading: true,
      });
      const concreteMat = new THREE.MeshStandardMaterial({
        color: 0x8e9296,
        roughness: 0.88,
      });
      const warmWoodMat = new THREE.MeshStandardMaterial({
        color: 0xa45828,
        roughness: 0.78,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x8eb3ba,
        emissive: 0xffd57a,
        emissiveIntensity: 0.48,
        roughness: 0.14,
        metalness: 0.18,
        transparent: true,
        opacity: 0.68,
      });

      // Pondasi batu rustic di bawah bangunan
      const stoneBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.14, 0.84),
        stoneMat
      );
      stoneBase.position.set(0.02, 0.07, -0.02);
      stoneBase.castShadow = true;
      stoneBase.receiveShadow = true;
      group.add(stoneBase);

      // Lapisan beton tipis di atas pondasi batu
      const concreteSlab = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.045, 0.68),
        concreteMat
      );
      concreteSlab.position.set(0.04, 0.16, -0.06);
      concreteSlab.receiveShadow = true;
      group.add(concreteSlab);

      // Bagian KIRI: blok metal gelombang hitam (dapur & back-office)
      const leftBlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.44, 0.6),
        darkMetalMat
      );
      leftBlock.position.set(-0.2, 0.4, -0.08);
      leftBlock.castShadow = true;
      leftBlock.receiveShadow = true;
      group.add(leftBlock);

      // Rusuk metal vertikal di fasad kiri
      const ribGeo = new THREE.BoxGeometry(0.018, 0.43, 0.014);
      for (let i = 0; i < 6; i++) {
        const rib = new THREE.Mesh(ribGeo, ribMat);
        rib.position.set(-0.33 + i * 0.052, 0.4, 0.224);
        group.add(rib);
      }

      // Logo bulat hijau-putih khas Bobocabin di sisi kiri depan
      const logoRim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.022, 16),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      logoRim.rotation.x = Math.PI / 2;
      logoRim.position.set(-0.22, 0.45, 0.232);
      group.add(logoRim);

      const logoGreen = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.026, 16),
        new THREE.MeshStandardMaterial({
          color: 0x1e8e5a,
          emissive: 0x156e44,
          emissiveIntensity: 0.3,
          roughness: 0.45,
        })
      );
      logoGreen.rotation.x = Math.PI / 2;
      logoGreen.position.set(-0.22, 0.45, 0.235);
      group.add(logoGreen);

      // Aksen tulisan hijau kecil di bawah logo
      const logoWord = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.022, 0.016),
        new THREE.MeshStandardMaterial({ color: 0x26a96c, roughness: 0.5 })
      );
      logoWord.position.set(-0.22, 0.355, 0.232);
      group.add(logoWord);

      // Bagian KANAN: interior dinding & plafon kayu hangat + meja counter resepsionis/dapur
      const innerBackWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.46, 0.05),
        warmWoodMat
      );
      innerBackWall.position.set(0.19, 0.41, -0.35);
      innerBackWall.castShadow = true;
      group.add(innerBackWall);

      const innerSideWood = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.46, 0.56),
        warmWoodMat
      );
      innerSideWood.position.set(-0.03, 0.41, -0.08);
      group.add(innerSideWood);

      const innerFloor = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.03, 0.56),
        warmWoodMat
      );
      innerFloor.position.set(0.2, 0.195, -0.08);
      group.add(innerFloor);

      // Meja counter Resepsionis & Dapur di dalam kaca
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.18, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6 })
      );
      counter.position.set(0.22, 0.29, -0.1);
      group.add(counter);

      // Dinding KACA PENUH depan (+Z) & samping kanan (+X) berbingkai aluminium hitam
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.024), glassMat);
      frontGlass.position.set(0.2, 0.41, 0.2);
      group.add(frontGlass);

      const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.42, 0.56), glassMat);
      rightGlass.position.set(0.44, 0.41, -0.08);
      group.add(rightGlass);

      // Mullion (tiang bingkai kaca hitam vertikal) depan & kanan
      for (const mx of [-0.03, 0.12, 0.28, 0.44]) {
        const mullionF = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.44, 0.032), frameMat);
        mullionF.position.set(mx, 0.41, 0.205);
        group.add(mullionF);
      }
      for (const mz of [-0.35, -0.17, 0.02, 0.2]) {
        const mullionR = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.44, 0.024), frameMat);
        mullionR.position.set(0.445, 0.41, mz);
        group.add(mullionR);
      }

      // Atap miring modern (gable/sloped) dengan plafon kayu hangat di sisi overhang
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-0.38, 0.6);
      roofShape.lineTo(0.47, 0.62);
      roofShape.lineTo(0.32, 0.78);
      roofShape.lineTo(-0.38, 0.65);
      roofShape.closePath();

      const roofMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(roofShape, {
          depth: 0.7,
          bevelEnabled: false,
        }),
        darkMetalMat
      );
      roofMesh.position.set(0, 0, -0.4);
      roofMesh.castShadow = true;
      roofMesh.receiveShadow = true;
      group.add(roofMesh);

      // Plafon kayu hangat di bawah atap kaca
      const soffit = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.025, 0.58),
        warmWoodMat
      );
      soffit.position.set(0.2, 0.615, -0.07);
      group.add(soffit);

      // Teras dek besi hitam di depan (+Z) lengkap dengan pagar railing
      const terraceDeck = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.036, 0.22),
        frameMat
      );
      terraceDeck.position.set(-0.02, 0.175, 0.32);
      terraceDeck.castShadow = true;
      terraceDeck.receiveShadow = true;
      group.add(terraceDeck);

      // Tiang & rel pagar besi hitam di depan teras
      for (const px of [-0.42, -0.14, 0.14, 0.38]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.24, 0.024), frameMat);
        post.position.set(px, 0.29, 0.42);
        group.add(post);
      }
      const frontRailTop = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.022, 0.024), frameMat);
      frontRailTop.position.set(-0.02, 0.4, 0.42);
      group.add(frontRailTop);

      const rightRailTop = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.22), frameMat);
      rightRailTop.position.set(0.38, 0.4, 0.32);
      group.add(rightRailTop);

      // Tangga besi hitam miring di sisi kiri menuju teras
      for (let s = 0; s < 3; s++) {
        const stair = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.022, 0.14),
          frameMat
        );
        stair.position.set(-0.46 - s * 0.045, 0.13 - s * 0.045, 0.34);
        stair.castShadow = true;
        group.add(stair);
      }

      group.userData = { kind: "reception_kitchen" };
    } else if (type === "housekeeping_room") {
      // ==========================================================
      // RUANG HOUSEKEEPING — bangunan servis kompak bergaya Bobocabin
      // Metal gelap + fasad kayu + lis & plang biru Housekeeping
      // ==========================================================
      const darkMetalMat = new THREE.MeshStandardMaterial({
        color: 0x22272e,
        roughness: 0.65,
        metalness: 0.32,
      });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xc29b62, roughness: 0.85 });
      const hkBlueMat = new THREE.MeshStandardMaterial({
        color: 0x4da3ff,
        emissive: 0x2b7de9,
        emissiveIntensity: 0.25,
        roughness: 0.45,
      });

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.06, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x6f7378, roughness: 0.92 })
      );
      base.position.y = 0.03;
      base.receiveShadow = true;
      group.add(base);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.44, 0.58), darkMetalMat);
      body.position.set(0, 0.28, -0.02);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const frontWood = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.03), woodMat);
      frontWood.position.set(0, 0.27, 0.27);
      group.add(frontWood);

      // Atap miring tipis dengan lis biru housekeeping
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.68), darkMetalMat);
      roof.position.set(0, 0.54, -0.01);
      roof.rotation.x = 0.09;
      roof.castShadow = true;
      group.add(roof);

      const accentBand = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.045, 0.04), hkBlueMat);
      accentBand.position.set(0, 0.51, 0.32);
      group.add(accentBand);

      // Pintu & jendela terang
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.3, 0.035),
        new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.6 })
      );
      door.position.set(-0.15, 0.21, 0.28);
      group.add(door);

      const win = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.14, 0.035),
        new THREE.MeshStandardMaterial({
          color: 0xdbeafe,
          emissive: 0x93c5fd,
          emissiveIntensity: 0.35,
          roughness: 0.25,
        })
      );
      win.position.set(0.14, 0.28, 0.28);
      group.add(win);

      // Rak linen kecil di samping
      const cart = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.2), hkBlueMat);
      cart.position.set(0.36, 0.14, 0.14);
      cart.castShadow = true;
      group.add(cart);

      group.userData = { kind: "housekeeping_room" };
    } else if (type === "technician_room") {
      // ==========================================================
      // RUANG TEKNISI — bangunan bengkel/utilitas bergaya Bobocabin
      // Metal gelap + fasad kayu + lis kuning Technician + unit AC/panel
      // ==========================================================
      const darkMetalMat = new THREE.MeshStandardMaterial({
        color: 0x22272e,
        roughness: 0.65,
        metalness: 0.35,
      });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xb68d54, roughness: 0.85 });
      const techYellowMat = new THREE.MeshStandardMaterial({
        color: 0xeab308,
        emissive: 0xca8a04,
        emissiveIntensity: 0.28,
        roughness: 0.45,
      });

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.06, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x676b70, roughness: 0.92 })
      );
      base.position.y = 0.03;
      base.receiveShadow = true;
      group.add(base);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.44, 0.58), darkMetalMat);
      body.position.set(-0.02, 0.28, -0.02);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const frontWood = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.03), woodMat);
      frontWood.position.set(-0.02, 0.27, 0.27);
      group.add(frontWood);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.68), darkMetalMat);
      roof.position.set(-0.02, 0.54, -0.01);
      roof.rotation.x = 0.09;
      roof.castShadow = true;
      group.add(roof);

      const accentBand = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.045, 0.04), techYellowMat);
      accentBand.position.set(-0.02, 0.51, 0.32);
      group.add(accentBand);

      // Pintu rolling/bengkel abu-abu metalik
      const shutter = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.3, 0.036),
        new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.55, metalness: 0.45 })
      );
      shutter.position.set(-0.1, 0.21, 0.28);
      group.add(shutter);

      // Kotak panel listrik / toolbox kuning di kanan depan
      const panelBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.05), techYellowMat);
      panelBox.position.set(0.19, 0.25, 0.285);
      group.add(panelBox);

      // Unit genset/AC outdoor di sisi kanan (+X)
      const acUnit = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
      );
      acUnit.position.set(0.38, 0.17, -0.04);
      acUnit.castShadow = true;
      group.add(acUnit);

      group.userData = { kind: "technician_room" };
    } else if (type === "toilet") {
      // ==========================================================
      // TOILET UMUM (Foto 1)
      // Blok memanjang metal gelombang hitam gelap dengan rangka
      // kolom kayu vertikal krem-cokelat, 3 bukaan pintu bilik,
      // 2 stiker hijau-putih, 1 lampu gantung kap hijau di tengah
      // atas, dan ubin pijakan terakota di depan.
      // ==========================================================
      const darkCorrugatedMat = new THREE.MeshStandardMaterial({
        color: 0x191e26,
        roughness: 0.68,
        metalness: 0.32,
      });
      const ribMat = new THREE.MeshStandardMaterial({
        color: 0x11151b,
        roughness: 0.72,
        metalness: 0.35,
      });
      const woodTrimMat = new THREE.MeshStandardMaterial({
        color: 0xc89b54,
        roughness: 0.82,
      });
      const interiorMat = new THREE.MeshStandardMaterial({
        color: 0x5c636b,
        roughness: 0.85,
      });
      const paverMat = new THREE.MeshStandardMaterial({
        color: 0xb0825b,
        roughness: 0.94,
      });

      // Deretan batu/ubin pijakan terakota-cokelat di depan toilet
      const walkway = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.024, 0.14), paverMat);
      walkway.position.set(0, 0.012, 0.24);
      walkway.receiveShadow = true;
      group.add(walkway);

      for (let i = 0; i < 4; i++) {
        const paver = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.13), paverMat);
        paver.position.set(-0.33 + i * 0.22, 0.01, 0.38);
        paver.receiveShadow = true;
        group.add(paver);
      }

      // Badan utama blok panjang seng hitam
      const bodyW = 0.9;
      const bodyH = 0.38;
      const bodyD = 0.38;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW, bodyH, bodyD),
        darkCorrugatedMat
      );
      body.position.set(0, 0.02 + bodyH / 2, -0.02);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      // Rusuk gelombang seng tipis di sisi depan & belakang
      for (let i = 0; i < 15; i++) {
        const rx = -0.42 + i * 0.06;
        const ribF = new THREE.Mesh(new THREE.BoxGeometry(0.012, bodyH - 0.02, 0.01), ribMat);
        ribF.position.set(rx, 0.02 + bodyH / 2, 0.174);
        group.add(ribF);
      }

      // Atap tipis datar bergelombang hitam dengan lis kayu di tepi atas
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.04, 0.032, bodyD + 0.08),
        darkCorrugatedMat
      );
      roof.position.set(0, 0.02 + bodyH + 0.016, -0.01);
      roof.castShadow = true;
      group.add(roof);

      const topTrim = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.015, 0.024, 0.02),
        woodTrimMat
      );
      topTrim.position.set(0, 0.02 + bodyH - 0.01, 0.176);
      group.add(topTrim);

      // Rangka tiang kayu vertikal krem-cokelat khas Foto 1
      const pillarXs = [-0.44, -0.32, -0.2, -0.07, 0.07, 0.2, 0.32, 0.44];
      for (const px of pillarXs) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.024, bodyH, 0.024),
          woodTrimMat
        );
        post.position.set(px, 0.02 + bodyH / 2, 0.176);
        group.add(post);
      }

      // 3 bukaan pintu bilik toilet (memperlihatkan sedikit dinding dalam seng abu-abu)
      const doorCenters = [-0.26, 0.0, 0.26];
      for (const dx of doorCenters) {
        const opening = new THREE.Mesh(
          new THREE.BoxGeometry(0.095, 0.29, 0.028),
          interiorMat
        );
        opening.position.set(dx, 0.165, 0.172);
        group.add(opening);

        // Lis kayu atas pintu
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(0.115, 0.018, 0.026),
          woodTrimMat
        );
        lintel.position.set(dx, 0.315, 0.176);
        group.add(lintel);
      }

      // 2 stiker/plang kecil hijau-putih di antara pintu bilik
      const signMat = new THREE.MeshStandardMaterial({ color: 0x228b54, roughness: 0.5 });
      for (const sx of [-0.135, 0.135]) {
        const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.048, 0.014), signMat);
        sticker.position.set(sx, 0.24, 0.18);
        group.add(sticker);
      }

      // 1 lampu gantung kap hijau kecil di tengah atas atap depan
      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(0.042, 0.026, 8),
        new THREE.MeshStandardMaterial({ color: 0x2e8b67, roughness: 0.5 })
      );
      lampShade.position.set(0, 0.39, 0.21);
      group.add(lampShade);

      const lampBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 8, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfff3c4,
          emissive: 0xffd54f,
          emissiveIntensity: 0.85,
        })
      );
      lampBulb.position.set(0, 0.372, 0.21);
      group.add(lampBulb);

      group.userData = { kind: "toilet" };
    } else if (type === "pine") {
      // Pohon pinus tanam: batang cokelat + 3 lapisan kerucut segitiga hijau tua
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.08, 0.28, 6),
        new THREE.MeshStandardMaterial({ color: 0x4e3422, roughness: 0.95, flatShading: true })
      );
      trunk.position.y = 0.16;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      group.add(trunk);

      const layers = [
        { r: 0.34, h: 0.42, y: 0.42, color: 0x153522, wiltedColor: 0x7c5329 },
        { r: 0.27, h: 0.38, y: 0.68, color: 0x1d472e, wiltedColor: 0xa87632 },
        { r: 0.19, h: 0.34, y: 0.91, color: 0x26593a, wiltedColor: 0xcfa042 },
      ];
      const foliageMats = [];
      for (const l of layers) {
        const mat = new THREE.MeshStandardMaterial({
          color: l.color,
          roughness: 0.9,
          flatShading: true,
        });
        foliageMats.push({ mat, healthy: l.color, wilted: l.wiltedColor });
        const cone = new THREE.Mesh(new THREE.ConeGeometry(l.r, l.h, 6), mat);
        cone.position.y = l.y;
        cone.castShadow = true;
        cone.receiveShadow = true;
        group.add(cone);
      }

      // Ikon kecil tanaman layu (tetes air / peringatan oranye-cokelat di atas pohon)
      const wiltBadge = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.18, 8),
        new THREE.MeshStandardMaterial({
          color: 0xe6a95c,
          emissive: 0xd97706,
          emissiveIntensity: 0.5,
          roughness: 0.35,
        })
      );
      const wiltBaseY = 1.24;
      wiltBadge.position.set(0, wiltBaseY, 0);
      wiltBadge.visible = false;
      group.add(wiltBadge);

      group.userData = { kind: "pine", foliageMats, wiltBadge, wiltBaseY };
    } else if (type === "flower") {
      // Rumpun bunga merah: beberapa batang tipis hijau dengan kelopak merah kecil
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b8c4a, roughness: 0.85 });
      const petalMat = new THREE.MeshStandardMaterial({
        color: 0xe63946,
        roughness: 0.55,
        flatShading: true,
      });
      const centerMat = new THREE.MeshStandardMaterial({ color: 0xffd95a, roughness: 0.5 });

      const flowerSpots = [
        { x: -0.18, z: -0.14, h: 0.22 },
        { x: 0.16, z: -0.1, h: 0.26 },
        { x: -0.04, z: 0.16, h: 0.24 },
        { x: 0.2, z: 0.15, h: 0.2 },
      ];
      const stemGroup = new THREE.Group();
      for (const spot of flowerSpots) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, spot.h, 5), stemMat);
        stem.position.set(spot.x, 0.03 + spot.h / 2, spot.z);
        stem.castShadow = true;
        stemGroup.add(stem);

        const headY = 0.03 + spot.h;
        // 5 kelopak merah kecil melingkar
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 5), petalMat);
          petal.scale.set(1.1, 0.45, 1.1);
          petal.position.set(
            spot.x + Math.cos(ang) * 0.048,
            headY,
            spot.z + Math.sin(ang) * 0.048
          );
          petal.castShadow = true;
          stemGroup.add(petal);
        }

        const center = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), centerMat);
        center.position.set(spot.x, headY + 0.012, spot.z);
        stemGroup.add(center);
      }
      group.add(stemGroup);

      // Ikon kecil bunga layu di atas rumpun bunga
      const wiltBadge = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.16, 8),
        new THREE.MeshStandardMaterial({
          color: 0xe6a95c,
          emissive: 0xd97706,
          emissiveIntensity: 0.5,
          roughness: 0.35,
        })
      );
      const wiltBaseY = 0.52;
      wiltBadge.position.set(0, wiltBaseY, 0);
      wiltBadge.visible = false;
      group.add(wiltBadge);

      group.userData = { kind: "flower", stemGroup, stemMat, petalMat, centerMat, wiltBadge, wiltBaseY };
    }

    return group;
  }

  function createPersonMesh3D(outfitColor, isStaff, roleOrSeed = 0) {
    const group = new THREE.Group();
    const seedNum = typeof roleOrSeed === "number" ? roleOrSeed : 1;
    const roleId = typeof roleOrSeed === "string" ? roleOrSeed : "";

    const skinPalette = [0xf6d5b8, 0xebc29e, 0xdba982, 0xf2ccb0];
    const hairPalette = [0x241c17, 0x3b281c, 0x1e1a18, 0x563925, 0x2c221e];
    const pantsPalette = [0x273444, 0x36302a, 0x2d3a34, 0x3c2f2f];
    const packPalette = [0xb45309, 0x2b6cb0, 0x2f855a, 0x9b2c2c, 0x6b46c1];

    const skinColor = isStaff ? 0xf3cfb0 : skinPalette[seedNum % skinPalette.length];
    const hairColor = isStaff ? 0x231b15 : hairPalette[(seedNum * 3) % hairPalette.length];
    const pantsColor = isStaff ? 0x222933 : pantsPalette[seedNum % pantsPalette.length];

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: isStaff ? 0x18181b : 0xede9df, roughness: 0.78 });
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(outfitColor),
      roughness: 0.68,
    });

    // 1. Kaki + Sepatu (berpivot di pinggul agar ayunan jalan alami)
    function makeLeg(sideX) {
      const pivot = new THREE.Group();
      pivot.position.set(sideX, 0.19, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.15, 8), pantsMat);
      thigh.position.y = -0.075;
      thigh.castShadow = true;
      pivot.add(thigh);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.045, 0.105), shoeMat);
      shoe.position.set(0, -0.165, 0.018);
      shoe.castShadow = true;
      pivot.add(shoe);
      return pivot;
    }

    const leftLeg = makeLeg(-0.056);
    const rightLeg = makeLeg(0.056);
    group.add(leftLeg, rightLeg);

    // 2. Pinggul & Badan (jaket / seragam hangat proporsional)
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.098, 0.07, 10), pantsMat);
    pelvis.position.y = 0.21;
    pelvis.castShadow = true;
    group.add(pelvis);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.116, 0.23, 12), bodyMat);
    torso.position.y = 0.345;
    torso.castShadow = true;
    torso.receiveShadow = true;
    group.add(torso);

    // Kerah baju lembut
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.018, 6, 12),
      new THREE.MeshStandardMaterial({ color: isStaff ? 0xf8fafc : 0xe8dfd0, roughness: 0.7 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.455;
    group.add(collar);

    // 3. Lengan + Tangan (berpivot di bahu)
    function makeArm(sideX) {
      const pivot = new THREE.Group();
      pivot.position.set(sideX, 0.43, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.17, 8), bodyMat);
      sleeve.position.y = -0.085;
      sleeve.castShadow = true;
      pivot.add(sleeve);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), skinMat);
      hand.position.y = -0.18;
      pivot.add(hand);
      return pivot;
    }

    const leftArm = makeArm(-0.135);
    const rightArm = makeArm(0.135);
    group.add(leftArm, rightArm);

    // 4. Kepala + Wajah Ramah (mata & pipi hangat) + Rambut
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), skinMat);
    head.position.y = 0.565;
    head.castShadow = true;
    group.add(head);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
    const eyeGeo = new THREE.SphereGeometry(0.016, 6, 6);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.04, 0.572, 0.106);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.04, 0.572, 0.106);
    group.add(leftEye, rightEye);

    const blushMat = new THREE.MeshBasicMaterial({ color: 0xf4a398, transparent: true, opacity: 0.65 });
    const blushGeo = new THREE.SphereGeometry(0.015, 6, 6);
    const leftBlush = new THREE.Mesh(blushGeo, blushMat);
    leftBlush.position.set(-0.068, 0.548, 0.095);
    leftBlush.scale.set(1.2, 0.65, 0.4);
    const rightBlush = new THREE.Mesh(blushGeo, blushMat);
    rightBlush.position.set(0.068, 0.548, 0.095);
    rightBlush.scale.set(1.2, 0.65, 0.4);
    group.add(leftBlush, rightBlush);

    // Rambut melengkung rapi di atas & belakang kepala
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairTop.position.set(0, 0.575, -0.008);
    hairTop.castShadow = true;
    group.add(hairTop);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.08), hairMat);
    hairBack.position.set(0, 0.535, -0.082);
    group.add(hairBack);

    // 5. Aksesori Khusus Tamu (ransel glamping & topi kupluk/bucket hat) atau Seragam Staf
    if (!isStaff) {
      // Ransel glamping di punggung tamu
      const packMat = new THREE.MeshStandardMaterial({
        color: packPalette[seedNum % packPalette.length],
        roughness: 0.8,
      });
      const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.09), packMat);
      backpack.position.set(0, 0.35, -0.13);
      backpack.castShadow = true;
      group.add(backpack);

      const packPocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.08, 0.03),
        new THREE.MeshStandardMaterial({ color: 0xe7d7be, roughness: 0.85 })
      );
      packPocket.position.set(0, 0.31, -0.18);
      group.add(packPocket);

      // Sebagian tamu memakai beanie / kupluk hangat Cikole
      if (seedNum % 3 === 0) {
        const beanieMat = new THREE.MeshStandardMaterial({
          color: packPalette[(seedNum + 2) % packPalette.length],
          roughness: 0.88,
        });
        const beanie = new THREE.Mesh(
          new THREE.SphereGeometry(0.127, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.48),
          beanieMat
        );
        beanie.position.y = 0.585;
        group.add(beanie);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), beanieMat);
        pom.position.y = 0.725;
        group.add(pom);
      }
    } else {
      // Lencana staf di dada
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.042, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
      );
      badge.position.set(0.038, 0.38, 0.11);
      group.add(badge);

      if (roleId === "housekeeping") {
        // Celemek putih housekeeping + kemoceng kecil
        const apron = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.17, 0.025),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })
        );
        apron.position.set(0, 0.27, 0.112);
        group.add(apron);
      } else if (roleId === "gardener") {
        // Topi jerami lebar khas tukang kebun
        const strawMat = new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.9 });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.018, 14), strawMat);
        brim.position.y = 0.655;
        brim.castShadow = true;
        group.add(brim);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.075, 12), strawMat);
        crown.position.y = 0.695;
        group.add(crown);
      } else if (roleId === "technician") {
        // Helm proyek kuning teknisi + sabuk alat
        const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 });
        const helmet = new THREE.Mesh(
          new THREE.SphereGeometry(0.132, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
          helmetMat
        );
        helmet.position.y = 0.59;
        helmet.castShadow = true;
        group.add(helmet);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.07), helmetMat);
        visor.position.set(0, 0.605, 0.12);
        group.add(visor);
      } else if (roleId === "reception") {
        // Dasi kupu-kupu & rompi rapi resepsionis
        const tie = new THREE.Mesh(
          new THREE.BoxGeometry(0.055, 0.028, 0.025),
          new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 })
        );
        tie.position.set(0, 0.445, 0.108);
        group.add(tie);
      }
    }

    group.userData = { leftLeg, rightLeg, leftArm, rightArm, bodyMat, initializedPos: false };
    return group;
  }

  function createChefMesh3D() {
    const group = createPersonMesh3D("#f8fafc", true, "chef");

    // Kancing jaket koki & syal merah kecil
    const btnMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), btnMat);
      btn.position.set(0, 0.40 - i * 0.055, 0.114);
      group.add(btn);
    }

    // Topi chef putih (toque)
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.1, 0.095, 12), hatMat);
    hatBand.position.y = 0.69;
    hatBand.castShadow = true;
    group.add(hatBand);

    const hatPuff = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 8), hatMat);
    hatPuff.position.y = 0.77;
    hatPuff.scale.set(1.05, 0.85, 1.05);
    hatPuff.castShadow = true;
    group.add(hatPuff);

    // Nampan makanan perak berkilau di depan (tampil saat mengantar)
    const trayGroup = new THREE.Group();
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.1, 0.024, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.3 })
    );
    trayGroup.add(tray);

    const foodCloche = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.25, roughness: 0.35 })
    );
    foodCloche.position.y = 0.012;
    trayGroup.add(foodCloche);

    trayGroup.position.set(0, 0.34, 0.22);
    group.add(trayGroup);

    group.userData.trayGroup = trayGroup;
    return group;
  }

  function initThreeScene() {
    if (typeof THREE === "undefined") {
      showToast("Three.js gagal dimuat. Pastikan koneksi internet aktif atau file vendor/three.min.js tersedia.", true);
      return;
    }

    let renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch (err1) {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false,
          failIfMajorPerformanceCaveat: false,
        });
      } catch (err2) {
        console.error("Gagal membuat konteks WebGL:", err1, err2);
        showToast("WebGL tidak tersedia di browser ini. Aktifkan akselerasi hardware atau coba browser lain.", true);
        return;
      }
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, threeState.activeMaxPixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if ("outputColorSpace" in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ("outputEncoding" in renderer && THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = RENDER.toneMappingExposure;

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      showToast("Konteks WebGL terputus sementara...", true);
    });

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x162b1f);
    scene.fog = new THREE.FogExp2(0x1a3224, 0.013);

    // Kamera Ortografis Isometrik (diperluas untuk lahan pegunungan 3x lebih luas)
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / Math.max(1, height);
    const frustumSize = Math.max(17.5, 19.8 / Math.max(0.35, aspect));
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      160
    );
    camera.position.set(24, 24, 24);
    camera.lookAt(0, 0.5, 0);

    const maxAniso =
      renderer.capabilities && renderer.capabilities.getMaxAnisotropy
        ? Math.min(8, renderer.capabilities.getMaxAnisotropy())
        : 4;

    function makeCanvasTex(sizeW, sizeH, drawFn, repeatX = 1, repeatY = 1) {
      const c = document.createElement("canvas");
      c.width = sizeW;
      c.height = sizeH;
      const ctx = c.getContext("2d");
      drawFn(ctx, sizeW, sizeH);
      const tex = new THREE.CanvasTexture(c);
      if ("colorSpace" in tex && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else if ("encoding" in tex && THREE.sRGBEncoding) {
        tex.encoding = THREE.sRGBEncoding;
      }
      if (repeatX !== 1 || repeatY !== 1) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
      }
      tex.anisotropy = maxAniso;
      return tex;
    }

    const textures = {
      pineSoil: makeCanvasTex(
        256,
        256,
        (ctx, w, h) => {
          const r = mulberry32(701);
          ctx.fillStyle = "#6c4f39";
          ctx.fillRect(0, 0, w, h);
          // Lapisan tanah lembap & bercak organik
          for (let i = 0; i < 420; i++) {
            const x = r() * w;
            const y = r() * h;
            const rad = 2 + r() * 11;
            ctx.fillStyle =
              r() > 0.5 ? "rgba(74, 51, 35, 0.22)" : "rgba(132, 95, 64, 0.2)";
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          // Jarum pinus gugur cokelat kemerahan
          ctx.lineWidth = 1.2;
          for (let i = 0; i < 340; i++) {
            const x = r() * w;
            const y = r() * h;
            const a = r() * Math.PI * 2;
            const len = 5 + r() * 9;
            ctx.strokeStyle =
              r() > 0.4 ? "rgba(145, 86, 48, 0.45)" : "rgba(86, 52, 31, 0.45)";
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
            ctx.stroke();
          }
          // Kerikil halus
          for (let i = 0; i < 90; i++) {
            ctx.fillStyle = "rgba(176, 166, 152, 0.28)";
            ctx.fillRect(r() * w, r() * h, 2.5, 2.5);
          }
        },
        1,
        1
      ),
      forestGrass: makeCanvasTex(
        256,
        256,
        (ctx, w, h) => {
          const r = mulberry32(909);
          ctx.fillStyle = "#2f573b";
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 480; i++) {
            const x = r() * w;
            const y = r() * h;
            const rad = 3 + r() * 13;
            ctx.fillStyle =
              r() > 0.55
                ? "rgba(63, 114, 72, 0.25)"
                : r() > 0.25
                  ? "rgba(32, 62, 41, 0.28)"
                  : "rgba(98, 74, 48, 0.14)";
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          // Helai rumput & pakis mikro
          ctx.lineWidth = 1.1;
          for (let i = 0; i < 280; i++) {
            const x = r() * w;
            const y = r() * h;
            ctx.strokeStyle =
              r() > 0.5 ? "rgba(92, 148, 92, 0.38)" : "rgba(42, 82, 50, 0.42)";
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (r() - 0.5) * 6, y - 4 - r() * 6);
            ctx.stroke();
          }
        },
        1,
        1
      ),
      outerForestFloor: makeCanvasTex(
        256,
        256,
        (ctx, w, h) => {
          const r = mulberry32(411);
          ctx.fillStyle = "#1f3c2a";
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 360; i++) {
            ctx.fillStyle =
              r() > 0.5 ? "rgba(45, 86, 56, 0.26)" : "rgba(22, 44, 30, 0.35)";
            ctx.beginPath();
            ctx.arc(r() * w, r() * h, 4 + r() * 14, 0, Math.PI * 2);
            ctx.fill();
          }
          for (let i = 0; i < 160; i++) {
            ctx.fillStyle = "rgba(110, 74, 44, 0.18)";
            ctx.fillRect(r() * w, r() * h, 6, 2);
          }
        },
        14,
        14
      ),
      woodVertical: makeCanvasTex(256, 256, (ctx, w, h) => {
        const r = mulberry32(212);
        ctx.fillStyle = "#d4ad6d";
        ctx.fillRect(0, 0, w, h);
        const planks = 12;
        const pw = w / planks;
        for (let i = 0; i < planks; i++) {
          const shade = (r() - 0.5) * 18;
          ctx.fillStyle = `rgb(${212 + shade}, ${172 + shade * 0.8}, ${108 + shade * 0.6})`;
          ctx.fillRect(i * pw, 0, pw, h);
          // Celah papan vertikal
          ctx.fillStyle = "rgba(68, 44, 24, 0.32)";
          ctx.fillRect(i * pw, 0, 1.8, h);
          // Serat kayu halus
          ctx.strokeStyle = "rgba(118, 78, 42, 0.16)";
          ctx.lineWidth = 1;
          for (let g = 0; g < 6; g++) {
            const gx = i * pw + 3 + r() * (pw - 5);
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx + (r() - 0.5) * 2, h);
            ctx.stroke();
          }
        }
      }),
      woodDeck: makeCanvasTex(256, 256, (ctx, w, h) => {
        const r = mulberry32(313);
        ctx.fillStyle = "#8c613d";
        ctx.fillRect(0, 0, w, h);
        const boards = 8;
        const bh = h / boards;
        for (let i = 0; i < boards; i++) {
          const shade = (r() - 0.5) * 16;
          ctx.fillStyle = `rgb(${144 + shade}, ${99 + shade * 0.7}, ${62 + shade * 0.5})`;
          ctx.fillRect(0, i * bh, w, bh - 2);
          ctx.fillStyle = "rgba(42, 26, 15, 0.55)";
          ctx.fillRect(0, (i + 1) * bh - 2, w, 2);
        }
      }),
      crazyPaving: makeCanvasTex(256, 256, (ctx, w, h) => {
        const r = mulberry32(515);
        ctx.fillStyle = "#6c6860";
        ctx.fillRect(0, 0, w, h);
        // Batu alam poligonal (crazy paving) khas plaza api unggun Cikole
        const cells = 5;
        const step = w / cells;
        for (let y = 0; y < cells; y++) {
          for (let x = 0; x < cells; x++) {
            const tone = 118 + Math.floor(r() * 44);
            ctx.fillStyle = `rgb(${tone + 6}, ${tone + 2}, ${tone - 6})`;
            ctx.strokeStyle = "#48443e";
            ctx.lineWidth = 4;
            ctx.beginPath();
            const ox = x * step + 4 + (r() - 0.5) * 6;
            const oy = y * step + 4 + (r() - 0.5) * 6;
            ctx.moveTo(ox, oy);
            ctx.lineTo(ox + step - 8, oy + (r() - 0.5) * 8);
            ctx.lineTo(ox + step - 6, oy + step - 8);
            ctx.lineTo(ox + (r() - 0.5) * 6, oy + step - 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      }),
      bobocabinSign: makeCanvasTex(512, 224, (ctx, w, h) => {
        // Papan hijau tua khas Bobocabin Cikole dengan huruf putih tegas
        ctx.fillStyle = "#165c3b";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "800 60px system-ui, -apple-system, sans-serif";
        ctx.fillText("BOBOCABIN", w / 2, h * 0.39);
        ctx.fillStyle = "#d9f3e4";
        ctx.font = "700 40px system-ui, -apple-system, sans-serif";
        ctx.fillText("CIKOLE", w / 2, h * 0.72);
      }),
    };
    threeState.textures = textures;

    // Cahaya Ambient, Hemisphere, dan Directional dengan kontras lembut & bayangan HD
    const ambientLight = new THREE.AmbientLight(0xd9ebd9, 0.52);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xe8f5e8, 0x2c4230, 0.42);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff2d6, 0.98);
    dirLight.position.set(18, 30, 14);
    dirLight.target.position.set(0, 0.5, 0.8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(threeState.activeShadowMapSize, threeState.activeShadowMapSize);
    dirLight.shadow.camera.left = -21;
    dirLight.shadow.camera.right = 21;
    dirLight.shadow.camera.top = 21;
    dirLight.shadow.camera.bottom = -21;
    dirLight.shadow.camera.near = 4;
    dirLight.shadow.camera.far = 78;
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.normalBias = 0.03;
    scene.add(dirLight);
    scene.add(dirLight.target);

    // 1. Medan Pegunungan Hutan Pinus Cikole (permukaan halus kontinu, tanpa garis tangga kaku)
    const groundGeo = new THREE.PlaneGeometry(136, 136, 136, 136);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    const gColors = new Float32Array(gPos.count * 3);
    const valleyGrass = new THREE.Color(0x4a784c);
    const forestSlope = new THREE.Color(0x325b3a);
    const deepPine = new THREE.Color(0x23432c);
    const highlandMoss = new THREE.Color(0x3d5542);
    const volcanicRock = new THREE.Color(0x5b675e);
    const tmpC = new THREE.Color();
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i);
      const gz = gPos.getZ(i);
      const gy = getTerrainElevation(gx, gz);
      gPos.setY(i, gy);

      const radial = Math.hypot(gx, gz);
      const microNoise = 0.5 + 0.5 * Math.sin(gx * 0.27 + gz * 0.23);
      if (gy > 6.2) {
        tmpC.copy(highlandMoss).lerp(volcanicRock, Math.min(1, (gy - 6.2) / 5.5));
      } else if (gy > 2.4) {
        tmpC.copy(deepPine).lerp(highlandMoss, Math.min(1, (gy - 2.4) / 3.8));
      } else if (gy > 0.65) {
        tmpC.copy(forestSlope).lerp(deepPine, Math.min(1, (gy - 0.65) / 1.75));
      } else {
        tmpC.copy(valleyGrass).lerp(forestSlope, Math.min(1, gy / 0.65));
      }
      // Sedikit variasi lumut & tanah hangat di sekitar lembah resort
      if (radial < GRID_SIZE * 0.72) {
        tmpC.lerp(valleyGrass, 0.28 * microNoise);
      }
      gColors[i * 3] = tmpC.r;
      gColors[i * 3 + 1] = tmpC.g;
      gColors[i * 3 + 2] = tmpC.b;
    }
    groundGeo.setAttribute("color", new THREE.BufferAttribute(gColors, 3));
    groundGeo.computeVertexNormals();
    const groundMesh = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({
        map: textures.outerForestFloor,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Punggungan Pegunungan Organik (bingkai cakrawala pegunungan Cikole di latar belakang -Z & -X)
    const mountainGroup = new THREE.Group();
    const ridgeDefs = [
      { x: -22, z: -26, rx: 18, ry: 11.5, rz: 14, col: 0x244330, seed: 1.2 },
      { x: -4, z: -29, rx: 22, ry: 13.8, rz: 15, col: 0x1e3a2a, seed: 2.7 },
      { x: 14, z: -27, rx: 19, ry: 11.8, rz: 14, col: 0x274734, seed: 4.1 },
      { x: -28, z: -11, rx: 15, ry: 9.8, rz: 17, col: 0x23412f, seed: 5.5 },
      { x: -27, z: 7, rx: 13, ry: 6.8, rz: 14, col: 0x2b4b36, seed: 6.8 },
    ];
    for (const rd of ridgeDefs) {
      const rGeo = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const rp = rGeo.attributes.position;
      const rCols = new Float32Array(rp.count * 3);
      const baseC = new THREE.Color(rd.col);
      const peakC = new THREE.Color(0x4c6659);
      for (let i = 0; i < rp.count; i++) {
        const vx = rp.getX(i);
        const vy = rp.getY(i);
        const vz = rp.getZ(i);
        const wave =
          1 +
          0.16 * Math.sin(vx * 3.4 + rd.seed) * Math.cos(vz * 3.1 - rd.seed) +
          0.09 * Math.cos((vx + vz) * 5.2 + rd.seed);
        const px = vx * rd.rx * wave;
        const pz = vz * rd.rz * wave;
        const py = Math.pow(Math.max(0, vy), 0.85) * rd.ry * (0.9 + 0.14 * wave);
        rp.setXYZ(i, px, py, pz);
        tmpC.copy(baseC).lerp(peakC, Math.pow(Math.max(0, vy), 1.35) * 0.65);
        rCols[i * 3] = tmpC.r;
        rCols[i * 3 + 1] = tmpC.g;
        rCols[i * 3 + 2] = tmpC.b;
      }
      rGeo.setAttribute("color", new THREE.BufferAttribute(rCols, 3));
      rGeo.computeVertexNormals();
      const ridgeMesh = new THREE.Mesh(
        rGeo,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.95,
          metalness: 0.0,
        })
      );
      ridgeMesh.position.set(rd.x, getTerrainElevation(rd.x, rd.z) - 2.4, rd.z);
      ridgeMesh.receiveShadow = true;
      mountainGroup.add(ridgeMesh);
    }

    // Kabut Pegunungan Cikole tipis yang melayang lembut di lereng belakang
    const mistTex = makeCanvasTex(256, 128, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.48);
      grad.addColorStop(0, "rgba(225, 240, 234, 0.34)");
      grad.addColorStop(0.55, "rgba(195, 222, 214, 0.15)");
      grad.addColorStop(1, "rgba(195, 222, 214, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
    const mistMat = new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const mistPlacements = [
      { x: -16, y: 5.5, z: -21, sx: 22, sy: 6.5 },
      { x: 4, y: 6.4, z: -24, sx: 26, sy: 7.2 },
      { x: 19, y: 5.2, z: -19, sx: 20, sy: 6.0 },
      { x: -24, y: 4.8, z: -7, sx: 18, sy: 5.5 },
    ];
    for (const mp of mistPlacements) {
      const mPlane = new THREE.Mesh(new THREE.PlaneGeometry(mp.sx, mp.sy), mistMat);
      mPlane.position.set(mp.x, mp.y, mp.z);
      mPlane.lookAt(24, mp.y + 4, 24);
      mountainGroup.add(mPlane);
    }
    scene.add(mountainGroup);

    // Bebatuan vulkanik berlumut di sekitar lereng & batas resort (InstancedMesh, 1 draw call)
    const rockRand = mulberry32(4242);
    const rockSpecs = [];
    for (let i = 0; i < 180 && rockSpecs.length < 65; i++) {
      const rx = (rockRand() - 0.5) * 44;
      const rz = (rockRand() - 0.5) * 44;
      const insideGrid = Math.abs(rx) < GRID_SIZE / 2 + 0.65 && Math.abs(rz) < GRID_SIZE / 2 + 0.65;
      const inEntrance = rz > GRID_SIZE / 2 + 0.2 && Math.abs(rx) < 4.5;
      if (insideGrid || inEntrance) continue;
      rockSpecs.push({
        x: rx,
        y: getTerrainElevation(rx, rz),
        z: rz,
        sx: 0.35 + rockRand() * 0.75,
        sy: 0.22 + rockRand() * 0.42,
        sz: 0.35 + rockRand() * 0.72,
        ry: rockRand() * Math.PI * 2,
        hex: rockRand() > 0.45 ? 0x5c645d : 0x4b564e,
      });
    }
    if (rockSpecs.length > 0) {
      const rockGeo = new THREE.DodecahedronGeometry(0.55, 1);
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.94,
        metalness: 0.04,
      });
      const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockSpecs.length);
      rockInst.castShadow = true;
      rockInst.receiveShadow = true;
      const rDummy = new THREE.Object3D();
      const rCol = new THREE.Color();
      for (let i = 0; i < rockSpecs.length; i++) {
        const rk = rockSpecs[i];
        rDummy.position.set(rk.x, rk.y + rk.sy * 0.18, rk.z);
        rDummy.rotation.set(0.15, rk.ry, 0.1);
        rDummy.scale.set(rk.sx, rk.sy, rk.sz);
        rDummy.updateMatrix();
        rockInst.setMatrixAt(i, rDummy.matrix);
        rockInst.setColorAt(i, rCol.setHex(rk.hex));
      }
      rockInst.instanceMatrix.needsUpdate = true;
      if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
      scene.add(rockInst);
    }

    // Jalan masuk tanah dari sisi +Z menuju area grid (datar mulus mengikuti elevasi)
    const entranceMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.05, 16),
      new THREE.MeshStandardMaterial({
        map: textures.pineSoil,
        color: 0xd0ba9f,
        roughness: 0.85,
        metalness: 0.02,
      })
    );
    entranceMesh.position.set(0.45, -0.005, GRID_SIZE / 2 + 8);
    entranceMesh.receiveShadow = true;
    scene.add(entranceMesh);

    // Area Parkiran Mobil di depan gerbang (luar grid, 3 -> 6 slot upgradeable)
    const parkingGroup = new THREE.Group();
    const parkingW = ECONOMY.parking.maxSlots * 1.25 + 0.65;
    threeState.parkingGroup = parkingGroup;
    scene.add(parkingGroup);

    // 2. Grid 18x18 Mengikuti Kontur Halus Pegunungan (tanpa kotak berundak kaku)
    const dirtMats = [
      new THREE.MeshStandardMaterial({
        map: textures.pineSoil,
        color: 0xe6d6c3,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      new THREE.MeshStandardMaterial({
        map: textures.pineSoil,
        color: 0xd8c6b2,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ];
    const grassMats = [
      new THREE.MeshStandardMaterial({
        map: textures.forestGrass,
        color: 0xdff0df,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      new THREE.MeshStandardMaterial({
        map: textures.forestGrass,
        color: 0xcbe0cc,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ];

    const gridGroup = new THREE.Group();
    const gridTileMeshes = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const v = state.tileVariants[r][c];
        const mat = v.isDirt ? dirtMats[v.shade] : grassMats[v.shade];
        const pos = tileToWorld(r, c);
        const elev = getTileElevation(r, c);

        // Setiap petak melengkung halus mengikuti kontur permukaan pegunungan
        const tGeo = new THREE.PlaneGeometry(0.99, 0.99, 2, 2);
        tGeo.rotateX(-Math.PI / 2);
        const tp = tGeo.attributes.position;
        for (let vi = 0; vi < tp.count; vi++) {
          const wx = pos.x + tp.getX(vi);
          const wz = pos.z + tp.getZ(vi);
          tp.setY(vi, getTerrainElevation(wx, wz) + 0.022);
        }
        tGeo.computeVertexNormals();

        const tileMesh = new THREE.Mesh(tGeo, mat);
        tileMesh.position.set(pos.x, 0, pos.z);
        tileMesh.receiveShadow = true;
        tileMesh.userData = { r, c, elev };
        gridGroup.add(tileMesh);
        gridTileMeshes.push(tileMesh);
      }
    }

    // Garis kontur grid tipis mengikuti lengkungan bukit agar batas petak mudah dibaca
    const gridLinePts = [];
    const halfGrid = GRID_SIZE / 2;
    const lineSamples = GRID_SIZE * 2;
    for (let i = 0; i <= GRID_SIZE; i++) {
      const coord = -halfGrid + i;
      for (let s = 0; s < lineSamples; s++) {
        const a = -halfGrid + (s / lineSamples) * GRID_SIZE;
        const b = -halfGrid + ((s + 1) / lineSamples) * GRID_SIZE;
        gridLinePts.push(
          a, getTerrainElevation(a, coord) + 0.032, coord,
          b, getTerrainElevation(b, coord) + 0.032, coord,
          coord, getTerrainElevation(coord, a) + 0.032, a,
          coord, getTerrainElevation(coord, b) + 0.032, b
        );
      }
    }
    const contourGridGeo = new THREE.BufferGeometry();
    contourGridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gridLinePts, 3));
    const contourGridLines = new THREE.LineSegments(
      contourGridGeo,
      new THREE.LineBasicMaterial({
        color: 0xf4c95d,
        transparent: true,
        opacity: 0.14,
      })
    );
    gridGroup.add(contourGridLines);
    scene.add(gridGroup);

    // 3. Hutan Pohon Pinus Low-Poly via InstancedMesh di lereng pegunungan sekitar resort
    const rand = mulberry32(1337);
    const pinePalettes = [
      ["#12291c", "#1b3a27", "#265035"],
      ["#152e20", "#20432e", "#2b593c"],
      ["#102519", "#183524", "#224a32"],
      ["#183221", "#23462f", "#2f5d3e"],
    ];
    const trunkHexes = [0x4a3222, 0x553a27, 0x402b1d];
    const treeSpecs = [];
    for (let i = 0; i < 650 && treeSpecs.length < 210; i++) {
      const tx = (rand() - 0.5) * 56;
      const tz = (rand() - 0.5) * 56;
      const insideGrid = Math.abs(tx) < GRID_SIZE / 2 + 1.0 && Math.abs(tz) < GRID_SIZE / 2 + 1.0;
      const inEntrance = tz > GRID_SIZE / 2 + 0.5 && Math.abs(tx) < 2.2;
      const inParking =
        tz > GRID_SIZE / 2 + 0.2 && tz < GRID_SIZE / 2 + 4.2 && Math.abs(tx) < parkingW / 2 + 1.4;
      if (insideGrid || inEntrance || inParking) continue;

      let tooClose = false;
      for (const other of treeSpecs) {
        if (Math.hypot(tx - other.x, tz - other.z) < 1.35) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const scaleR = 0.8 + rand() * 0.55;
      const scaleH = 0.85 + rand() * 0.72;
      const rotY = rand() * Math.PI * 2;
      const colors = pinePalettes[Math.floor(rand() * pinePalettes.length)];
      const trunkHex = trunkHexes[Math.floor(rand() * trunkHexes.length)];
      const ty = getTerrainElevation(tx, tz) - 0.06;
      treeSpecs.push({ x: tx, y: ty, z: tz, scaleR, scaleH, rotY, colors, trunkHex });
    }
    const pineForest = createInstancedPineForest(treeSpecs);
    scene.add(pineForest);
    threeState.pineForestWind = pineForest.userData.windData || null;

    // Semak pakis hijau Cikole via InstancedMesh (1 draw call, mengikuti elevasi gunung)
    const fernPositions = [];
    for (let i = 0; i < 420 && fernPositions.length < 180; i++) {
      const fx = (rand() - 0.5) * 48;
      const fz = (rand() - 0.5) * 48;
      const insideGrid = Math.abs(fx) < GRID_SIZE / 2 + 0.6 && Math.abs(fz) < GRID_SIZE / 2 + 0.6;
      const inEntrance = fz > GRID_SIZE / 2 + 0.3 && Math.abs(fx) < 1.8;
      const inParking =
        fz > GRID_SIZE / 2 + 0.2 && fz < GRID_SIZE / 2 + 3.8 && Math.abs(fx) < parkingW / 2 + 0.9;
      if (insideGrid || inEntrance || inParking) continue;
      const fy = getTerrainElevation(fx, fz) - 0.03;
      fernPositions.push({
        x: fx,
        y: fy,
        z: fz,
        s: 0.58 + rand() * 0.7,
        ry: rand() * Math.PI * 2,
        hex: rand() > 0.5 ? 0x2d6a3e : 0x3b7d48,
      });
    }
    if (fernPositions.length > 0) {
      const fernGeo = new THREE.ConeGeometry(0.24, 0.24, 5);
      const fernMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.85,
        flatShading: true,
      });
      const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, fernPositions.length);
      const fDummy = new THREE.Object3D();
      const fCol = new THREE.Color();
      for (let i = 0; i < fernPositions.length; i++) {
        const f = fernPositions[i];
        fDummy.position.set(f.x, (f.y || 0) + 0.08 * f.s, f.z);
        fDummy.rotation.set(0, f.ry, 0);
        fDummy.scale.set(f.s * 1.15, f.s * 0.75, f.s * 1.15);
        fDummy.updateMatrix();
        fernInst.setMatrixAt(i, fDummy.matrix);
        fernInst.setColorAt(i, fCol.setHex(f.hex));
      }
      fernInst.instanceMatrix.needsUpdate = true;
      if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
      scene.add(fernInst);
      threeState.fernWind = {
        fernPositions,
        fernInst,
        dummy: new THREE.Object3D(),
      };
    }

    // 4. Grup Dinamis (Jalur Tanah, Bangunan, Karakter, Mobil Parkir, Bara Api, Hover)
    const pathsGroup = new THREE.Group();
    const buildingsGroup = new THREE.Group();
    const charactersGroup = new THREE.Group();
    const carsGroup = new THREE.Group();
    const embersGroup = new THREE.Group();
    scene.add(pathsGroup, buildingsGroup, charactersGroup, carsGroup, embersGroup);

    // Hover Highlight Mesh (sorotan warna halus di atas sel grid)
    const hoverGroup = new THREE.Group();
    const hoverFillMat = new THREE.MeshBasicMaterial({
      color: 0xf5dc82,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const hoverFill = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), hoverFillMat);
    hoverFill.rotation.x = -Math.PI / 2;
    hoverFill.position.y = 0.042;
    hoverGroup.add(hoverFill);

    const borderPts = [
      new THREE.Vector3(-0.48, 0.048, -0.48),
      new THREE.Vector3(0.48, 0.048, -0.48),
      new THREE.Vector3(0.48, 0.048, 0.48),
      new THREE.Vector3(-0.48, 0.048, 0.48),
    ];
    const hoverBorderMat = new THREE.LineBasicMaterial({
      color: 0xf8e39a,
      transparent: true,
      opacity: 0.65,
    });
    const hoverBorder = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(borderPts),
      hoverBorderMat
    );
    hoverGroup.add(hoverBorder);
    hoverGroup.visible = false;
    scene.add(hoverGroup);

    // Efek Hujan 3D sederhana (garis tetes hujan ringan)
    const rainDropCount = 150;
    const rainDrops = [];
    const rainPositions = new Float32Array(rainDropCount * 2 * 3);
    for (let i = 0; i < rainDropCount; i++) {
      const rx = (Math.random() - 0.5) * 18;
      const ry = Math.random() * 11;
      const rz = (Math.random() - 0.5) * 18;
      const speed = 10 + Math.random() * 5;
      rainDrops.push({ x: rx, y: ry, z: rz, speed });
      const idx = i * 6;
      rainPositions[idx] = rx;
      rainPositions[idx + 1] = ry;
      rainPositions[idx + 2] = rz;
      rainPositions[idx + 3] = rx - 0.14;
      rainPositions[idx + 4] = ry - 0.65;
      rainPositions[idx + 5] = rz + 0.08;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xa8d4f0,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = state.weather === "rain";
    scene.add(rainLines);

    // Kunang-kunang (fireflies) lembut di sekitar hutan pinus pada malam cerah
    const fireflyCount = 42;
    const fireflyData = [];
    const fireflyPositions = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      const angle = (i / fireflyCount) * Math.PI * 2 + rand() * 0.4;
      const radius = 3.2 + rand() * 7.8;
      const fx = Math.cos(angle) * radius;
      const fz = Math.sin(angle) * radius;
      const fy = 0.45 + rand() * 1.45;
      fireflyData.push({
        baseX: fx,
        baseY: fy,
        baseZ: fz,
        phase: rand() * Math.PI * 2,
        speed: 0.7 + rand() * 0.9,
      });
      fireflyPositions[i * 3] = fx;
      fireflyPositions[i * 3 + 1] = fy;
      fireflyPositions[i * 3 + 2] = fz;
    }
    const fireflyGeo = new THREE.BufferGeometry();
    fireflyGeo.setAttribute("position", new THREE.BufferAttribute(fireflyPositions, 3));
    const fireflyMat = new THREE.PointsMaterial({
      color: 0xeaff7a,
      size: 0.16,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
    fireflyPoints.visible = false;
    scene.add(fireflyPoints);

    // Inisialisasi cache mesh bangunan 10x10
    const buildingMeshes = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      buildingMeshes.push(new Array(GRID_SIZE).fill(null));
    }

    threeState.initialized = true;
    threeState.renderer = renderer;
    threeState.scene = scene;
    threeState.camera = camera;
    threeState.ambientLight = ambientLight;
    threeState.hemiLight = hemiLight;
    threeState.dirLight = dirLight;
    threeState.raycaster = new THREE.Raycaster();
    threeState.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.03);
    threeState.ndcPointer = new THREE.Vector2();
    threeState.rayHit = new THREE.Vector3();
    threeState.projVec = new THREE.Vector3();
    threeState.hoverGroup = hoverGroup;
    threeState.hoverFillMat = hoverFillMat;
    threeState.hoverBorderMat = hoverBorderMat;
    threeState.hoverAlpha = 0;
    threeState.rainLines = rainLines;
    threeState.rainDrops = rainDrops;
    threeState.fireflyPoints = fireflyPoints;
    threeState.fireflyMat = fireflyMat;
    threeState.fireflyData = fireflyData;

    // Efek Event 3D: Kelopak Bunga (Festival Bunga), Bintang Jatuh (Hujan Meteor), & Kembang Api (Tahun Baru)
    // 1. Kelopak Bunga Melayang (65 partikel lembut merah muda & putih)
    const petalCount = 65;
    const petalData = [];
    const petalPositions = new Float32Array(petalCount * 3);
    const petalColors = new Float32Array(petalCount * 3);
    const petalPalette = [0xffa6c9, 0xffcad4, 0xfff0f5, 0xff85a1];
    const tmpEvtCol = new THREE.Color();
    for (let i = 0; i < petalCount; i++) {
      const px = (Math.random() - 0.5) * 26;
      const py = 0.6 + Math.random() * 7.5;
      const pz = (Math.random() - 0.5) * 26;
      petalData.push({ x: px, y: py, z: pz, speed: 0.45 + Math.random() * 0.55, phase: Math.random() * Math.PI * 2 });
      petalPositions[i * 3] = px;
      petalPositions[i * 3 + 1] = py;
      petalPositions[i * 3 + 2] = pz;
      tmpEvtCol.setHex(petalPalette[i % petalPalette.length]);
      petalColors[i * 3] = tmpEvtCol.r;
      petalColors[i * 3 + 1] = tmpEvtCol.g;
      petalColors[i * 3 + 2] = tmpEvtCol.b;
    }
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPositions, 3));
    petalGeo.setAttribute("color", new THREE.BufferAttribute(petalColors, 3));
    const petalPoints = new THREE.Points(
      petalGeo,
      new THREE.PointsMaterial({
        size: 0.22,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    petalPoints.visible = false;
    scene.add(petalPoints);
    threeState.petalPoints = petalPoints;
    threeState.petalData = petalData;

    // 2. Hujan Meteor (10 garis bintang jatuh melintas langit pegunungan)
    const meteorCount = 10;
    const meteorData = [];
    const meteorPos = new Float32Array(meteorCount * 2 * 3);
    for (let i = 0; i < meteorCount; i++) {
      meteorData.push({
        x: (Math.random() - 0.5) * 32,
        y: 12 + Math.random() * 10,
        z: -10 - Math.random() * 16,
        vx: 7 + Math.random() * 6,
        vy: -5.5 - Math.random() * 4,
        vz: 3.5 + Math.random() * 3,
        cooldown: Math.random() * 4,
      });
    }
    const meteorGeo = new THREE.BufferGeometry();
    meteorGeo.setAttribute("position", new THREE.BufferAttribute(meteorPos, 3));
    const meteorLines = new THREE.LineSegments(
      meteorGeo,
      new THREE.LineBasicMaterial({
        color: 0xfff3b0,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    meteorLines.visible = false;
    scene.add(meteorLines);
    threeState.meteorLines = meteorLines;
    threeState.meteorData = meteorData;

    // 3. Kembang Api Tahun Baru (3 ledakan warna-warni x 30 partikel di atas gunung)
    const fwBursts = 3;
    const fwPerBurst = 30;
    const fwTotal = fwBursts * fwPerBurst;
    const fwPositions = new Float32Array(fwTotal * 3);
    const fwColors = new Float32Array(fwTotal * 3);
    const fwBurstMeta = [];
    const fwParticles = [];
    const fwPalette = [0xffe066, 0xff6b8b, 0x6ee7b7, 0x74c0fc, 0xffa94d];
    for (let b = 0; b < fwBursts; b++) {
      fwBurstMeta.push({
        cx: (b - 1) * 9,
        cy: 9.5 + b * 1.4,
        cz: -13 - b * 2.5,
        age: b * 0.9,
        life: 2.3 + b * 0.25,
        colorHex: fwPalette[b % fwPalette.length],
      });
      for (let p = 0; p < fwPerBurst; p++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 2.2 + Math.random() * 3.4;
        fwParticles.push({
          burst: b,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
        });
      }
    }
    const fwGeo = new THREE.BufferGeometry();
    fwGeo.setAttribute("position", new THREE.BufferAttribute(fwPositions, 3));
    fwGeo.setAttribute("color", new THREE.BufferAttribute(fwColors, 3));
    const fireworkMat = new THREE.PointsMaterial({
      size: 0.34,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fireworkPoints = new THREE.Points(fwGeo, fireworkMat);
    fireworkPoints.visible = false;
    scene.add(fireworkPoints);
    threeState.fireworkPoints = fireworkPoints;
    threeState.fireworkMat = fireworkMat;
    threeState.fwBurstMeta = fwBurstMeta;
    threeState.fwParticles = fwParticles;
    threeState.fwPalette = fwPalette;
    threeState.stormLightningFlash = 0;
    threeState.stormLightningCooldown = 3.5;
    threeState.gridTileMeshes = gridTileMeshes;
    threeState.pathsGroup = pathsGroup;
    threeState.buildingsGroup = buildingsGroup;
    threeState.charactersGroup = charactersGroup;
    threeState.carsGroup = carsGroup;
    threeState.embersGroup = embersGroup;
    threeState.buildingMeshes = buildingMeshes;
  }

  function syncCabinPaths3D() {
    if (!threeState.initialized) return;
    const group = threeState.pathsGroup;
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    if (state.cabinPathSegments.length === 0) return;

    const pathMat = new THREE.MeshStandardMaterial({ color: 0x7c5d43, roughness: 0.96 });
    const stepGeo = new THREE.BoxGeometry(0.28, 0.03, 0.56);
    for (const seg of state.cabinPathSegments) {
      const p1 = pixelToWorld(seg.x1, seg.y1);
      const p2 = pixelToWorld(seg.x2, seg.y2);
      const len = Math.hypot(p2.x - p1.x, p2.z - p1.z);
      if (len < 0.05) continue;

      const yaw = Math.atan2(p2.x - p1.x, p2.z - p1.z);
      const steps = Math.max(1, Math.ceil(len / 0.52));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const sx = p1.x + (p2.x - p1.x) * t;
        const sz = p1.z + (p2.z - p1.z) * t;
        const sy = getTerrainElevation(sx, sz) + 0.036;
        const slab = new THREE.Mesh(stepGeo, pathMat);
        slab.position.set(sx, sy, sz);
        slab.rotation.y = yaw;
        slab.receiveShadow = true;
        group.add(slab);
      }
    }
  }

  function syncBuildings3D(nightFactor) {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = state.grid[r][c];
        const existing = threeState.buildingMeshes[r][c];
        const desiredKey = cell
          ? `${cell.type}:${getCabinVariant(cell)}`
          : null;

        if (!cell) {
          if (existing) {
            threeState.buildingsGroup.remove(existing.mesh);
            threeState.buildingMeshes[r][c] = null;
          }
          continue;
        }

        let entry = existing;
        if (!entry || entry.key !== desiredKey) {
          if (entry) threeState.buildingsGroup.remove(entry.mesh);
          const isCabin =
            cell.type === "bobocabin" || cell.type === "standard" || cell.type === "deluxe";
          const mesh = isCabin
            ? createCabinMesh(getCabinVariant(cell))
            : createFacilityMesh(cell.type);
          const pos = tileToWorld(r, c);
          if (!isPlantType(cell.type) && cell.type !== "path") {
            const plinth = new THREE.Mesh(
              new THREE.BoxGeometry(0.92, 0.32, 0.92),
              new THREE.MeshStandardMaterial({
                color: 0x4d4338,
                roughness: 0.94,
                metalness: 0.02,
              })
            );
            plinth.position.y = -0.14;
            plinth.receiveShadow = true;
            mesh.add(plinth);
          }
          mesh.position.set(pos.x, getTileElevation(r, c), pos.z);
          threeState.buildingsGroup.add(mesh);
          entry = { key: desiredKey, mesh };
          threeState.buildingMeshes[r][c] = entry;
        }

        // Animasi pop-in halus
        const s = cell.popScale || 1;
        entry.mesh.scale.set(s, s, s);

        // Update status visual kabin & api unggun
        const ud = entry.mesh.userData;
        if (ud && ud.kind === "cabin") {
          const isPremiumCabin = getCabinVariant(cell) !== "standard";
          const isOccupied = cell.status === "occupied";
          const isDirty = cell.status === "dirty";
          const isLit = !isDirty && (isOccupied || nightFactor > 0.22 || isPremiumCabin);

          ud.wallMat.color.setHex(isDirty ? ud.dirtyWallColor : ud.baseWallColor);
          if (isDirty) {
            ud.windowMat.color.setHex(0x3b322a);
            ud.windowMat.emissiveIntensity = 0;
          } else if (isLit) {
            ud.windowMat.color.setHex(0xffe699);
            ud.windowMat.emissiveIntensity = isOccupied
              ? 1.25
              : nightFactor > 0.22
                ? 0.7 + nightFactor * 0.55
                : 0.55;
          } else {
            ud.windowMat.color.setHex(0x4b5c55);
            ud.windowMat.emissiveIntensity = 0.04;
          }

          if (ud.porchLampMat && ud.porchLight) {
            const lampOn = !isDirty && (isOccupied || nightFactor > 0.2);
            ud.porchLampMat.emissiveIntensity = lampOn ? 1.35 : 0.15;
            ud.porchLight.intensity = lampOn ? 0.55 + nightFactor * 0.55 : 0;
          }

          ud.dirtyBadge.visible = isDirty;
          ud.brokenBadge.visible = Boolean(cell.isBroken);
          if (ud.foodBadge) {
            const showFood = Boolean(isOccupied && cell.foodPending && state.chefs.length > 0);
            ud.foodBadge.visible = showFood;
            if (showFood) {
              ud.foodBadge.position.y =
                ud.foodBadgeBaseY + Math.sin(state.elapsedTime * 4.2 + r + c) * 0.045;
              ud.foodBadge.rotation.y = state.elapsedTime * 1.4;
            }
          }

          if (ud.steamPuffs && ud.steamPuffs.length > 0) {
            const steamTime = performance.now() * 0.00045;
            for (const puff of ud.steamPuffs) {
              const p = (steamTime + puff.userData.phase + (r + c) * 0.13) % 1;
              puff.position.set(
                puff.userData.baseX + Math.sin(p * Math.PI * 2 + r) * 0.03,
                0.26 + p * 0.34,
                puff.userData.baseZ + Math.cos(p * Math.PI * 2 + c) * 0.025
              );
              const sc = 0.65 + p * 0.85;
              puff.scale.set(sc, sc * 0.9, sc);
              puff.material.opacity = Math.sin(p * Math.PI) * (0.32 + nightFactor * 0.16);
            }
          }

          // Progress bar 3D
          let progress = 0;
          let barColor = 0xf4c95d;
          if (isOccupied && cell.stayProgress > 0) {
            progress = cell.stayProgress;
            barColor = 0xf4c95d;
          } else if (isDirty && cell.cleanProgress > 0) {
            progress = cell.cleanProgress;
            barColor = 0x63e6be;
          } else if (cell.isBroken && cell.repairProgress > 0) {
            progress = cell.repairProgress;
            barColor = 0x6ea8fe;
          }

          if (progress > 0) {
            ud.barBg.visible = true;
            ud.barFill.visible = true;
            ud.barFillMat.color.setHex(barColor);
            ud.barFill.scale.x = Math.max(0.05, progress);
            ud.barFill.position.x = -0.33 * (1 - progress);
          } else {
            ud.barBg.visible = false;
            ud.barFill.visible = false;
          }
        } else if (ud && ud.kind === "campfire") {
          const flicker = 1 + Math.sin(state.elapsedTime * 11 + r * 3 + c) * 0.16;
          ud.flame.scale.set(1, flicker, 1);
          ud.fireLight.intensity = (0.75 + nightFactor * 0.9) * flicker;
        } else if (ud && ud.kind === "pine") {
          const wilted = isPlantWilted(cell);
          const windTime = performance.now() * 0.001;
          const rainBoost = state.weather === "rain" ? 1.5 : 1.0;
          const gust = (0.72 + 0.28 * Math.sin(windTime * 0.75)) * rainBoost;
          const phase = r * 1.15 + c * 0.9;
          const amp = (wilted ? 0.028 : 0.068) * gust;
          entry.mesh.rotation.z =
            Math.sin(windTime * 1.85 + phase) * amp +
            Math.sin(windTime * 3.3 + phase * 1.7) * (amp * 0.28);
          entry.mesh.rotation.x = Math.cos(windTime * 1.4 + phase * 0.8) * (amp * 0.45);

          if (ud.foliageMats) {
            for (const f of ud.foliageMats) {
              f.mat.color.setHex(wilted ? f.wilted : f.healthy);
            }
          }
          if (ud.wiltBadge) {
            ud.wiltBadge.visible = wilted;
            if (wilted) {
              ud.wiltBadge.position.y =
                ud.wiltBaseY + Math.sin(state.elapsedTime * 4 + r + c) * 0.04;
              ud.wiltBadge.rotation.y = state.elapsedTime * 1.6;
            }
          }
        } else if (ud && ud.kind === "flower" && ud.stemGroup) {
          const wilted = isPlantWilted(cell);
          const windTime = performance.now() * 0.001;
          const rainBoost = state.weather === "rain" ? 1.55 : 1.0;
          const gust = (0.72 + 0.28 * Math.sin(windTime * 0.85)) * rainBoost;
          const phase = r * 1.7 + c * 1.2;
          const amp = (wilted ? 0.04 : 0.115) * gust;
          ud.stemGroup.rotation.z =
            Math.sin(windTime * 2.5 + phase) * amp +
            Math.sin(windTime * 4.4 + phase * 1.4) * (amp * 0.3);
          ud.stemGroup.rotation.x = Math.cos(windTime * 1.9 + phase * 0.9) * (amp * 0.55);
          ud.stemGroup.scale.y = wilted ? 0.82 : 1;
          if (ud.stemMat) ud.stemMat.color.setHex(wilted ? 0x8a6534 : 0x3b8c4a);
          if (ud.petalMat) ud.petalMat.color.setHex(wilted ? 0xc9963b : 0xe63946);
          if (ud.centerMat) ud.centerMat.color.setHex(wilted ? 0x7a5428 : 0xffd95a);
          if (ud.wiltBadge) {
            ud.wiltBadge.visible = wilted;
            if (wilted) {
              ud.wiltBadge.position.y =
                ud.wiltBaseY + Math.sin(state.elapsedTime * 4 + r + c) * 0.035;
              ud.wiltBadge.rotation.y = state.elapsedTime * 1.6;
            }
          }
        }
      }
    }
  }

  function interpolateCharacterTransform(mesh, targetX, targetZ, bounceY, dx, dy, dt) {
    const safeDt = Math.max(0.001, Math.min(0.05, dt || 0.016));
    const distJump = Math.hypot(targetX - mesh.position.x, targetZ - mesh.position.z);

    if (!mesh.userData.initializedPos || distJump > 2.2) {
      const groundY = getTerrainElevation(targetX, targetZ);
      mesh.position.set(targetX, groundY + 0.03 + bounceY, targetZ);
      mesh.userData.initializedPos = true;
    } else {
      const posAlpha = 1 - Math.exp(-14 * safeDt);
      mesh.position.x += (targetX - mesh.position.x) * posAlpha;
      mesh.position.z += (targetZ - mesh.position.z) * posAlpha;
      const groundY = getTerrainElevation(mesh.position.x, mesh.position.z);
      mesh.position.y = groundY + 0.03 + bounceY;
    }

    if (Math.hypot(dx, dy) > 1) {
      const targetYaw = Math.atan2(dx, dy);
      let diff = targetYaw - mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const rotAlpha = 1 - Math.exp(-12 * safeDt);
      mesh.rotation.y += diff * rotAlpha;
    }
  }

  function syncCharacters3D(dt) {
    const canMove = state.speed > 0 && state.gameStatus === "playing";

    // 1. Tamu
    const activeGuestIds = new Set();
    for (const g of state.guests) {
      activeGuestIds.add(g.id);
      let mesh = threeState.guestMeshes.get(g.id);
      if (!mesh) {
        mesh = createPersonMesh3D(g.color, false, g.id);
        threeState.charactersGroup.add(mesh);
        threeState.guestMeshes.set(g.id, mesh);
      }

      if (
        g.state === "staying" ||
        g.state === "parking_wait" ||
        g.state === "parking_in" ||
        g.state === "parked"
      ) {
        mesh.visible = false;
        mesh.userData.initializedPos = false;
        continue;
      }

      mesh.visible = true;
      const wp = pixelToWorld(g.x, g.y);
      const isMoving =
        canMove &&
        (g.state === "to_cabin" || g.state === "to_entrance" || g.state === "leaving");
      const bounce = isMoving ? Math.abs(Math.sin(g.bobPhase)) * 0.055 : 0;
      const swing = isMoving ? Math.sin(g.bobPhase) * 0.55 : 0;

      interpolateCharacterTransform(
        mesh,
        wp.x,
        wp.z,
        bounce,
        g.targetX - g.x,
        g.targetY - g.y,
        dt
      );
      mesh.userData.leftLeg.rotation.x = swing;
      mesh.userData.rightLeg.rotation.x = -swing;
      if (mesh.userData.leftArm && mesh.userData.rightArm) {
        mesh.userData.leftArm.rotation.x = -swing * 0.72;
        mesh.userData.rightArm.rotation.x = swing * 0.72;
      }
    }

    for (const [id, mesh] of threeState.guestMeshes.entries()) {
      if (!activeGuestIds.has(id)) {
        threeState.charactersGroup.remove(mesh);
        threeState.guestMeshes.delete(id);
      }
    }

    // 2. Staf Resort
    const activeStaffIds = new Set();
    for (const s of state.staff) {
      if (s.role === "chef") continue; // Koki dirender khusus dengan topi koki & nampan di loop Chef
      activeStaffIds.add(s.id);
      const roleColor = STAFF_ROLES[s.role] ? STAFF_ROLES[s.role].color : s.color;
      let mesh = threeState.staffMeshes.get(s.id);
      if (!mesh) {
        mesh = createPersonMesh3D(roleColor, true, s.role);
        threeState.charactersGroup.add(mesh);
        threeState.staffMeshes.set(s.id, mesh);
      }

      const wp = pixelToWorld(s.x, s.y);
      const isWorking = s.state === "working";
      const isMoving =
        canMove &&
        !isWorking &&
        (s.state === "moving" || Math.hypot(s.targetX - s.x, s.targetY - s.y) > 3.5);
      const bounce = isMoving
        ? Math.abs(Math.sin(s.bobPhase)) * 0.055
        : isWorking
          ? Math.abs(Math.sin(state.elapsedTime * 12)) * 0.035
          : 0;
      const swing = isMoving ? Math.sin(s.bobPhase) * 0.55 : 0;

      interpolateCharacterTransform(
        mesh,
        wp.x,
        wp.z,
        bounce,
        s.targetX - s.x,
        s.targetY - s.y,
        dt
      );
      mesh.userData.leftLeg.rotation.x = swing;
      mesh.userData.rightLeg.rotation.x = -swing;
      if (mesh.userData.leftArm && mesh.userData.rightArm) {
        if (isWorking) {
          const workSwing = Math.sin(state.elapsedTime * 14) * 0.45;
          mesh.userData.leftArm.rotation.x = -0.6 + workSwing;
          mesh.userData.rightArm.rotation.x = -0.6 - workSwing;
        } else {
          mesh.userData.leftArm.rotation.x = -swing * 0.72;
          mesh.userData.rightArm.rotation.x = swing * 0.72;
        }
      }
    }

    for (const [id, mesh] of threeState.staffMeshes.entries()) {
      if (!activeStaffIds.has(id)) {
        threeState.charactersGroup.remove(mesh);
        threeState.staffMeshes.delete(id);
      }
    }

    // 3. Koki (mengantar makanan dari Resepsionis & Dapur ke kabin)
    const activeChefIds = new Set();
    for (const chef of state.chefs) {
      activeChefIds.add(chef.id);
      let mesh = threeState.chefMeshes.get(chef.id);
      if (!mesh) {
        mesh = createChefMesh3D();
        threeState.charactersGroup.add(mesh);
        threeState.chefMeshes.set(chef.id, mesh);
      }

      mesh.visible = true;
      const holdingTray = chef.state === "delivering";
      if (mesh.userData.trayGroup) {
        mesh.userData.trayGroup.visible = holdingTray;
      }

      const wp = pixelToWorld(chef.x, chef.y);
      const isMoving = canMove && (chef.state === "delivering" || chef.state === "returning");
      const bounce = isMoving ? Math.abs(Math.sin(chef.bobPhase)) * 0.055 : 0;
      const swing = isMoving ? Math.sin(chef.bobPhase) * 0.55 : 0;

      interpolateCharacterTransform(
        mesh,
        wp.x,
        wp.z,
        bounce,
        chef.targetX - chef.x,
        chef.targetY - chef.y,
        dt
      );
      mesh.userData.leftLeg.rotation.x = swing;
      mesh.userData.rightLeg.rotation.x = -swing;
      if (mesh.userData.leftArm && mesh.userData.rightArm) {
        if (holdingTray) {
          mesh.userData.leftArm.rotation.x = -0.85;
          mesh.userData.rightArm.rotation.x = -0.85;
        } else {
          mesh.userData.leftArm.rotation.x = -swing * 0.72;
          mesh.userData.rightArm.rotation.x = swing * 0.72;
        }
      }
    }

    for (const [id, mesh] of threeState.chefMeshes.entries()) {
      if (!activeChefIds.has(id)) {
        threeState.charactersGroup.remove(mesh);
        threeState.chefMeshes.delete(id);
      }
    }
  }

  function updateHoverMesh3D() {
    const activeTile = state.pendingAction || state.hoveredTile;
    if (!activeTile) {
      threeState.hoverAlpha += (0 - threeState.hoverAlpha) * 0.25;
      if (threeState.hoverAlpha < 0.01) {
        threeState.hoverAlpha = 0;
        threeState.hoverGroup.visible = false;
      } else {
        threeState.hoverFillMat.opacity = 0.24 * threeState.hoverAlpha;
        threeState.hoverBorderMat.opacity = 0.65 * threeState.hoverAlpha;
      }
      return;
    }

    const { r, c } = activeTile;
    const existing = state.grid[r][c];
    const tool = state.pendingAction ? state.pendingAction.tool : state.selectedTool;

    let valid = false;
    if (state.pendingAction && state.pendingAction.mode === "upgrade") {
      const curTier =
        existing && existing.type === "bobocabin" ? CABIN_TIERS[getCabinVariant(existing)] : null;
      valid = Boolean(curTier && curTier.nextTier && state.balance >= curTier.upgradeCost);
    } else if (!tool) {
      valid = true;
    } else if (tool === "demolish") {
      valid = Boolean(existing);
    } else if (BUILDINGS[tool]) {
      const def = BUILDINGS[tool];
      const canPlace = !existing || (!def.isPlant && isPlantType(existing.type));
      valid = canPlace && state.balance >= def.cost;
    }

    const pos = tileToWorld(r, c);
    const tileY = getTileElevation(r, c);
    if (!threeState.hoverGroup.visible) {
      threeState.hoverGroup.position.set(pos.x, tileY, pos.z);
    } else {
      threeState.hoverGroup.position.x += (pos.x - threeState.hoverGroup.position.x) * 0.38;
      threeState.hoverGroup.position.y += (tileY - threeState.hoverGroup.position.y) * 0.45;
      threeState.hoverGroup.position.z += (pos.z - threeState.hoverGroup.position.z) * 0.38;
    }

    threeState.hoverAlpha += (1 - threeState.hoverAlpha) * 0.28;
    const pulse = 0.9 + Math.sin(state.elapsedTime * 4.5) * 0.1;
    const isPending = Boolean(state.pendingAction);

    threeState.hoverFillMat.color.setHex(valid ? 0xf5dc82 : 0xe07a62);
    threeState.hoverBorderMat.color.setHex(valid ? 0xf8e6a0 : 0xe89078);
    threeState.hoverFillMat.opacity = (isPending ? 0.34 : valid ? 0.23 : 0.25) * pulse * threeState.hoverAlpha;
    threeState.hoverBorderMat.opacity = (isPending ? 0.92 : 0.68) * threeState.hoverAlpha;
    threeState.hoverGroup.visible = true;
  }

  function updateAtmosphere3D(nightFactor) {
    // Transisi halus cahaya siang <-> malam dengan kontras lembut (+ efek hujan, badai petir, & Acoustic Night)
    const isRain = state.weather === "rain";
    const evId = state.dailyEvent || "normal";
    const isStorm = evId === "mountain_storm";
    const isAcoustic = evId === "acoustic_night";
    const flash = isStorm ? threeState.stormLightningFlash || 0 : 0;

    const rainDim = isStorm ? 0.62 : isRain ? 0.8 : 1;
    threeState.dirLight.intensity = 0.95 * (1 - nightFactor * 0.72) * rainDim + flash * 1.8;
    threeState.ambientLight.intensity =
      0.52 * (1 - nightFactor * 0.5) * (isRain ? 0.92 : 1) + flash * 0.75 + (isAcoustic ? nightFactor * 0.14 : 0);
    threeState.hemiLight.intensity = 0.38 * (1 - nightFactor * 0.52) + flash * 0.5;

    const dayBg = new THREE.Color(isStorm ? 0x101c22 : isRain ? 0x16262b : 0x162b1f);
    const nightBg = new THREE.Color(isAcoustic ? 0x15151f : 0x0a141d);
    threeState.scene.background.copy(dayBg).lerp(nightBg, nightFactor);
    if (flash > 0.05) {
      threeState.scene.background.lerp(new THREE.Color(0x9fb8cc), Math.min(0.65, flash * 0.55));
    }
    threeState.scene.fog.color.copy(threeState.scene.background);
  }

  function updateRain3D(dt) {
    if (!threeState.rainLines || !threeState.rainDrops) return;
    const isRain = state.weather === "rain";
    threeState.rainLines.visible = isRain;
    if (!isRain) return;

    const stepDt = Math.min(0.05, dt || 0.016) * (state.speed > 0 ? state.speed : 0.35);
    const posAttr = threeState.rainLines.geometry.attributes.position;
    const arr = posAttr.array;
    const drops = threeState.rainDrops;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      d.y -= d.speed * stepDt;
      d.x -= 1.6 * stepDt;
      if (d.y < 0.05) {
        d.y = 10.5 + Math.random() * 1.5;
        d.x = (Math.random() - 0.5) * 18;
        d.z = (Math.random() - 0.5) * 18;
      }
      const idx = i * 6;
      arr[idx] = d.x;
      arr[idx + 1] = d.y;
      arr[idx + 2] = d.z;
      arr[idx + 3] = d.x - 0.14;
      arr[idx + 4] = d.y - 0.65;
      arr[idx + 5] = d.z + 0.08;
    }
    posAttr.needsUpdate = true;
  }

  function updateFloatingTextDOM() {
    if (!floatingTextLayerEl || !threeState.camera) return;
    const activeIds = new Set();
    const { width, height } = state.viewport;

    for (const ft of state.floatingTexts) {
      if (!ft._id) ft._id = threeState.nextFloatId++;
      activeIds.add(ft._id);

      let el = threeState.floatingEls.get(ft._id);
      if (!el) {
        el = document.createElement("div");
        el.className = "floating-label";
        el.textContent = ft.text;
        el.style.color = ft.color;
        floatingTextLayerEl.appendChild(el);
        threeState.floatingEls.set(ft._id, el);
      }

      const wp = pixelToWorld(ft.x, ft.y);
      const progress = 1 - Math.max(0, ft.life / ft.maxLife);
      threeState.projVec.set(wp.x, 1.05 + progress * 0.75, wp.z);
      threeState.projVec.project(threeState.camera);

      const sx = (threeState.projVec.x * 0.5 + 0.5) * width;
      const sy = (-threeState.projVec.y * 0.5 + 0.5) * height;
      el.style.left = `${sx}px`;
      el.style.top = `${sy}px`;
      el.style.opacity = `${Math.max(0, Math.min(1, ft.life / ft.maxLife))}`;
    }

    for (const [id, el] of threeState.floatingEls.entries()) {
      if (!activeIds.has(id)) {
        el.remove();
        threeState.floatingEls.delete(id);
      }
    }
  }

  function createCarMesh3D(colorHex) {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.45,
      metalness: 0.12,
      flatShading: true,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.94), bodyMat);
    body.position.y = 0.18;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const cabinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.18),
      roughness: 0.4,
      flatShading: true,
    });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.5), cabinMat);
    cabin.position.set(0, 0.34, -0.04);
    cabin.castShadow = true;
    group.add(cabin);

    // Kaca depan & belakang gelap
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1f2d38,
      roughness: 0.25,
      metalness: 0.2,
    });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.52), glassMat);
    glass.position.set(0, 0.34, -0.04);
    group.add(glass);

    // 4 roda kecil
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: 0.9 });
    const wheelGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.07, 8);
    const wheelOffsets = [
      [-0.27, 0.09, 0.28],
      [0.27, 0.09, 0.28],
      [-0.27, 0.09, -0.28],
      [0.27, 0.09, -0.28],
    ];
    for (const [wx, wy, wz] of wheelOffsets) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      group.add(wheel);
    }

    // Lampu depan (+Z adalah arah depan mobil) yang menyala saat bergerak di malam hari
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffe484,
      emissiveIntensity: 0.0,
      roughness: 0.25,
    });
    for (const lx of [-0.18, 0.18]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 0.03), headlightMat);
      hl.position.set(lx, 0.19, 0.48);
      group.add(hl);
    }

    const headlightGlow = new THREE.PointLight(0xffe89e, 0, 2.6);
    headlightGlow.position.set(0, 0.22, 0.72);
    group.add(headlightGlow);

    // Lampu belakang merah kecil
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xd64545,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.25,
    });
    for (const lx of [-0.18, 0.18]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.03), taillightMat);
      tl.position.set(lx, 0.19, -0.48);
      group.add(tl);
    }

    group.userData = { headlightMat, headlightGlow, vehicleType: "car" };
    return group;
  }

  function createMotorcycleMesh3D(colorHex) {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.42,
      metalness: 0.18,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.82 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.3, metalness: 0.55 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.88 });

    // 2 Roda (depan +Z & belakang -Z) dengan velg perak
    const tireGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.065, 10);
    const rimGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.072, 8);
    for (const wz of [0.22, -0.22]) {
      const tire = new THREE.Mesh(tireGeo, darkMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(0, 0.11, wz);
      tire.castShadow = true;
      group.add(tire);

      const rim = new THREE.Mesh(rimGeo, chromeMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(0, 0.11, wz);
      group.add(rim);
    }

    // Rangka & bodi skuter/motor ramping
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.46), bodyMat);
    chassis.position.set(0, 0.21, -0.02);
    chassis.castShadow = true;
    group.add(chassis);

    // Dek depan / tameng angin motor (+Z)
    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.09), bodyMat);
    frontShield.position.set(0, 0.29, 0.17);
    frontShield.rotation.x = -0.22;
    frontShield.castShadow = true;
    group.add(frontShield);

    // Jok motor hitam
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.28), seatMat);
    seat.position.set(0, 0.30, -0.08);
    group.add(seat);

    // Stang & spion
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 6), chromeMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 0.43, 0.14);
    group.add(handleBar);

    // Knalpot samping kecil
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 6), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.1, 0.14, -0.18);
    group.add(exhaust);

    // Lampu depan (+Z) menyala saat malam
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffe484,
      emissiveIntensity: 0.0,
      roughness: 0.25,
    });
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), headlightMat);
    hl.position.set(0, 0.38, 0.22);
    group.add(hl);

    const headlightGlow = new THREE.PointLight(0xffe89e, 0, 2.0);
    headlightGlow.position.set(0, 0.36, 0.45);
    group.add(headlightGlow);

    // Lampu belakang merah (-Z)
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.04, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xd64545, emissive: 0xb91c1c, emissiveIntensity: 0.3 })
    );
    tl.position.set(0, 0.26, -0.26);
    group.add(tl);

    group.userData = { headlightMat, headlightGlow, vehicleType: "moto" };
    return group;
  }

  function syncCars3D(dt, nightFactor) {
    if (!threeState.carsGroup) return;
    const activeCarIds = new Set();

    const upsertVehicle = (id, x, z, dirX, dirZ, colorHex, isMoving, vehicleType = "car") => {
      activeCarIds.add(id);
      let mesh = threeState.carMeshes.get(id);
      if (mesh && mesh.userData.vehicleType !== vehicleType) {
        threeState.carsGroup.remove(mesh);
        threeState.carMeshes.delete(id);
        mesh = null;
      }
      if (!mesh) {
        mesh = vehicleType === "moto" ? createMotorcycleMesh3D(colorHex) : createCarMesh3D(colorHex);
        threeState.carsGroup.add(mesh);
        threeState.carMeshes.set(id, mesh);
      }

      const groundY = Math.max(0.02, getTerrainElevation(x, z));
      mesh.position.set(x, groundY + 0.045, z);
      if (Math.hypot(dirX, dirZ) > 0.001) {
        mesh.rotation.y = Math.atan2(dirX, dirZ);
      }

      const lightsOn = isMoving && nightFactor > 0.22;
      mesh.userData.headlightMat.emissiveIntensity = lightsOn ? 1.5 : 0.05;
      mesh.userData.headlightGlow.intensity = lightsOn ? 0.8 : 0;
    };

    // 1. Mobil & motor tamu yang sedang menunggu / meluncur masuk / terparkir di dalam resort
    let waitQueueIdx = 0;
    for (const g of state.guests) {
      const colorHex = g.carColor || getCarColorForGuest(g.id);
      const vType = g.vehicleType || "car";
      if (g.state === "parking_wait") {
        const wp = getParkingWaitWorldPos(waitQueueIdx++);
        upsertVehicle(`guest_${g.id}`, wp.x, wp.z, 0, -1, colorHex, false, vType);
      } else if (g.state === "parking_in") {
        const target = getParkingSlotWorldPos(g.parkingSlot || 0, vType);
        const fromX = typeof g.carFromX === "number" ? g.carFromX : getParkingEntryWorldPos().x;
        const fromZ = typeof g.carFromZ === "number" ? g.carFromZ : getParkingEntryWorldPos().z;
        const t = Math.max(0, Math.min(1, g.parkingProgress || 0));
        const ease = 1 - (1 - t) * (1 - t); // ease-out halus
        const cx = fromX + (target.x - fromX) * ease;
        const cz = fromZ + (target.z - fromZ) * ease;
        upsertVehicle(`guest_${g.id}`, cx, cz, target.x - fromX, target.z - fromZ, colorHex, true, vType);
      } else if (g.state === "parked") {
        const slot = getParkingSlotWorldPos(g.parkingSlot || 0, vType);
        upsertVehicle(`guest_${g.id}`, slot.x, slot.z, 0, -1, colorHex, false, vType);
      }
    }

    // 2. Mobil & motor yang sedang bergerak keluar menuju gerbang lalu menghilang
    for (const car of state.departingCars) {
      const t = Math.max(0, Math.min(1, car.progress || 0));
      const ease = t * t; // ease-in halus saat melaju keluar
      const cx = car.fromX + (car.toX - car.fromX) * ease;
      const cz = car.fromZ + (car.toZ - car.fromZ) * ease;
      upsertVehicle(
        car.id,
        cx,
        cz,
        car.toX - car.fromX,
        car.toZ - car.fromZ,
        car.color,
        true,
        car.vehicleType || "car"
      );
    }

    for (const [id, mesh] of threeState.carMeshes.entries()) {
      if (!activeCarIds.has(id)) {
        threeState.carsGroup.remove(mesh);
        threeState.carMeshes.delete(id);
      }
    }
  }

  function monitorRenderPerformance(dt) {
    if (!threeState.initialized || threeState.qualityTier === "lite") return;
    const isMobileLike =
      window.innerWidth <= 900 ||
      ("ontouchstart" in window) ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
    if (!isMobileLike) return;

    threeState.perfAccumTime += dt;
    threeState.perfFrameCount += 1;
    if (threeState.perfAccumTime < RENDER.lowFpsWindowSec) return;

    const avgFps = threeState.perfFrameCount / threeState.perfAccumTime;
    threeState.perfAccumTime = 0;
    threeState.perfFrameCount = 0;

    if (avgFps >= RENDER.lowFpsThreshold) return;

    if (threeState.qualityTier === "hd") {
      threeState.qualityTier = "balanced";
      threeState.activeMaxPixelRatio = RENDER.fallbackPixelRatio;
      resizeCanvas();
    } else if (threeState.qualityTier === "balanced") {
      threeState.qualityTier = "lite";
      threeState.activeShadowMapSize = RENDER.fallbackShadowMapSize;
      if (threeState.dirLight && threeState.dirLight.shadow) {
        threeState.dirLight.shadow.mapSize.set(
          RENDER.fallbackShadowMapSize,
          RENDER.fallbackShadowMapSize
        );
        if (threeState.dirLight.shadow.map) {
          threeState.dirLight.shadow.map.dispose();
          threeState.dirLight.shadow.map = null;
        }
        threeState.dirLight.shadow.needsUpdate = true;
      }
    }
  }

  function updateWind3D() {
    const t = performance.now() * 0.001;
    const rainBoost =
      state.dailyEvent === "mountain_storm" ? 2.2 : state.weather === "rain" ? 1.55 : 1.0;
    const globalGust = (0.7 + 0.3 * Math.sin(t * 0.65)) * rainBoost;

    // 1. Goyangan kanopi 3 lapis pohon pinus hutan luar (InstancedMesh)
    const pf = threeState.pineForestWind;
    if (pf && pf.treeSpecs && pf.tierInsts) {
      const { treeSpecs, tierConfigs, tierInsts, dummy } = pf;
      const layerSwayAmp = [0.032, 0.056, 0.088];
      const layerShiftAmp = [0.014, 0.032, 0.055];

      for (let i = 0; i < treeSpecs.length; i++) {
        const tree = treeSpecs[i];
        const phase = tree.x * 0.36 + tree.z * 0.28;
        const primary = Math.sin(t * 1.45 + phase);
        const secondary = Math.sin(t * 2.75 + phase * 1.6) * 0.32;
        const windWave = (primary + secondary) * globalGust;
        const crossWave = Math.cos(t * 1.15 + phase * 0.85) * globalGust;

        for (let layer = 0; layer < tierInsts.length; layer++) {
          const sx = tree.scaleR;
          const sy = tree.scaleH;
          const tiltZ = windWave * layerSwayAmp[layer];
          const tiltX = crossWave * layerSwayAmp[layer] * 0.45;
          const shiftX = windWave * layerShiftAmp[layer] * sy;
          const shiftZ = crossWave * layerShiftAmp[layer] * 0.4 * sy;

          dummy.position.set(
            tree.x + shiftX,
            (tree.y || 0) + tierConfigs[layer].baseY * sy,
            tree.z + shiftZ
          );
          dummy.rotation.set(tiltX, tree.rotY + layer * 0.45, tiltZ);
          dummy.scale.set(sx, sy, sx);
          dummy.updateMatrix();
          tierInsts[layer].setMatrixAt(i, dummy.matrix);
        }
      }
      for (let layer = 0; layer < tierInsts.length; layer++) {
        tierInsts[layer].instanceMatrix.needsUpdate = true;
      }
    }

    // 2. Goyangan semak pakis hijau hutan luar (InstancedMesh)
    const fw = threeState.fernWind;
    if (fw && fw.fernPositions && fw.fernInst) {
      const { fernPositions, fernInst, dummy } = fw;
      for (let i = 0; i < fernPositions.length; i++) {
        const f = fernPositions[i];
        const phase = f.x * 0.55 + f.z * 0.45;
        const swayZ = Math.sin(t * 2.1 + phase) * 0.085 * globalGust;
        const swayX = Math.cos(t * 1.65 + phase) * 0.05 * globalGust;
        dummy.position.set(f.x, (f.y || 0) + 0.08 * f.s, f.z);
        dummy.rotation.set(swayX, f.ry, swayZ);
        dummy.scale.set(f.s * 1.15, f.s * 0.75, f.s * 1.15);
        dummy.updateMatrix();
        fernInst.setMatrixAt(i, dummy.matrix);
      }
      fernInst.instanceMatrix.needsUpdate = true;
    }
  }

  function updateFireflies3D(nightFactor) {
    if (!threeState.fireflyPoints || !threeState.fireflyMat || !threeState.fireflyData) return;
    const isClearNight = nightFactor > 0.25 && state.weather !== "rain";
    if (!isClearNight) {
      threeState.fireflyPoints.visible = false;
      return;
    }

    threeState.fireflyPoints.visible = true;
    const t = performance.now() * 0.001;
    const nightStrength = Math.min(1, (nightFactor - 0.25) / 0.45);
    threeState.fireflyMat.opacity = nightStrength * (0.62 + 0.3 * Math.sin(t * 2.4));

    const posAttr = threeState.fireflyPoints.geometry.getAttribute("position");
    const arr = posAttr.array;
    const data = threeState.fireflyData;
    for (let i = 0; i < data.length; i++) {
      const f = data[i];
      const p = t * f.speed + f.phase;
      arr[i * 3] = f.baseX + Math.sin(p * 0.9) * 0.45;
      arr[i * 3 + 1] = f.baseY + Math.sin(p * 1.6) * 0.25;
      arr[i * 3 + 2] = f.baseZ + Math.cos(p * 0.8) * 0.45;
    }
    posAttr.needsUpdate = true;
  }

  function updateSpecialEventEffects3D(dt, nightFactor) {
    const safeDt = Math.max(0.001, Math.min(0.05, dt || 0.016));
    const evId = state.dailyEvent || "normal";

    // 1. Kelopak Bunga Melayang (Festival Bunga & Pinus)
    if (threeState.petalPoints && threeState.petalData) {
      const showPetals = evId === "flower_fest";
      threeState.petalPoints.visible = showPetals;
      if (showPetals) {
        const posAttr = threeState.petalPoints.geometry.getAttribute("position");
        const arr = posAttr.array;
        const t = performance.now() * 0.001;
        for (let i = 0; i < threeState.petalData.length; i++) {
          const p = threeState.petalData[i];
          p.y -= p.speed * safeDt;
          p.x += Math.sin(t * 1.4 + p.phase) * 0.55 * safeDt + 0.35 * safeDt;
          p.z += Math.cos(t * 1.1 + p.phase) * 0.35 * safeDt;
          if (p.y < getTerrainElevation(p.x, p.z) + 0.1 || p.x > 16) {
            p.x = (Math.random() - 0.5) * 26;
            p.y = 6.5 + Math.random() * 3.5;
            p.z = (Math.random() - 0.5) * 26;
          }
          arr[i * 3] = p.x;
          arr[i * 3 + 1] = p.y;
          arr[i * 3 + 2] = p.z;
        }
        posAttr.needsUpdate = true;
      }
    }

    // 2. Bintang Jatuh / Hujan Meteor (saat sore & malam)
    if (threeState.meteorLines && threeState.meteorData) {
      const showMeteors = evId === "meteor_shower" && nightFactor > 0.15;
      threeState.meteorLines.visible = showMeteors;
      if (showMeteors) {
        const posAttr = threeState.meteorLines.geometry.getAttribute("position");
        const arr = posAttr.array;
        for (let i = 0; i < threeState.meteorData.length; i++) {
          const m = threeState.meteorData[i];
          if (m.cooldown > 0) {
            m.cooldown -= safeDt;
            const idx = i * 6;
            arr[idx] = arr[idx + 1] = arr[idx + 2] = 0;
            arr[idx + 3] = arr[idx + 4] = arr[idx + 5] = 0;
            continue;
          }
          m.x += m.vx * safeDt;
          m.y += m.vy * safeDt;
          m.z += m.vz * safeDt;
          if (m.y < 3.5 || m.x > 24) {
            m.x = -16 + Math.random() * 24;
            m.y = 14 + Math.random() * 8;
            m.z = -12 - Math.random() * 14;
            m.cooldown = 0.8 + Math.random() * 3.0;
          }
          const idx = i * 6;
          arr[idx] = m.x;
          arr[idx + 1] = m.y;
          arr[idx + 2] = m.z;
          arr[idx + 3] = m.x - m.vx * 0.24;
          arr[idx + 4] = m.y - m.vy * 0.24;
          arr[idx + 5] = m.z - m.vz * 0.24;
        }
        posAttr.needsUpdate = true;
      }
    }

    // 3. Kembang Api Tahun Baru (meledak warna-warni di atas pegunungan)
    if (threeState.fireworkPoints && threeState.fwBurstMeta && threeState.fwParticles) {
      const showFw = evId === "new_year_fest" && nightFactor > 0.12;
      threeState.fireworkPoints.visible = showFw;
      if (showFw) {
        const posAttr = threeState.fireworkPoints.geometry.getAttribute("position");
        const colAttr = threeState.fireworkPoints.geometry.getAttribute("color");
        const pArr = posAttr.array;
        const cArr = colAttr.array;
        const tmpCol = new THREE.Color();

        for (let b = 0; b < threeState.fwBurstMeta.length; b++) {
          const bm = threeState.fwBurstMeta[b];
          bm.age += safeDt;
          if (bm.age >= bm.life) {
            bm.age = 0;
            bm.cx = (Math.random() - 0.5) * 20;
            bm.cy = 8.5 + Math.random() * 4.5;
            bm.cz = -11 - Math.random() * 8;
            bm.colorHex = threeState.fwPalette[Math.floor(Math.random() * threeState.fwPalette.length)];
          }
        }

        for (let i = 0; i < threeState.fwParticles.length; i++) {
          const fp = threeState.fwParticles[i];
          const bm = threeState.fwBurstMeta[fp.burst];
          const t = bm.age;
          const fade = Math.max(0, 1 - t / bm.life);
          const drag = 1 - Math.exp(-t * 1.6);
          pArr[i * 3] = bm.cx + fp.vx * drag * 1.65;
          pArr[i * 3 + 1] = bm.cy + fp.vy * drag * 1.65 - 1.35 * t * t;
          pArr[i * 3 + 2] = bm.cz + fp.vz * drag * 1.65;
          tmpCol.setHex(bm.colorHex).multiplyScalar(fade);
          cArr[i * 3] = tmpCol.r;
          cArr[i * 3 + 1] = tmpCol.g;
          cArr[i * 3 + 2] = tmpCol.b;
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }
    }

    // 4. Kilatan Petir Badai Pegunungan Cikole
    if (evId === "mountain_storm") {
      if (threeState.stormLightningFlash > 0) {
        threeState.stormLightningFlash = Math.max(0, threeState.stormLightningFlash - safeDt * 4.5);
      } else {
        threeState.stormLightningCooldown -= safeDt;
        if (threeState.stormLightningCooldown <= 0) {
          threeState.stormLightningFlash = 1.0;
          threeState.stormLightningCooldown = 4.5 + Math.random() * 6.5;
        }
      }
    } else {
      threeState.stormLightningFlash = 0;
    }
  }

  function draw(dt) {
    if (!threeState.initialized) return;

    monitorRenderPerformance(dt);

    // Interpolasi zoom & pan kamera ortografis agar zoom in/out dan geser peta terasa halus
    if (threeState.camera) {
      const safeDt = Math.max(0.001, Math.min(0.05, dt || 0.016));
      const smoothAlpha = 1 - Math.exp(-14 * safeDt);
      let cameraMoved = false;

      if (Math.abs(threeState.camera.zoom - threeState.targetZoom) > 0.0005) {
        threeState.camera.zoom += (threeState.targetZoom - threeState.camera.zoom) * smoothAlpha;
        if (Math.abs(threeState.camera.zoom - threeState.targetZoom) <= 0.0005) {
          threeState.camera.zoom = threeState.targetZoom;
        }
        threeState.camera.updateProjectionMatrix();
        cameraMoved = true;
      }

      if (
        Math.abs(threeState.panX - threeState.targetPanX) > 0.0005 ||
        Math.abs(threeState.panZ - threeState.targetPanZ) > 0.0005
      ) {
        threeState.panX += (threeState.targetPanX - threeState.panX) * smoothAlpha;
        threeState.panZ += (threeState.targetPanZ - threeState.panZ) * smoothAlpha;
        if (Math.abs(threeState.panX - threeState.targetPanX) <= 0.0005) {
          threeState.panX = threeState.targetPanX;
        }
        if (Math.abs(threeState.panZ - threeState.targetPanZ) <= 0.0005) {
          threeState.panZ = threeState.targetPanZ;
        }
        threeState.camera.position.set(24 + threeState.panX, 24, 24 + threeState.panZ);
        threeState.camera.lookAt(threeState.panX, 0.5, threeState.panZ);
        threeState.camera.updateMatrixWorld();
        cameraMoved = true;
      }

      if (cameraMoved && state.pendingAction) {
        positionBuildConfirmPanel();
      }
    }

    const nightFactor = getNightFactor();

    updateAtmosphere3D(nightFactor);
    syncBuildings3D(nightFactor);
    syncCharacters3D(dt);
    syncCars3D(dt, nightFactor);
    updateHoverMesh3D();
    updateWind3D();
    updateFireflies3D(nightFactor);
    updateSpecialEventEffects3D(dt, nightFactor);
    updateRain3D(dt);
    updateFloatingTextDOM();

    threeState.renderer.render(threeState.scene, threeState.camera);
  }

  // =========================================================================
  // GAME LOOP UTAMA (requestAnimationFrame)
  // =========================================================================
  let lastFrameTime = performance.now();

  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    update(dt);
    draw(dt);

    requestAnimationFrame(gameLoop);
  }

  // =========================================================================
  // INPUT MOUSE, SENTUH, & KEYBOARD (RAYCASTING ISOMETRIK 3D)
  // =========================================================================
  function getCanvasNdcFromClientPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    // Hitung koordinat relatif terhadap posisi canvas & skala devicePixelRatio (backing store)
    const dprX = canvas.width > 0 ? canvas.width / rect.width : state.viewport.dpr || 1;
    const dprY = canvas.height > 0 ? canvas.height / rect.height : state.viewport.dpr || 1;
    const bufferW = canvas.width > 0 ? canvas.width : rect.width * dprX;
    const bufferH = canvas.height > 0 ? canvas.height : rect.height * dprY;

    const pixelX = (clientX - rect.left) * dprX;
    const pixelY = (clientY - rect.top) * dprY;

    return {
      x: (pixelX / bufferW) * 2 - 1,
      y: -(pixelY / bufferH) * 2 + 1,
    };
  }

  function getTileFromPoint(clientX, clientY) {
    if (!threeState.initialized || !threeState.camera) return null;
    const ndc = getCanvasNdcFromClientPoint(clientX, clientY);
    if (!ndc) return null;

    threeState.ndcPointer.set(ndc.x, ndc.y);
    threeState.raycaster.setFromCamera(threeState.ndcPointer, threeState.camera);

    // Raycasting langsung ke mesh sel grid 10x10 di dunia 3D
    if (threeState.gridTileMeshes.length > 0) {
      const hits = threeState.raycaster.intersectObjects(threeState.gridTileMeshes, false);
      if (hits.length > 0 && hits[0].object && hits[0].object.userData) {
        const { r, c } = hits[0].object.userData;
        if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
          return { r, c };
        }
      }
    }

    // Fallback ke bidang tanah agar celah tipis antar sel tetap mulus saat hover/klik/tap
    const hit = threeState.raycaster.ray.intersectPlane(
      threeState.groundPlane,
      threeState.rayHit
    );
    if (!hit) return null;

    const c = Math.floor(hit.x + GRID_SIZE / 2);
    const r = Math.floor(hit.z + GRID_SIZE / 2);
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    return { r, c };
  }

  function selectTool(toolName) {
    closeBuildConfirm();
    state.selectedTool = toolName;
    for (const btn of toolButtons) {
      btn.classList.toggle("active", Boolean(toolName) && btn.dataset.tool === toolName);
    }
    if (cancelPlantBtn) {
      const inPlantMode = isPlantType(toolName);
      cancelPlantBtn.classList.toggle("hidden", !inPlantMode);
    }
  }

  function setSpeed(speedVal) {
    state.speed = speedVal;
    for (const btn of speedButtons) {
      btn.classList.toggle("active", Number(btn.dataset.speed) === speedVal);
    }
  }

  function clampMapPan() {
    const maxPan = 11.5 + Math.max(0, threeState.targetZoom - 1) * 5.5;
    threeState.targetPanX = Math.max(-maxPan, Math.min(maxPan, threeState.targetPanX));
    threeState.targetPanZ = Math.max(-maxPan, Math.min(maxPan, threeState.targetPanZ));
  }

  function panMapByScreenDelta(dxPx, dyPx) {
    if (!threeState.camera) return;
    const rect = canvas.getBoundingClientRect();
    const viewW = Math.max(1, rect.width);
    const viewH = Math.max(1, rect.height);
    const zoom = Math.max(0.2, threeState.camera.zoom || 1);
    const frustumW = (threeState.camera.right - threeState.camera.left) / zoom;
    const frustumH = (threeState.camera.top - threeState.camera.bottom) / zoom;

    const worldDx = (dxPx / viewW) * frustumW;
    const worldDy = (dyPx / viewH) * frustumH;

    // Proyeksi isometrik kamera dari (16, 16, 16) ke (0, 0, 0):
    // Arah kanan layar di tanah XZ: (+0.7071, -0.7071)
    // Arah bawah layar di tanah XZ: (+0.7071, +0.7071) * faktor kemiringan ~1.22
    const invSqrt2 = Math.SQRT1_2;
    const pitchScale = 1.24;
    threeState.targetPanX += (-worldDx * invSqrt2 - worldDy * invSqrt2 * pitchScale);
    threeState.targetPanZ += (worldDx * invSqrt2 - worldDy * invSqrt2 * pitchScale);
    clampMapPan();
  }

  function setMapZoom(nextZoom) {
    const clamped = Math.max(threeState.minZoom, Math.min(threeState.maxZoom, nextZoom));
    threeState.targetZoom = clamped;
    clampMapPan();
    if (zoomResetBtn) {
      zoomResetBtn.textContent = `${Math.round(clamped * 100)}%`;
    }
  }

  function resetMapView() {
    setMapZoom(1);
    threeState.targetPanX = 0;
    threeState.targetPanZ = 0;
  }

  function zoomByFactor(factor) {
    setMapZoom(threeState.targetZoom * factor);
  }

  function setStaffPanelCollapsed(collapsed) {
    if (!staffPanelEl || !staffToggleBtn) return;
    staffPanelEl.classList.toggle("collapsed", collapsed);
    staffToggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    staffToggleBtn.setAttribute(
      "aria-label",
      collapsed ? "Buka panel staf" : "Perkecil panel staf"
    );
    staffToggleBtn.textContent = collapsed ? "+" : "−";
  }

  // Zoom peta dengan scroll mouse
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomByFactor(factor);
    },
    { passive: false }
  );

  // Cegah klik kanan membuka menu konteks agar klik kanan juga bisa menggeser peta
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // Cegah scroll halaman, pull-to-refresh, dan pinch/double-tap zoom browser saat menyentuh canvas
  canvas.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  canvas.addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  canvas.addEventListener(
    "touchend",
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  canvas.addEventListener("gesturestart", (e) => e.preventDefault());
  canvas.addEventListener("gesturechange", (e) => e.preventDefault());

  let activeTouchPointerId = null;
  const activeTouchPointers = new Map();
  let lastPinchDist = null;
  let isPinching = false;

  // State drag-to-pan (geser peta kiri/kanan/atas/bawah)
  const PAN_DRAG_THRESHOLD_PX = 8;
  let pointerDownClientX = 0;
  let pointerDownClientY = 0;
  let lastDragClientX = 0;
  let lastDragClientY = 0;
  let pointerDownButton = 0;
  let pointerDownType = "mouse";
  let didPanDrag = false;

  function getPinchDistance() {
    if (activeTouchPointers.size < 2) return null;
    const pts = Array.from(activeTouchPointers.values());
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") {
      if (activeTouchPointers.has(e.pointerId)) {
        activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activeTouchPointers.size >= 2) {
        const dist = getPinchDistance();
        if (dist && lastPinchDist && lastPinchDist > 5) {
          zoomByFactor(dist / lastPinchDist);
        }
        lastPinchDist = dist;
        isPinching = true;
        didPanDrag = true;
        state.isPointerDown = false;
        return;
      }
      if (isPinching) return;
      if (activeTouchPointerId !== null && e.pointerId !== activeTouchPointerId) {
        return;
      }
    }

    state.mouseX = e.clientX;
    state.mouseY = e.clientY;

    if (state.isPointerDown) {
      const totalMoved = Math.hypot(
        e.clientX - pointerDownClientX,
        e.clientY - pointerDownClientY
      );
      if (!didPanDrag && totalMoved >= PAN_DRAG_THRESHOLD_PX) {
        didPanDrag = true;
        tileTooltipEl.classList.add("hidden");
        canvas.style.cursor = "grabbing";
      }
      if (didPanDrag) {
        const dx = e.clientX - lastDragClientX;
        const dy = e.clientY - lastDragClientY;
        lastDragClientX = e.clientX;
        lastDragClientY = e.clientY;
        panMapByScreenDelta(dx, dy);
        return;
      }
    }

    state.hoveredTile = getTileFromPoint(e.clientX, e.clientY);
    if (e.pointerType !== "touch") {
      updateTooltip();
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    if (e.pointerType === "touch") {
      e.preventDefault();
      activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchPointers.size >= 2) {
        // Mulai pinch-to-zoom 2 jari: hentikan klik sel
        isPinching = true;
        didPanDrag = true;
        lastPinchDist = getPinchDistance();
        state.isPointerDown = false;
        return;
      }
      if (!e.isPrimary) return;
      activeTouchPointerId = e.pointerId;
    }

    state.isPointerDown = true;
    pointerDownClientX = e.clientX;
    pointerDownClientY = e.clientY;
    lastDragClientX = e.clientX;
    lastDragClientY = e.clientY;
    pointerDownButton = e.button;
    pointerDownType = e.pointerType;
    didPanDrag = false;

    state.mouseX = e.clientX;
    state.mouseY = e.clientY;
    state.hoveredTile = getTileFromPoint(e.clientX, e.clientY);
  });

  function clearTouchPointer(e) {
    const wasPointerDown = state.isPointerDown;
    const wasPanDrag = didPanDrag;
    const wasLeftOrTouch = pointerDownType === "touch" || pointerDownButton === 0;

    if (e.pointerType === "touch") {
      activeTouchPointers.delete(e.pointerId);
      if (activeTouchPointers.size < 2) {
        lastPinchDist = null;
      }
      if (activeTouchPointers.size === 0) {
        isPinching = false;
        activeTouchPointerId = null;
      } else if (e.pointerId === activeTouchPointerId) {
        activeTouchPointerId = null;
      }
    }

    state.isPointerDown = false;
    didPanDrag = false;
    canvas.style.cursor = "";

    // Jika bukan drag geser peta (tap/klik cepat), jalankan interaksi sel grid
    if (wasPointerDown && !wasPanDrag && wasLeftOrTouch && e.type === "pointerup") {
      state.mouseX = e.clientX;
      state.mouseY = e.clientY;
      const tile = getTileFromPoint(e.clientX, e.clientY);
      state.hoveredTile = tile;

      if (state.pendingAction) {
        closeBuildConfirm();
        return;
      }

      if (tile) {
        interactWithTile(tile.r, tile.c);
        if (!state.pendingAction && state.grid[tile.r][tile.c]) {
          updateTooltip();
        } else {
          tileTooltipEl.classList.add("hidden");
        }
      } else if (e.pointerType === "touch") {
        tileTooltipEl.classList.add("hidden");
      }
    }
  }

  window.addEventListener("pointerup", clearTouchPointer);
  window.addEventListener("pointercancel", clearTouchPointer);

  canvas.addEventListener("pointerleave", () => {
    state.hoveredTile = null;
    tileTooltipEl.classList.add("hidden");
  });

  // Fallback sentuh jika browser lama tidak mendukung PointerEvent
  if (!window.PointerEvent) {
    canvas.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const tile = getTileFromPoint(touch.clientX, touch.clientY);
        state.hoveredTile = tile;
        if (state.pendingAction) {
          closeBuildConfirm();
          return;
        }
        if (tile) {
          interactWithTile(tile.r, tile.c);
        }
      },
      { passive: false }
    );
  }

  if (confirmBuildBtn) {
    confirmBuildBtn.addEventListener("click", () => {
      if (!state.pendingAction) return;
      const { mode, r, c, tool } = state.pendingAction;
      closeBuildConfirm();
      if (mode === "upgrade") {
        executeUpgradeCabin(r, c);
      } else {
        executeBuildAction(r, c, tool);
      }
    });
  }

  if (cancelBuildBtn) {
    cancelBuildBtn.addEventListener("click", () => {
      closeBuildConfirm();
    });
  }

  for (const btn of toolButtons) {
    btn.addEventListener("click", () => {
      const tool = btn.dataset.tool;
      // Klik item tanaman lagi untuk keluar dari mode tanam
      if (isPlantType(tool) && state.selectedTool === tool) {
        selectTool(null);
        showToast("Keluar dari mode tanam.");
        return;
      }
      selectTool(tool);
    });
  }

  if (cancelPlantBtn) {
    cancelPlantBtn.addEventListener("click", () => {
      selectTool(null);
      showToast("Keluar dari mode tanam.");
    });
  }

  for (const btn of speedButtons) {
    btn.addEventListener("click", () => setSpeed(Number(btn.dataset.speed)));
  }

  if (staffToggleBtn && staffPanelEl) {
    staffToggleBtn.addEventListener("click", () => {
      setStaffPanelCollapsed(!staffPanelEl.classList.contains("collapsed"));
    });
  }

  if (zoomInBtn) {
    zoomInBtn.addEventListener("click", () => zoomByFactor(1.2));
  }
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener("click", () => zoomByFactor(1 / 1.2));
  }
  if (zoomResetBtn) {
    zoomResetBtn.addEventListener("click", () => resetMapView());
  }

  nextDayBtn.addEventListener("click", () => {
    completeDay();
  });

  newGameBtn.addEventListener("click", () => {
    restartGame();
  });

  loadGameBtn.addEventListener("click", () => {
    loadProgress();
  });

  if (saveGameBtn) {
    saveGameBtn.addEventListener("click", () => {
      if (saveProgress()) {
        showToast("Tersimpan");
      } else {
        showToast("Gagal menyimpan ke localStorage.", true);
      }
    });
  }

  if (loadInfoBtn) {
    loadInfoBtn.addEventListener("click", () => {
      loadProgress();
    });
  }

  for (const btn of hireRoleButtons) {
    btn.addEventListener("click", () => {
      hireStaff(btn.dataset.hireRole);
    });
  }

  if (continueGameBtn) {
    continueGameBtn.addEventListener("click", () => {
      continueAfterGoal();
    });
  }

  restartGameBtn.addEventListener("click", () => {
    restartGame();
  });

  if (eventBadgeEl) {
    eventBadgeEl.style.cursor = "pointer";
    eventBadgeEl.addEventListener("click", () => {
      const ev = getCurrentDailyEvent();
      if (ev && ev.id !== "normal") {
        showToast(`${ev.shortBadge} ${ev.label}: ${ev.desc}`);
      }
    });
  }
  if (musicToggleBtn) {
    musicToggleBtn.addEventListener("click", () => toggleMusicMute());
  }
  if (audioToggleBtn) {
    audioToggleBtn.addEventListener("click", () => toggleAudioMute());
  }

  if (photoModeBtn) {
    photoModeBtn.addEventListener("click", () => setPhotoMode(true));
  }

  if (exitPhotoModeBtn) {
    exitPhotoModeBtn.addEventListener("click", () => setPhotoMode(false));
  }

  // Aktifkan Web Audio pada interaksi pertama pemain agar patuh aturan autoplay browser
  const unlockAudioOnce = () => {
    if (!audioState.muted) {
      ensureAudioContext();
      updateAudioAmbience();
    }
    window.removeEventListener("pointerdown", unlockAudioOnce);
  };
  window.addEventListener("pointerdown", unlockAudioOnce, { passive: true });
  updateAudioButtonUI();

  window.addEventListener("keydown", (e) => {
    if (e.key === "1") selectTool("bobocabin");
    else if (e.key === "2") selectTool("campfire");
    else if (e.key === "3") selectTool("bbq");
    else if (e.key === "4") selectTool("path");
    else if (e.key === "5" || e.key === "Backspace") selectTool("demolish");
    else if (e.key === "p" || e.key === "P") {
      setPhotoMode(!document.body.classList.contains("photo-mode"));
    }
    else if (e.key === "Escape") {
      if (document.body.classList.contains("photo-mode")) {
        setPhotoMode(false);
      } else if (state.pendingAction) {
        closeBuildConfirm();
      } else if (isPlantType(state.selectedTool)) {
        selectTool(null);
        showToast("Keluar dari mode tanam.");
      }
    }
    else if (e.key === "+" || e.key === "=") zoomByFactor(1.2);
    else if (e.key === "-" || e.key === "_") zoomByFactor(1 / 1.2);
    else if (e.key === "0") resetMapView();
    else if (e.key === "ArrowLeft") panMapByScreenDelta(90, 0);
    else if (e.key === "ArrowRight") panMapByScreenDelta(-90, 0);
    else if (e.key === "ArrowUp") panMapByScreenDelta(0, 90);
    else if (e.key === "ArrowDown") panMapByScreenDelta(0, -90);
    else if (e.code === "Space") {
      e.preventDefault();
      setSpeed(state.speed === 0 ? 1 : 0);
    }
  });

  const handleViewportResize = () => {
    resizeCanvas();
    if (state.pendingAction) {
      positionBuildConfirmPanel();
    }
  };
  window.addEventListener("resize", handleViewportResize);
  window.addEventListener("orientationchange", () => setTimeout(handleViewportResize, 80));
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", handleViewportResize);
  }

  function syncEconomyUI() {
    if (goalBadgeEl) {
      goalBadgeEl.textContent = `Target ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")}`;
    }

    const toolMetaMap = {
      bobocabin: `Biaya ${ECONOMY.cabin.cost} · +${ECONOMY.cabin.guestPayment}/tamu`,
      campfire: `Biaya ${ECONOMY.facilities.campfire.cost} · +${ECONOMY.facilities.campfire.bonusPerHour}/jam`,
      bbq: `Biaya ${ECONOMY.facilities.bbq.cost} · +${ECONOMY.facilities.bbq.bonusPerHour}/jam`,
      path: `Biaya ${ECONOMY.facilities.path.cost} · +${ECONOMY.facilities.path.bonusPerHour}/jam`,
      reception_kitchen: `Biaya ${ECONOMY.facilities.reception_kitchen.cost} · Lobi + Dapur`,
      housekeeping_room: `Biaya ${ECONOMY.facilities.housekeeping_room.cost} · Untuk HK`,
      technician_room: `Biaya ${ECONOMY.facilities.technician_room.cost} · Untuk Teknisi`,
      kitchen: `Biaya ${ECONOMY.facilities.kitchen.cost} · +${ECONOMY.facilities.kitchen.bonusPerHour}/jam`,
      reception: `Biaya ${ECONOMY.facilities.reception.cost} · Check-in cepat`,
      toilet: `Biaya ${ECONOMY.facilities.toilet.cost} · +${ECONOMY.facilities.toilet.bonusPerHour}/jam`,
      playground: `Biaya ${ECONOMY.facilities.playground.cost} · +${ECONOMY.facilities.playground.bonusPerHour}/jam`,
      pine: `Biaya ${ECONOMY.plants.pine.cost} · +${ECONOMY.plants.pine.bonusPerCabin}/hr`,
      flower: `Biaya ${ECONOMY.plants.flower.cost} · +${ECONOMY.plants.flower.bonusPerCabin}/tamu`,
    };
    for (const btn of toolButtons) {
      const toolId = btn.dataset.tool;
      const metaEl = btn.querySelector(".tool-meta");
      if (metaEl && toolMetaMap[toolId]) {
        metaEl.textContent = toolMetaMap[toolId];
      }
      if (BUILDINGS[toolId] && BUILDINGS[toolId].description) {
        btn.title = BUILDINGS[toolId].description;
      }
    }

    updateHireButtonsState();
  }

  // =========================================================================
  // MULAI GAME
  // =========================================================================
  const landingOverlayEl = document.getElementById("landingOverlay");
  const landingPlayBtn = document.getElementById("landingPlayBtn");
  const landingContinueBtn = document.getElementById("landingContinueBtn");

  function enterGameFromLanding() {
    document.body.classList.remove("in-landing");
    if (landingOverlayEl) {
      landingOverlayEl.classList.add("is-hidden");
    }
    setSpeed(1);
    resizeCanvas();
  }

  if (landingPlayBtn) {
    landingPlayBtn.addEventListener("click", () => {
      enterGameFromLanding();
      showToast(
        `Selamat datang di Bobocabin Cikole 3D! Capai profit total ${WIN_TOTAL_PROFIT.toLocaleString("id-ID")}.`
      );
    });
  }

  if (landingContinueBtn) {
    landingContinueBtn.addEventListener("click", () => {
      loadProgress();
      enterGameFromLanding();
    });
  }

  if (upgradeParkingBtn) {
    upgradeParkingBtn.addEventListener("click", () => {
      upgradeParkingSlots();
    });
  }

  // =========================================================================
  // FASE 3 & PERBAIKAN MISI/ULASAN: MODALS, LEADERBOARD, TEMAN & 3D VISIT MODE
  // =========================================================================
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function openMissionsModal() {
    if (!missionsReviewsModalEl) return;
    updateResortExtrasUI();
    missionsReviewsModalEl.classList.remove("hidden");
  }

  function closeMissionsModal() {
    if (!missionsReviewsModalEl) return;
    missionsReviewsModalEl.classList.add("hidden");
  }

  if (openMissionsBtn) {
    openMissionsBtn.addEventListener("click", openMissionsModal);
  }
  if (closeMissionsModalBtn) {
    closeMissionsModalBtn.addEventListener("click", closeMissionsModal);
  }
  if (missionsReviewsModalEl) {
    missionsReviewsModalEl.addEventListener("click", (e) => {
      if (e.target === missionsReviewsModalEl) closeMissionsModal();
    });
  }

  let activeSocialTab = "leaderboard";

  function setSocialTab(tabName) {
    activeSocialTab = tabName;
    document.querySelectorAll(".social-tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.socialTab === tabName);
    });
    const panels = {
      leaderboard: document.getElementById("socialPanelLeaderboard"),
      friends: document.getElementById("socialPanelFriends"),
      cloud: document.getElementById("socialPanelCloud"),
    };
    Object.entries(panels).forEach(([k, el]) => {
      if (el) el.classList.toggle("hidden", k !== tabName);
    });
    if (tabName === "leaderboard") refreshLeaderboardUI();
    if (tabName === "friends") refreshFriendsUI();
    if (tabName === "cloud") refreshCloudStatusUI();
  }

  function refreshCloudStatusUI() {
    const authApi = window.BobocabinAuth;
    const user = authApi && typeof authApi.getUser === "function" ? authApi.getUser() : null;
    const code = authApi && typeof authApi.getFriendCode === "function" ? authApi.getFriendCode() : "";

    if (socialAuthHintEl) {
      socialAuthHintEl.textContent = user
        ? `Masuk sebagai ${user.displayName || user.email} · Kode: ${code}`
        : "Login Gmail untuk simpan cloud, masuk leaderboard, & tambah teman.";
    }
    if (myFriendCodeValueEl) {
      myFriendCodeValueEl.textContent = user ? code : "Login Gmail dulu";
    }
    if (copyFriendCodeBtn) {
      copyFriendCodeBtn.disabled = !user || !code;
    }
    if (cloudStatusTitleEl && cloudStatusDescEl) {
      if (user) {
        cloudStatusTitleEl.textContent = `Terhubung Cloud (${user.displayName || user.email})`;
        cloudStatusDescEl.textContent =
          "Progres resort tersimpan otomatis ke Cloud saat Save atau ganti hari, dan profil resort tampil di Leaderboard.";
      } else {
        cloudStatusTitleEl.textContent = "Mode Tamu (Lokal Saja)";
        cloudStatusDescEl.textContent =
          "Masuk dengan Gmail di pojok kiri atas agar progres tersimpan ke Cloud dan bisa dilanjutkan di perangkat lain.";
      }
    }
    if (cloudSyncNowBtn) cloudSyncNowBtn.disabled = !user || Boolean(state.isVisiting);
    if (cloudRestoreBtn) cloudRestoreBtn.disabled = !user || Boolean(state.isVisiting);
  }

  async function refreshLeaderboardUI() {
    if (!leaderboardListEl) return;
    const authApi = window.BobocabinAuth;
    if (!authApi || typeof authApi.fetchLeaderboard !== "function") {
      leaderboardListEl.innerHTML = '<li class="extras-empty">Leaderboard belum siap.</li>';
      return;
    }
    leaderboardListEl.innerHTML = '<li class="extras-empty">Memuat peringkat...</li>';
    const rows = await authApi.fetchLeaderboard(20);
    if (!rows || rows.length === 0) {
      leaderboardListEl.innerHTML =
        '<li class="extras-empty">Belum ada resort di leaderboard. Login Gmail & klik Save untuk jadi yang pertama!</li>';
      return;
    }
    const me = authApi.getUser();
    const myUid = me ? me.uid : null;
    leaderboardListEl.innerHTML = rows
      .map((item, idx) => {
        const rank = idx + 1;
        const isMe = myUid && item.ownerId === myUid;
        const rankClass = rank <= 3 ? `top-${rank}` : "";
        const profitStr = (Number(item.profit) || 0).toLocaleString("id-ID");
        const ratingStr = (Number(item.rating) || 4.2).toFixed(1);
        const dayStr = Number(item.day) || 1;
        const nameSafe = escapeHtml(item.displayName || "Pengelola");
        const uidSafe = escapeHtml(item.ownerId || item.id);
        return `<li class="social-row ${isMe ? "is-me" : ""}">
          <div class="social-row-main">
            <span class="rank-pill ${rankClass}">#${rank}</span>
            <div class="social-user-info">
              <span class="social-user-name">${nameSafe}${isMe ? " (Kamu)" : ""}</span>
              <span class="social-user-stats">Profit +${profitStr} · ★ ${ratingStr} · Hari ${dayStr}</span>
            </div>
          </div>
          <div class="social-row-actions">
            ${
              isMe
                ? ""
                : `<button class="visit-resort-btn" type="button" data-visit-uid="${uidSafe}">🏡 Visit</button>`
            }
          </div>
        </li>`;
      })
      .join("");
  }

  async function refreshFriendsUI() {
    refreshCloudStatusUI();
    if (!friendsListEl) return;
    const authApi = window.BobocabinAuth;
    const user = authApi && typeof authApi.getUser === "function" ? authApi.getUser() : null;
    if (!user) {
      friendsListEl.innerHTML =
        '<li class="extras-empty">Login Gmail dulu untuk menambah teman &amp; mengunjungi resort mereka.</li>';
      return;
    }
    friendsListEl.innerHTML = '<li class="extras-empty">Memuat daftar teman...</li>';
    const friends = await authApi.fetchFriends();
    if (!friends || friends.length === 0) {
      friendsListEl.innerHTML =
        '<li class="extras-empty">Belum ada teman. Bagikan Kode Teman kamu atau masukkan kode teman di atas!</li>';
      return;
    }
    friendsListEl.innerHTML = friends
      .map((f) => {
        const nameSafe = escapeHtml(f.displayName || "Teman");
        const codeSafe = escapeHtml(f.friendCode || "");
        const uidSafe = escapeHtml(f.friendUid || f.id);
        const statsText = f.hasResort
          ? `Profit +${(Number(f.profit) || 0).toLocaleString("id-ID")} · ★ ${(Number(f.rating) || 4.2).toFixed(1)} · Hari ${Number(f.day) || 1}`
          : `${codeSafe} · Belum unggah resort`;
        return `<li class="social-row">
          <div class="social-row-main">
            <div class="social-user-info">
              <span class="social-user-name">${nameSafe}</span>
              <span class="social-user-stats">${statsText}</span>
            </div>
          </div>
          <div class="social-row-actions">
            ${
              f.hasResort
                ? `<button class="visit-resort-btn" type="button" data-visit-uid="${uidSafe}">🏡 Visit</button>`
                : ""
            }
            <button class="remove-friend-btn" type="button" data-remove-uid="${uidSafe}" title="Hapus teman">✕</button>
          </div>
        </li>`;
      })
      .join("");
  }

  function openSocialModal(initialTab = "leaderboard") {
    if (!socialModalEl) return;
    refreshCloudStatusUI();
    socialModalEl.classList.remove("hidden");
    setSocialTab(initialTab);
  }

  function closeSocialModal() {
    if (!socialModalEl) return;
    socialModalEl.classList.add("hidden");
  }

  // 3D Visit Mode: simpan resort sendiri di memori, muat resort teman read-only
  function enterVisitMode(resortData) {
    if (
      !resortData ||
      !Array.isArray(resortData.grid) ||
      resortData.grid.length < 4 ||
      resortData.grid.length > GRID_SIZE
    ) {
      showToast("Data resort teman belum tersedia untuk dikunjungi.", true);
      return;
    }
    if (!state.isVisiting) {
      state.visitBackup = buildSavePayload();
      state.visitPrevSpeed = state.speed || 1;
    }
    closeSocialModal();
    closeMissionsModal();
    closeBuildConfirm();

    state.isVisiting = true;
    setSpeed(0);

    const syntheticPayload = {
      version: 1,
      balance: resortData.balance || 0,
      day: resortData.day || 1,
      dayProgress: 0.35,
      weather: resortData.weather === "rain" ? "rain" : "sunny",
      dailyEvent: "normal",
      parkingSlots: resortData.parkingSlots || ECONOMY.parking.slots,
      rating: resortData.rating || 4.2,
      ratingCount: 5,
      reviews: [],
      dailyMissions: [],
      profit: resortData.profit || 0,
      dayIncome: 0,
      dayProfit: 0,
      gameStatus: "playing",
      goalReached: false,
      lastDaySummary: null,
      grid: resortData.grid,
      staff: [],
      guests: [],
    };
    applySavePayload(syntheticPayload, { silent: true });

    document.body.classList.add("visit-mode");
    if (visitModeTitleEl) {
      visitModeTitleEl.textContent = `🏡 Mengunjungi Resort ${resortData.displayName || "Teman"}`;
    }
    if (visitModeMetaEl) {
      const ratingStr = (Number(resortData.rating) || 4.2).toFixed(1);
      const profitStr = (Number(resortData.profit) || 0).toLocaleString("id-ID");
      visitModeMetaEl.textContent = `★ ${ratingStr} · Hari ${resortData.day || 1} · Profit +${profitStr} · Mode Lihat Saja`;
    }
    if (visitModeBannerEl) {
      visitModeBannerEl.classList.remove("hidden");
    }
    showToast(`Selamat datang di resort ${resortData.displayName || "teman"}! Geser & zoom untuk berkeliling.`);
  }

  function exitVisitMode() {
    if (!state.isVisiting) return;
    state.isVisiting = false;
    document.body.classList.remove("visit-mode");
    if (visitModeBannerEl) {
      visitModeBannerEl.classList.add("hidden");
    }
    if (state.visitBackup) {
      applySavePayload(state.visitBackup, { silent: true });
      state.visitBackup = null;
    }
    setSpeed(state.visitPrevSpeed || 1);
    showToast("Kembali ke resort kamu sendiri.");
  }

  async function handleVisitByUid(uid) {
    const authApi = window.BobocabinAuth;
    if (!authApi || typeof authApi.fetchFriendResort !== "function") return;
    showToast("Memuat resort 3D...");
    const data = await authApi.fetchFriendResort(uid);
    if (!data) {
      showToast("Resort belum dipublikasikan atau gagal dimuat.", true);
      return;
    }
    enterVisitMode(data);
  }

  if (openSocialBtn) {
    openSocialBtn.addEventListener("click", () => openSocialModal("leaderboard"));
  }
  if (closeSocialModalBtn) {
    closeSocialModalBtn.addEventListener("click", closeSocialModal);
  }
  if (socialModalEl) {
    socialModalEl.addEventListener("click", (e) => {
      if (e.target === socialModalEl) closeSocialModal();
    });
  }
  document.querySelectorAll(".social-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setSocialTab(btn.dataset.socialTab || "leaderboard");
    });
  });
  if (refreshLeaderboardBtn) {
    refreshLeaderboardBtn.addEventListener("click", refreshLeaderboardUI);
  }
  if (copyFriendCodeBtn) {
    copyFriendCodeBtn.addEventListener("click", async () => {
      const code = window.BobocabinAuth ? window.BobocabinAuth.getFriendCode() : "";
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        showToast(`Kode teman ${code} disalin!`);
      } catch {
        showToast(`Kode teman kamu: ${code}`);
      }
    });
  }
  if (addFriendFormEl && addFriendInputEl) {
    addFriendFormEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const authApi = window.BobocabinAuth;
      if (!authApi || typeof authApi.addFriendByCode !== "function") return;
      const code = addFriendInputEl.value.trim();
      if (!code) return;
      const res = await authApi.addFriendByCode(code);
      showToast(res.message, !res.ok);
      if (res.ok) {
        addFriendInputEl.value = "";
        refreshFriendsUI();
      }
    });
  }
  if (leaderboardListEl) {
    leaderboardListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-visit-uid]");
      if (btn) handleVisitByUid(btn.dataset.visitUid);
    });
  }
  if (friendsListEl) {
    friendsListEl.addEventListener("click", async (e) => {
      const visitBtn = e.target.closest("[data-visit-uid]");
      if (visitBtn) {
        handleVisitByUid(visitBtn.dataset.visitUid);
        return;
      }
      const removeBtn = e.target.closest("[data-remove-uid]");
      if (removeBtn && window.BobocabinAuth) {
        const ok = await window.BobocabinAuth.removeFriend(removeBtn.dataset.removeUid);
        if (ok) {
          showToast("Teman dihapus dari daftar.");
          refreshFriendsUI();
        }
      }
    });
  }
  if (cloudSyncNowBtn) {
    cloudSyncNowBtn.addEventListener("click", async () => {
      const authApi = window.BobocabinAuth;
      if (!authApi || !authApi.getUser()) {
        showToast("Login Gmail terlebih dahulu.", true);
        return;
      }
      const payload = buildSavePayload();
      const ok = await authApi.saveCloud(payload);
      showToast(
        ok ? "Tersimpan ke Cloud & diperbarui di Leaderboard!" : "Gagal menyimpan ke Cloud.",
        !ok
      );
      if (ok && activeSocialTab === "leaderboard") refreshLeaderboardUI();
    });
  }
  if (cloudRestoreBtn) {
    cloudRestoreBtn.addEventListener("click", async () => {
      const authApi = window.BobocabinAuth;
      if (!authApi || !authApi.getUser()) {
        showToast("Login Gmail terlebih dahulu.", true);
        return;
      }
      showToast("Mengambil progres dari Cloud...");
      const cloudData = await authApi.loadCloud();
      if (!cloudData) {
        showToast("Belum ada progres tersimpan di Cloud.", true);
        return;
      }
      const ok = applySavePayload(cloudData, {
        toastMessage: `Progres Cloud Hari ${cloudData.day || 1} berhasil dimuat!`,
      });
      if (ok) {
        try {
          window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(cloudData));
        } catch {
          // Abaikan
        }
        closeSocialModal();
      }
    });
  }
  if (exitVisitBtn) {
    exitVisitBtn.addEventListener("click", exitVisitMode);
  }

  window.addEventListener("bobocabin:auth-changed", () => {
    refreshCloudStatusUI();
    if (socialModalEl && !socialModalEl.classList.contains("hidden")) {
      if (activeSocialTab === "friends") refreshFriendsUI();
      if (activeSocialTab === "leaderboard") refreshLeaderboardUI();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (missionsReviewsModalEl && !missionsReviewsModalEl.classList.contains("hidden")) {
        closeMissionsModal();
      } else if (socialModalEl && !socialModalEl.classList.contains("hidden")) {
        closeSocialModal();
      }
    }
  });

  const hudLeftStackEl = document.getElementById("hudLeftStack");
  const hudToggleBtn = document.getElementById("hudToggleBtn");

  function setHudCollapsed(collapsed) {
    if (!hudLeftStackEl || !hudToggleBtn) return;
    hudLeftStackEl.classList.toggle("collapsed", collapsed);
    hudToggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    hudToggleBtn.textContent = collapsed ? "+" : "−";
    hudToggleBtn.title = collapsed ? "Buka panel status lengkap" : "Perkecil panel status";
  }

  if (hudToggleBtn && hudLeftStackEl) {
    hudToggleBtn.addEventListener("click", () => {
      setHudCollapsed(!hudLeftStackEl.classList.contains("collapsed"));
    });
  }

  state.dailyMissions = generateDailyMissions(1);
  syncEconomyUI();
  initGrid();
  initThreeScene();
  rebuildParkingLot3D();
  resizeCanvas();
  setStaffPanelCollapsed(window.innerWidth <= 720);
  setHudCollapsed(window.innerHeight <= 500);
  setMapZoom(1);
  if (landingOverlayEl && !landingOverlayEl.classList.contains("is-hidden")) {
    setSpeed(0);
  }
  updateHUD();
  updateStaffPanel();
  updateDailySummaryCard();
  updateResortExtrasUI();
  updateSaveButtons();
  refreshCloudStatusUI();
  requestAnimationFrame(gameLoop);
})();
