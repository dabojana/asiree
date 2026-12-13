export type CityKey =
  | 'أبها'
  | 'رجال ألمع'
  | 'بلحمر'
  | 'بلسمر'
  | 'النماص'
  | 'تنومة';

export type PropertyCategory =
  | 'فيلا جبلية'
  | 'فيلا حديثة'
  | 'شاليه ومنتجع'
  | 'مجمع تجاري'
  | 'أرض استثمارية'
  | 'مزرعة ريفية';

export interface Property {
  id: string;
  title: string;
  city: CityKey;
  district: string;
  category: PropertyCategory;
  priceSar: number;
  areaSqm: number;
  builtAreaSqm: number;
  pricePerSqm: number;
  mojDistrictAvgPerSqm: number;
  bedrooms: number;
  bathrooms: number;
  elevationMeters: number;
  summerAvgTempC: number;
  fogDaysPerYear: number;
  expectedAnnualYieldPct: number;
  airportDistanceKm: number;
  viewDirection:
    | 'غربي (إطلالة تهامة والضباب)'
    | 'جنوبي غربي (مدرجات السروات)'
    | 'شمالي (غابات العرعر)'
    | 'شرقي (إطلالة المدينة)';
  deedType: 'صك إلكتروني محدث';
  falLicenseNo: string;
  adLicenseNo: string;
  coordinates: { lat: number; lng: number };
  imageUrl?: string;
  blueprintCode: string;
  highlights: string[];
  description: string;
  featured?: boolean;
  listedDaysAgo: number;
}

export interface CityHeatPoint {
  id: string;
  city: CityKey;
  district: string;
  lat: number;
  lng: number;
  avgPricePerSqm: number;
  dealsLast30Days: number;
  quarterlyGrowthPct: number;
  elevationMeters: number;
  tourismYieldIndex: number; // 0-100
  radiusMeters: number;
}

export interface MojDealRecord {
  deedRef: string;
  city: CityKey;
  district: string;
  category: 'سكني' | 'تجاري' | 'زراعي';
  areaSqm: number;
  totalPriceSar: number;
  pricePerSqm: number;
  varianceVsAvgPct: number;
  executedAt: string;
}

export interface MonthlyPricePoint {
  month: string;
  أبها: number;
  'رجال ألمع': number;
  بلحمر: number;
  بلسمر: number;
  النماص: number;
  تنومة: number;
}

export const CITY_COORDS: Record<
  'الكل' | CityKey,
  { lat: number; lng: number; zoom: number; elevationRange: string; summerTemp: string }
> = {
  الكل: { lat: 18.68, lng: 42.31, zoom: 9, elevationRange: '1,250 — 2,650 م', summerTemp: '20° — 28° م' },
  أبها: { lat: 18.2164, lng: 42.5053, zoom: 12, elevationRange: '2,200 — 2,350 م', summerTemp: '23.5° م' },
  'رجال ألمع': { lat: 18.2111, lng: 42.2722, zoom: 12, elevationRange: '1,150 — 1,850 م', summerTemp: '28° م' },
  بلحمر: { lat: 18.6042, lng: 42.3458, zoom: 13, elevationRange: '2,320 — 2,520 م', summerTemp: '21.5° م' },
  بلسمر: { lat: 18.7867, lng: 42.2489, zoom: 13, elevationRange: '2,380 — 2,600 م', summerTemp: '21° م' },
  النماص: { lat: 19.1206, lng: 42.1306, zoom: 13, elevationRange: '2,450 — 2,650 م', summerTemp: '20.5° م' },
  تنومة: { lat: 18.9203, lng: 42.1642, zoom: 13, elevationRange: '2,250 — 2,420 م', summerTemp: '22° م' },
};

