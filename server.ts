import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  PROPERTIES,
  HEATMAP_ZONES,
  MONTHLY_PRICE_TRENDS,
  DISTRICT_BENCHMARKS,
  type CityKey,
  type MojDealRecord,
} from './src/data/asirData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Live Ministry of Justice (Borsa Al-Aqaria) Real-Time Asir Market Feed generator
// Produces deterministic-plus-live-jitter market indicator snapshots anchored to Asir district benchmarks
const BASE_DEALS: Array<{
  city: CityKey;
  district: string;
  category: 'سكني' | 'تجاري' | 'زراعي';
  areaSqm: number;
  basePricePerSqm: number;
}> = [
  { city: 'النماص', district: 'حي الخشرم', category: 'سكني', areaSqm: 640, basePricePerSqm: 4520 },
  { city: 'أبها', district: 'حي المحالة', category: 'سكني', areaSqm: 520, basePricePerSqm: 4780 },
  { city: 'رجال ألمع', district: 'الشعبين — قرية رجال', category: 'تجاري', areaSqm: 860, basePricePerSqm: 3880 },
  { city: 'بلحمر', district: 'مركز صبح', category: 'تجاري', areaSqm: 940, basePricePerSqm: 3360 },
  { city: 'بلسمر', district: 'مطل حظوة', category: 'سكني', areaSqm: 720, basePricePerSqm: 3310 },
  { city: 'تنومة', district: 'وادي ترج', category: 'زراعي', areaSqm: 2200, basePricePerSqm: 860 },
  { city: 'النماص', district: 'وسط النماص', category: 'تجاري', areaSqm: 850, basePricePerSqm: 2940 },
  { city: 'أبها', district: 'حي المنهل', category: 'سكني', areaSqm: 600, basePricePerSqm: 3960 },
  { city: 'بلسمر', district: 'منتزه خارف', category: 'سكني', areaSqm: 680, basePricePerSqm: 3290 },
  { city: 'رجال ألمع', district: 'مطل حسوة', category: 'زراعي', areaSqm: 1650, basePricePerSqm: 1420 },
];

function buildLiveMojSnapshot() {
  const now = new Date();
  const minuteSeed = Math.floor(now.getTime() / 30000); // rotates subtly every 30s
  const deals: MojDealRecord[] = BASE_DEALS.map((item, idx) => {
    const wave = Math.sin(minuteSeed * 0.7 + idx * 1.9);
    const variancePct = Number((wave * 4.8).toFixed(1));
    const pricePerSqm = Math.round(item.basePricePerSqm * (1 + variancePct / 100));
    const totalPriceSar = pricePerSqm * item.areaSqm;
    const deedSuffix = 460800 + ((minuteSeed * 7 + idx * 131) % 39000);
    const dealTime = new Date(now.getTime() - idx * 9 * 60 * 1000);
    const formattedTime = dealTime.toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Riyadh',
    });

    return {
      deedRef: `MOJ-ASR-${deedSuffix}`,
      city: item.city,
      district: item.district,
      category: item.category,
      areaSqm: item.areaSqm,
      totalPriceSar,
      pricePerSqm,
      varianceVsAvgPct: variancePct,
      executedAt: formattedTime,
    };
  });

  const totalVolumeSar = deals.reduce((acc, d) => acc + d.totalPriceSar, 0);
  const dailyDealsCount = 142 + (minuteSeed % 19);
  const asirAvgSqm = Math.round(
    HEATMAP_ZONES.reduce((acc, z) => acc + z.avgPricePerSqm, 0) / HEATMAP_ZONES.length
  );

  return {
    source: 'مؤشر البورصة العقارية — قطاع منطقة عسير (محاكاة بيانات متزامنة)',
    updatedAtIso: now.toISOString(),
    updatedAtRiyadh: now.toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Riyadh',
    }),
    summary: {
      asirAvgSqm,
      dailyDealsCount,
      dailyVolumeMillionsSar: Number(((totalVolumeSar / 1_000_000) * 3.4).toFixed(1)),
      topGrowthCity: 'رجال ألمع (+16.8%) / النماص (+15.2%)',
      namasAvgSqm: 4250,
      abhaAvgSqm: 4480,
    },
    trends: MONTHLY_PRICE_TRENDS,
    deals,
  };
}