export const PROPERTIES: Property[] = [
  {
    id: 'asr-nms-01',
    title: 'قصر مطل السروات الحجري — النماص',
    city: 'النماص',
    district: 'حي الخشرم (مطل جبل مرير)',
    category: 'فيلا جبلية',
    priceSar: 3450000,
    areaSqm: 780,
    builtAreaSqm: 540,
    pricePerSqm: 4423,
    mojDistrictAvgPerSqm: 4680,
    bedrooms: 6,
    bathrooms: 7,
    elevationMeters: 2540,
    summerAvgTempC: 20.5,
    fogDaysPerYear: 165,
    expectedAnnualYieldPct: 9.4,
    airportDistanceKm: 138,
    viewDirection: 'غربي (إطلالة تهامة والضباب)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200481920',
    coordinates: { lat: 19.1248, lng: 42.1264 },
    imageUrl: '/src/assets/images/prop_namas_palace_1796470397167.jpg',
    blueprintCode: 'NMS-2540-A',
    highlights: [
      'واجهات حجر بازلتي وجيري عسيري مع زجاج مزدوج عازل للبرودة',
      'تراس بانورامي من خشب الأرز يطل مباشرة على غابات العرعر والضباب',
      'تدفئة أرضية مركزية ونظام تجميع مياه الأمطار للحديقة',
      'سعر المتر أقل من متوسط صفقات وزارة العدل للحي بـ 5.5%',
    ],
    description:
      'تحفة معمارية على حافة مرتفعات النماص ترتفع 2,540 متراً عن سطح البحر، تجمع بين صلابة الحجر الجبلي العسيري والرحابة المعاصرة مع إطلالة مفتوحة غير قابلة للحجب على منحدرات تهامة.',
    featured: true,
    listedDaysAgo: 2,
  },
  {
    id: 'asr-abh-02',
    title: 'فيلا الواحة المعمارية — حي المحالة أبها',
    city: 'أبها',
    district: 'حي المحالة النموذجي',
    category: 'فيلا حديثة',
    priceSar: 2890000,
    areaSqm: 625,
    builtAreaSqm: 495,
    pricePerSqm: 4624,
    mojDistrictAvgPerSqm: 4790,
    bedrooms: 5,
    bathrooms: 6,
    elevationMeters: 2245,
    summerAvgTempC: 23.5,
    fogDaysPerYear: 92,
    expectedAnnualYieldPct: 8.1,
    airportDistanceKm: 16,
    viewDirection: 'جنوبي غربي (مدرجات السروات)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200482104',
    coordinates: { lat: 18.2512, lng: 42.5582 },
    imageUrl: '/src/assets/images/prop_abha_mansion_1796470399022.jpg',
    blueprintCode: 'ABH-2245-B',
    highlights: [
      'مشربيات خشبية معمارية توفر الخصوصية والتحكم بأشعة الشمس',
      'فناء داخلي هادئ مع مسبح عاكس وأشجار زيتون معمرة',
      '14 دقيقة فقط إلى مطار أبها الدولي وجامعة الملك خالد',
      'مؤهل بالكامل للتمويل العقاري المدعوم وضمانات ملاذ 10 سنوات',
    ],
    description:
      'فيلا سكنية فاخرة في قلب حي المحالة بأبها، صُممت بخطوط هندسية هادئة وفناء مركزي يربط المجالس والصالونات العائلية بالطبيعة المعتدلة طوال العام.',
    featured: true,
    listedDaysAgo: 4,
  },
  {
    id: 'asr-rjl-03',
    title: 'نُزل ومطل التراث الجبلي — رجال ألمع',
    city: 'رجال ألمع',
    district: 'مطل قرية رجال التراثية — الشعبين',
    category: 'شاليه ومنتجع',
    priceSar: 3250000,
    areaSqm: 890,
    builtAreaSqm: 360,
    pricePerSqm: 3652,
    mojDistrictAvgPerSqm: 3890,
    bedrooms: 4,
    bathrooms: 5,
    elevationMeters: 1680,
    summerAvgTempC: 26.5,
    fogDaysPerYear: 118,
    expectedAnnualYieldPct: 12.2,
    airportDistanceKm: 64,
    viewDirection: 'غربي (إطلالة تهامة والضباب)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200483319',
    coordinates: { lat: 18.2136, lng: 42.2755 },
    imageUrl: '/src/assets/images/prop_soudah_chalet_1796470398444.jpg',
    blueprintCode: 'RJL-1680-C',
    highlights: [
      'موقع استثنائي بجوار قرية رجال ألمع التراثية المرشحة للتراث العالمي',
      'عائد تشغيل سياحي مرتفع طوال العام (مشتى دافئ ومصيف معتدل)',
      'واجهات حجر المرو الأبيض والأحجار المحلية بلمسة معمارية عصرية',
      'مسبح بانورامي معلق فوق المدرجات الجبلية وطريق عقبة الصماء',
    ],
    description:
      'منتجع بوتيك فاخر في قلب رجال ألمع يجمع بين أصالة العمارة الحجرية الألمعية وجاذبية الوجهة السياحية الأولى في عسير، بعائد تشغيل قوي على مدار الفصول الأربعة.',
    featured: true,
    listedDaysAgo: 1,
  },
  {
    id: 'asr-blh-04',
    title: 'مجمع بوليفارد السروات التجاري — بلحمر',
    city: 'بلحمر',
    district: 'مركز صبح — طريق أبها الطائف السياحي',
    category: 'مجمع تجاري',
    priceSar: 4650000,
    areaSqm: 1450,
    builtAreaSqm: 1920,
    pricePerSqm: 3207,
    mojDistrictAvgPerSqm: 3390,
    bedrooms: 8,
    bathrooms: 12,
    elevationMeters: 2420,
    summerAvgTempC: 21.5,
    fogDaysPerYear: 142,
    expectedAnnualYieldPct: 10.6,
    airportDistanceKm: 76,
    viewDirection: 'شرقي (إطلالة المدينة)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200484091',
    coordinates: { lat: 18.6068, lng: 42.3422 },
    imageUrl: '/src/assets/images/prop_khamis_complex_1796470398678.jpg',
    blueprintCode: 'BLH-2420-D',
    highlights: [
      'واجهة مباشرة على الطريق السياحي الرابط بين أبها وبلحمر والنماص',
      '5 معارض ومقاهٍ مطلة + 8 أجنحة فندقية مخدومة لمصطافي السروات',
      'مواقف منظمة وساحة مشاة خارجية مجهزة لجلسات الضباب الصيفية',
      'عقود إيجار موثقة عبر منصة إيجار بعائد سنوي صافٍ 10.6%',
    ],
    description:
      'أصل تجاري وسياحي مدر للدخل في مركز صبح ببلحمر على ارتفاع 2,420 متراً، يستقطب حركة المسافرين والزوار المتجهين على محور مرتفعات عسير السياحي.',
    featured: true,
    listedDaysAgo: 6,
  },
  {
    id: 'asr-tnm-05',
    title: 'مزرعة ودار مدرجات جبل منعا — تنومة',
    city: 'تنومة',
    district: 'وادي ترج — سفح جبل منعا',
    category: 'مزرعة ريفية',
    priceSar: 2250000,
    areaSqm: 2850,
    builtAreaSqm: 340,
    pricePerSqm: 789,
    mojDistrictAvgPerSqm: 865,
    bedrooms: 4,
    bathrooms: 4,
    elevationMeters: 2310,
    summerAvgTempC: 21.8,
    fogDaysPerYear: 130,
    expectedAnnualYieldPct: 8.9,
    airportDistanceKm: 112,
    viewDirection: 'شمالي (غابات العرعر)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200485512',
    coordinates: { lat: 18.9265, lng: 42.1695 },
    imageUrl: '/src/assets/images/prop_tanomah_estate_1796470398388.jpg',
    blueprintCode: 'TNM-2310-E',
    highlights: [
      'بئر ارتوازية مرخصة + 140 شجرة رمان وعنب وزيتون ولوز عسيري مثمرة',
      'دار ضيافة حجرية حديثة بقناة مائية هادئة وسط المدرجات الخضراء',
      'إطلالة مباشرة على قمم جبل منعا الجرانيتية الشهيرة في تنومة',
      'ترخيص نُزل ريفي سياحي جاهز للتفعيل الفوري',
    ],
    description:
      'ملاذ ريفي فريد في تنومة يجمع بين الاستثمار الزراعي السياحي والسكن الهادئ بين مدرجات خضراء خصبة ومناخ جبلي معتدل طوال أشهر الصيف.',
    featured: true,
    listedDaysAgo: 3,
  },
  {
    id: 'asr-bls-06',
    title: 'فيلا ومطل غابات العرعر — بلسمر',
    city: 'بلسمر',
    district: 'مطل حظوة وخارف السياحي',
    category: 'فيلا جبلية',
    priceSar: 2580000,
    areaSqm: 820,
    builtAreaSqm: 440,
    pricePerSqm: 3146,
    mojDistrictAvgPerSqm: 3340,
    bedrooms: 5,
    bathrooms: 6,
    elevationMeters: 2515,
    summerAvgTempC: 21.0,
    fogDaysPerYear: 158,
    expectedAnnualYieldPct: 9.8,
    airportDistanceKm: 98,
    viewDirection: 'غربي (إطلالة تهامة والضباب)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200486190',
    coordinates: { lat: 18.7892, lng: 42.2448 },
    imageUrl: '/src/assets/images/hero_asir_villa_1796470398465.jpg',
    blueprintCode: 'BLS-2515-F',
    highlights: [
      'إطلالة مباشرة على شفا بلسمر ومنحدرات حظوة الساحرة وسط الضباب',
      'شرفة حجرية واسعة ومدفأة شتوية معزولة حرارياً بالكامل',
      'على بُعد 5 دقائق من منتزهات خارف وجبل هادا في بلسمر',
      'سعر المتر أقل من متوسط وزارة العدل في بلسمر بـ 5.8%',
    ],
    description:
      'فيلا جبلية مصيفية وسكنية فاخرة في أعالي بلسمر ترتفع 2,515 متراً بين غابات العرعر الكثيفة، مصممة لتمنحك تجربة سكنية هادئة وإطلالة غربية ساحرة.',
    listedDaysAgo: 5,
  },
  {
    id: 'asr-abh-07',
    title: 'مخطط تلال المنهل — أرض سكنية فاخرة بأبها',
    city: 'أبها',
    district: 'حي المنهل — بالقرب من الحزام الدائري',
    category: 'أرض استثمارية',
    priceSar: 1320000,
    areaSqm: 660,
    builtAreaSqm: 0,
    pricePerSqm: 2000,
    mojDistrictAvgPerSqm: 2140,
    bedrooms: 0,
    bathrooms: 0,
    elevationMeters: 2275,
    summerAvgTempC: 23.0,
    fogDaysPerYear: 98,
    expectedAnnualYieldPct: 8.5,
    airportDistanceKm: 22,
    viewDirection: 'غربي (إطلالة تهامة والضباب)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200487015',
    coordinates: { lat: 18.2105, lng: 42.4892 },
    blueprintCode: 'ABH-2275-G',
    highlights: [
      'مخطط مكتمل البنية التحتية (صرف، مياه، ألياف بصرية، إنارة)',
      'واجهة غربية بطول 22 متراً على شارع 20 متراً هادئ',
      'قريبة من مستشفى عسير المركزي وحديقة أبو خيال',
      'مشمولة بإعفاء ضريبة التصرفات العقارية للمسكن الأول حتى مليون ريال',
    ],
    description:
      'قطعة أرض سكنية منتظمة الأبعاد في أرقى أحياء أبها، تمنحك حرية تصميم فيلتك وفق كود العمارة العسيرية المعاصر.',
    listedDaysAgo: 7,
  },
  {
    id: 'asr-nms-08',
    title: 'أرض قمة الضباب التجارية السكنية — النماص',
    city: 'النماص',
    district: 'طريق الملك فيصل — وسط النماص',
    category: 'أرض استثمارية',
    priceSar: 1680000,
    areaSqm: 1200,
    builtAreaSqm: 0,
    pricePerSqm: 1400,
    mojDistrictAvgPerSqm: 1520,
    bedrooms: 0,
    bathrooms: 0,
    elevationMeters: 2515,
    summerAvgTempC: 21.0,
    fogDaysPerYear: 155,
    expectedAnnualYieldPct: 11.2,
    airportDistanceKm: 135,
    viewDirection: 'جنوبي غربي (مدرجات السروات)',
    deedType: 'صك إلكتروني محدث',
    falLicenseNo: '1200018492',
    adLicenseNo: '7200488442',
    coordinates: { lat: 19.1152, lng: 42.1361 },
    blueprintCode: 'NMS-2515-H',
    highlights: [
      'زاوية على شارعين 30م و 15م بتصريح بناء متعدد الأدوار أو منتجع بوتيك',
      'أرض صخرية مستوية جاهزة للبناء الفوري مع كافة خدمات الألياف والكهرباء',
      'تبعد 4 دقائق عن منتزه جبل ناصر وشارع الفن بالنماص',
      'فرصة نمو رأسمالي مرتفع مع توسع مشاريع الضيافة في النماص',
    ],
    description:
      'أرض استثمارية استراتيجية في قلب النماص بواجهة عريضة وإطلالة مفتوحة، مثالية لتطوير شقق فندقية مخدومة أو مجمع مقاهٍ ومطلات سياحية.',
    listedDaysAgo: 8,
  },
];