app.get('/api/moj/live', (_req, res) => {
  res.json(buildLiveMojSnapshot());
});

// Gemini AI Real Estate Advisor Chat
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, history } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'الرجاء إدخال سؤالك العقاري أولاً.' });
      return;
    }

    const ai = getGeminiClient();

    const catalogContext = PROPERTIES.map(
      (p) =>
        `- [${p.id}] ${p.title} | المدينة: ${p.city} (${p.district}) | النوع: ${p.category} | السعر: ${p.priceSar.toLocaleString('en-US')} ريال | المساحة: ${p.areaSqm} م² | سعر المتر: ${p.pricePerSqm} ريال (متوسط العدل للحي: ${p.mojDistrictAvgPerSqm} ريال) | الارتفاع: ${p.elevationMeters}م | العائد الموسمي المتوقع: ${p.expectedAnnualYieldPct}%`
    ).join('\n');

    const benchmarksContext = Object.entries(DISTRICT_BENCHMARKS)
      .map(
        ([city, b]) =>
          `- ${city}: متوسط المتر ${b.avgSqm} ريال | النمو الربع سنوي +${b.growthPct}% | ${b.liquidityLabel}`
      )
      .join('\n');

    const conversationLines = (history ?? [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'المستخدم' : 'المستشار'}: ${m.text}`)
      .join('\n');

    const systemInstruction = `أنت "المستشار العقاري الذكي" لمنصة قمم عسير العقارية، خبير محترف في السوق العقاري السعودي، وخاصة محور منطقة عسير: أبها، رجال ألمع، بلحمر، بلسمر، النماص، وتنومة.
أجب دائماً باللغة العربية السعودية المهنية الراقية، بدقة وإيجاز عملي (3 إلى 6 نقاط واضحة بدون حشو).
استند في توصياتك إلى بيانات العقارات المعروضة في المنصة وإلى مؤشرات وزارة العدل (البورصة العقارية)، وأنظمة الهيئة العامة للعقار (فال)، وضريبة التصرفات العقارية (5% مع إعفاء المسكن الأول حتى مليون ريال)، ومشاريع تطوير منطقة عسير ورجال ألمع ومحور السروات.
عندما يناسب سؤال المستخدم عقاراً معيناً من القائمة، اذكر اسمه وسعره ولماذا يناسبه.

قائمة العقارات المتاحة حالياً على منصة قمم عسير:
${catalogContext}

مؤشرات متوسط الأسعار والنمو لمنطقة عسير:
${benchmarksContext}`;

    const promptText = conversationLines
      ? `سياق المحادثة السابقة:\n${conversationLines}\n\nسؤال المستخدم الحالي: ${message.trim()}`
      : message.trim();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'لم يتم استلام رد من المستشار الذكي. يرجى المحاولة مرة أخرى.' });
      return;
    }

    // Match mentioned property IDs or titles for interactive quick-view cards
    const recommendedIds = PROPERTIES.filter(
      (p) => reply.includes(p.city) || reply.includes(p.title.split('—')[0].trim())
    )
      .slice(0, 2)
      .map((p) => p.id);

    res.json({ reply, recommendedIds });
  } catch (err: unknown) {
    console.error('Gemini /api/ai/chat error:', err);
    const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي.';
    res.status(500).json({ error: msg });
  }
});

// Gemini AI Property Comparison Verdict
app.post('/api/ai/compare', async (req, res) => {
  try {
    const { propertyIds, goal } = req.body as {
      propertyIds?: string[];
      goal?: 'family' | 'investment' | 'vacation';
    };

    const selected = PROPERTIES.filter((p) => propertyIds?.includes(p.id));
    if (selected.length < 2) {
      res.status(400).json({ error: 'اختر عقارين على الأقل لإجراء مقارنة ذكية.' });
      return;
    }

    const ai = getGeminiClient();
    const goalArabic =
      goal === 'investment'
        ? 'الاستثمار والعائد السنوي والنمو الرأسمالي'
        : goal === 'vacation'
          ? 'السكن الصيفي والمناخ البارد والإطلالات'
          : 'السكن العائلي الدائم والقرب من الخدمات';

    const details = selected
      .map(
        (p) =>
          `• ${p.title} (${p.city} - ${p.district}): السعر ${p.priceSar.toLocaleString('en-US')} ريال، المساحة ${p.areaSqm} م²، سعر المتر ${p.pricePerSqm} ريال مقابل متوسط وزارة العدل ${p.mojDistrictAvgPerSqm} ريال، الارتفاع ${p.elevationMeters}م، متوسط حرارة الصيف ${p.summerAvgTempC}°م، العائد المتوقع ${p.expectedAnnualYieldPct}%، البعد عن مطار أبها ${p.airportDistanceKm} كم.`
      )
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `قارن بين العقارات التالية في منطقة عسير بناءً على هدف المشتري (${goalArabic})، وأعطِ توصية نهائية حاسمة بـ 4 نقاط مختصرة ومحددة بالأرقام:\n${details}`,
      config: {
        systemInstruction:
          'أنت محلل ومثمن عقاري معتمد في السعودية (تقييم / عسير). قدم مقارنة مهنية دقيقة ومختصرة باللغة العربية دون إطالة.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({ verdict: response.text?.trim() ?? '' });
  } catch (err: unknown) {
    console.error('Gemini /api/ai/compare error:', err);
    const msg = err instanceof Error ? err.message : 'تعذر إتمام المقارنة الذكية حالياً.';
    res.status(500).json({ error: msg });
  }
});

// Gemini AI Fair-Value Valuation Memo
app.post('/api/ai/valuation', async (req, res) => {
  try {
    const { city, category, areaSqm, askingPriceSar } = req.body as {
      city?: CityKey;
      category?: string;
      areaSqm?: number;
      askingPriceSar?: number;
    };

    if (!city || !areaSqm || !askingPriceSar) {
      res.status(400).json({ error: 'يرجى إدخال المدينة والمساحة والسعر المطلوب.' });
      return;
    }

    const benchmark = DISTRICT_BENCHMARKS[city] ?? DISTRICT_BENCHMARKS['أبها'];
    const actualPerSqm = Math.round(askingPriceSar / areaSqm);
    const diffPct = Number((((actualPerSqm - benchmark.avgSqm) / benchmark.avgSqm) * 100).toFixed(1));

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `حلل السعر العادل لعقار (${category || 'سكني'}) في مدينة ${city} بمنطقة عسير بمساحة ${areaSqm} م² وبسعر مطلوب ${askingPriceSar.toLocaleString('en-US')} ريال (ما يعادل ${actualPerSqm} ريال/م²)، علماً أن متوسط مؤشر وزارة العدل للمدينة هو ${benchmark.avgSqm} ريال/م² والفارق ${diffPct}% ومعدل النمو الربع سنوي +${benchmark.growthPct}%. أعطِ تقييماً عملياً في 3 نقاط قصيرة مع نصيحة تفاوضية للمشتري.`,
      config: {
        systemInstruction:
          'أنت مثمن عقاري سعودي خبير بأسواق النماص وأبها ومنطقة عسير. أجب بالعربية بأسلوب تنفيذي مباشر وواضح.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({
      actualPerSqm,
      benchmarkPerSqm: benchmark.avgSqm,
      diffPct,
      memo: response.text?.trim() ?? '',
    });
  } catch (err: unknown) {
    console.error('Gemini /api/ai/valuation error:', err);
    const msg = err instanceof Error ? err.message : 'تعذر إصدار التقييم الذكي حالياً.';
    res.status(500).json({ error: msg });
  }
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Qimam Asir server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