export const HEATMAP_ZONES: CityHeatPoint[] = [
  {
    id: 'hz-abha-mahalah',
    city: 'أبها',
    district: 'حي المحالة',
    lat: 18.251,
    lng: 42.558,
    avgPricePerSqm: 4790,
    dealsLast30Days: 148,
    quarterlyGrowthPct: 10.6,
    elevationMeters: 2245,
    tourismYieldIndex: 84,
    radiusMeters: 4600,
  },
  {
    id: 'hz-abha-manhal',
    city: 'أبها',
    district: 'المنهل والحزام الدائري',
    lat: 18.212,
    lng: 42.495,
    avgPricePerSqm: 3920,
    dealsLast30Days: 132,
    quarterlyGrowthPct: 8.9,
    elevationMeters: 2275,
    tourismYieldIndex: 85,
    radiusMeters: 4200,
  },
  {
    id: 'hz-rijal-almaa',
    city: 'رجال ألمع',
    district: 'قرية رجال التراثية والشعبين',
    lat: 18.2136,
    lng: 42.2755,
    avgPricePerSqm: 3890,
    dealsLast30Days: 84,
    quarterlyGrowthPct: 16.8,
    elevationMeters: 1680,
    tourismYieldIndex: 96,
    radiusMeters: 5200,
  },
  {
    id: 'hz-ballahmar',
    city: 'بلحمر',
    district: 'مركز صبح — طريق السروات',
    lat: 18.605,
    lng: 42.344,
    avgPricePerSqm: 3390,
    dealsLast30Days: 68,
    quarterlyGrowthPct: 12.1,
    elevationMeters: 2420,
    tourismYieldIndex: 89,
    radiusMeters: 4800,
  },
  {
    id: 'hz-ballasmar',
    city: 'بلسمر',
    district: 'مطل حظوة وخارف',
    lat: 18.788,
    lng: 42.247,
    avgPricePerSqm: 3340,
    dealsLast30Days: 62,
    quarterlyGrowthPct: 13.4,
    elevationMeters: 2515,
    tourismYieldIndex: 92,
    radiusMeters: 4700,
  },
  {
    id: 'hz-tanomah',
    city: 'تنومة',
    district: 'وادي ترج ومنعا',
    lat: 18.923,
    lng: 42.167,
    avgPricePerSqm: 2480,
    dealsLast30Days: 71,
    quarterlyGrowthPct: 12.8,
    elevationMeters: 2320,
    tourismYieldIndex: 88,
    radiusMeters: 4800,
  },
  {
    id: 'hz-namas-north',
    city: 'النماص',
    district: 'الخشرم وجبل مرير',
    lat: 19.1248,
    lng: 42.1264,
    avgPricePerSqm: 4680,
    dealsLast30Days: 86,
    quarterlyGrowthPct: 15.2,
    elevationMeters: 2540,
    tourismYieldIndex: 95,
    radiusMeters: 4400,
  },
  {
    id: 'hz-namas-center',
    city: 'النماص',
    district: 'وسط النماص — طريق الملك فيصل',
    lat: 19.112,
    lng: 42.138,
    avgPricePerSqm: 2920,
    dealsLast30Days: 98,
    quarterlyGrowthPct: 12.4,
    elevationMeters: 2510,
    tourismYieldIndex: 90,
    radiusMeters: 3800,
  },
];

export const MONTHLY_PRICE_TRENDS: MonthlyPricePoint[] = [
  { month: 'يناير', أبها: 4120, 'رجال ألمع': 3210, بلحمر: 2910, بلسمر: 2860, النماص: 3780, تنومة: 2050 },
  { month: 'مارس', أبها: 4250, 'رجال ألمع': 3360, بلحمر: 3020, بلسمر: 2980, النماص: 3940, تنومة: 2140 },
  { month: 'مايو', أبها: 4380, 'رجال ألمع': 3510, بلحمر: 3120, بلسمر: 3090, النماص: 4150, تنومة: 2230 },
  { month: 'يوليو', أبها: 4540, 'رجال ألمع': 3680, بلحمر: 3240, بلسمر: 3210, النماص: 4390, تنومة: 2340 },
  { month: 'سبتمبر', أبها: 4660, 'رجال ألمع': 3790, بلحمر: 3320, بلسمر: 3280, النماص: 4530, تنومة: 2410 },
  { month: 'نوفمبر', أبها: 4790, 'رجال ألمع': 3890, بلحمر: 3390, بلسمر: 3340, النماص: 4680, تنومة: 2480 },
];

export const DISTRICT_BENCHMARKS: Record<
  CityKey,
  { avgSqm: number; growthPct: number; liquidityLabel: string }
> = {
  أبها: { avgSqm: 4480, growthPct: 10.6, liquidityLabel: 'أعلى سيولة سكنية واستقرار في عسير' },
  'رجال ألمع': { avgSqm: 3890, growthPct: 16.8, liquidityLabel: 'نمو سياحي وتراثي متسارع على مدار العام' },
  بلحمر: { avgSqm: 3390, growthPct: 12.1, liquidityLabel: 'طلب قوي على محور السروات التجاري والمصيفي' },
  بلسمر: { avgSqm: 3340, growthPct: 13.4, liquidityLabel: 'إقبال متصاعد على المطلات الجبلية والمنتجعات' },
  النماص: { avgSqm: 4250, growthPct: 15.2, liquidityLabel: 'طلب موسمي وعائلي مرتفع في مرتفعات السروات' },
  تنومة: { avgSqm: 2480, growthPct: 12.8, liquidityLabel: 'نمو متسارع للسياحة الريفية والمزارع' },
};
