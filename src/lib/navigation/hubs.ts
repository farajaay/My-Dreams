export type HubId = "home" | "dreams" | "portfolio" | "learn" | "lab";

export interface HubSection {
  id: string;
  title: string;
  term: string; // English term, rendered inside <bdi>
  summary: string;
  milestone: 2 | 3 | 4 | 5 | 6;
  /** Visible only in «مسار التعمق» */
  deepOnly?: boolean;
  /** Workbook sheets this section replaces */
  sheets: string;
  /** Present once the tool is built. */
  href?: string;
}

export interface Hub {
  id: HubId;
  href: string;
  label: string;
  shortLabel: string;
  title: string;
  intro: string;
  sections: HubSection[];
}

export const HUBS: Hub[] = [
  {
    id: "home",
    href: "/",
    label: "لوحتي",
    shortLabel: "لوحتي",
    title: "لوحتي",
    intro: "صورة واضحة لثروتكِ في عشر ثوانٍ.",
    sections: [],
  },
  {
    id: "dreams",
    href: "/dreams",
    label: "أحلامي وقراراتي",
    shortLabel: "أحلامي",
    title: "أحلامي وقراراتي",
    intro: "أحلامكِ، صندوق دلعكِ، وقراراتكِ الكبيرة — كلها في مكان واحد هادئ.",
    sections: [
      {
        id: "gallery",
        title: "معرض أحلامي",
        term: "Dreams Gallery",
        summary: "أحلام بلا حدود بتصنيفات مرنة، وحجز ذكي يمنع العدّ المزدوج، وتعديل للتضخم.",
        milestone: 3,
        sheets: "06",
      },
      {
        id: "wallet",
        href: "/dreams/wallet",
        title: "صندوق دلعي",
        term: "Guilt-Free Rollover Wallet",
        summary: "مبلغ شهري لمتعتكِ يتراكم ما لم يُصرف، بعيداً عن احتياطيكِ وأهدافكِ.",
        milestone: 3,
        sheets: "29",
      },
      {
        id: "afford",
        href: "/dreams/afford",
        title: "هل أقدر أشتريها؟",
        term: "Purchase Impact Simulator",
        summary: "أثر أي شراء على احتياطيكِ ودخلكِ وتأخير كل حلم بالشهر.",
        milestone: 3,
        sheets: "07",
      },
      {
        id: "compare",
        href: "/dreams/compare",
        title: "مقارنة قراراتي",
        term: "4-Scenario Decision Matrix",
        summary: "أربع استراتيجيات حياة جنباً إلى جنب على ١ و٣ و٥ و١٠ سنوات.",
        milestone: 3,
        sheets: "30",
        deepOnly: true,
      },
      {
        id: "car",
        href: "/dreams/car",
        title: "سيارتي الفاخرة",
        term: "Car Planner & TCO",
        summary: "التكلفة الكاملة للتملك، نقداً أو تمويلاً، بصراحة ووضوح.",
        milestone: 3,
        sheets: "08",
      },
      {
        id: "gold",
        href: "/dreams/gold",
        title: "ذهبي ومجوهراتي",
        term: "Gold & VAT Calculator",
        summary: "الفرق بين ذهب الزينة والسبائك الاستثمارية وصندوق الذهب.",
        milestone: 3,
        sheets: "09–10",
      },
      {
        id: "photo",
        href: "/dreams/photo",
        title: "استثماري في التصوير",
        term: "Photography Atelier P&L",
        summary: "متعتكِ الإبداعية منفصلة عن مشروعكِ: نقطة التعادل والعائد.",
        milestone: 3,
        sheets: "11–12",
      },
    ],
  },
  {
    id: "portfolio",
    href: "/portfolio",
    label: "محفظتي وسجلّي",
    shortLabel: "محفظتي",
    title: "محفظتي وسجلّي",
    intro: "ما تملكينه، وكيف تحرّك، ومتى يصبح متاحاً لكِ.",
    sections: [
      {
        id: "ledger",
        href: "/portfolio/ledger",
        title: "سجل عملياتي",
        term: "Transaction Ledger",
        summary: "١٦ نوع عملية، بلا عدّ مزدوج للتحويلات الداخلية، وتصحيح آمن بالعكس.",
        milestone: 4,
        sheets: "24",
      },
      {
        id: "holdings",
        href: "/portfolio/holdings",
        title: "محفظتي والأداء",
        term: "Portfolio & XIRR",
        summary: "الحيازات والأوزان والأرباح المحققة وغير المحققة، والعائد الحقيقي.",
        milestone: 4,
        sheets: "25",
      },
      {
        id: "dca",
        href: "/portfolio/dca",
        title: "متى وكم أشتري؟",
        term: "DCA & Sizing",
        summary: "دفعة واحدة أو شراء تدريجي، مع منع التحديد الدقيق عند سعر قديم.",
        milestone: 4,
        sheets: "26",
        deepOnly: true,
      },
      {
        id: "liquidity",
        href: "/portfolio/liquidity",
        title: "متى أسحب فلوسي؟",
        term: "Settlement Calendar",
        summary: "«أحتاج مبلغاً بتاريخ معيّن» — نحسب آخر موعد للبيع مع التسوية والعطل.",
        milestone: 4,
        sheets: "27",
        deepOnly: true,
      },
      {
        id: "products",
        href: "/portfolio/products",
        title: "دليل الأدوات الموثّقة",
        term: "Product Registry",
        summary: "٢٠ أداة متوافقة بروابط رسمية فقط، مع حالة التوثيق وفحص الروابط.",
        milestone: 4,
        sheets: "13–15",
      },
    ],
  },
  {
    id: "learn",
    href: "/learn",
    label: "تعلّمي واختاري",
    shortLabel: "تعلّمي",
    title: "تعلّمي واختاري",
    intro: "من الصفر إلى الثقة — بلغة بسيطة، وبلا ضغط.",
    sections: [
      {
        id: "wizard",
        href: "/learn/wizard",
        title: "أي أداة تناسب حلمي؟",
        term: "Fund Selection Wizard",
        summary: "أربعة أسئلة دافئة ترتّب لكِ فئات الأدوات الموثّقة وتشرح السبب.",
        milestone: 5,
        sheets: "16–18",
      },
      {
        id: "academy",
        href: "/learn/academy",
        title: "أكاديمية الاستثمار من الصفر",
        term: "26 Interactive Lessons",
        summary: "٢٦ درساً قصيراً بحاسبة حيّة وأسئلة تحقّق سريعة.",
        milestone: 5,
        sheets: "13–14",
      },
      {
        id: "guides",
        href: "/learn/guides",
        title: "دليل البداية العملية",
        term: "Banking, Nafath & CMA",
        summary: "خطوة بخطوة: فتح الحساب، نفاذ بأمان، واختيار منصة مرخّصة.",
        milestone: 5,
        sheets: "15",
      },
      {
        id: "scam",
        href: "/learn/scam",
        title: "درع الحماية من الاحتيال",
        term: "Scam Shield",
        summary: "قائمة «قبل ما أحوّل أي ريال» وقنوات التحقق والإبلاغ الرسمية.",
        milestone: 5,
        sheets: "21",
      },
      {
        id: "glossary",
        href: "/learn/glossary",
        title: "قاموسي المالي",
        term: "Glossary",
        summary: "١١٢ مصطلحاً بالعربية والإنجليزية مع بحث فوري ذكي.",
        milestone: 5,
        sheets: "22",
      },
      {
        id: "roadmap",
        href: "/learn/roadmap",
        title: "رحلتي خلال أول سنة",
        term: "12-Month Roadmap",
        summary: "شهر بشهر، بهدوء ودون أي ضغط للتداول.",
        milestone: 5,
        sheets: "23",
      },
    ],
  },
  {
    id: "lab",
    href: "/lab",
    label: "المختبر والإعدادات",
    shortLabel: "المختبر",
    title: "المختبر والإعدادات",
    intro: "أدوات التحليل المتقدمة، وتحكّمكِ الكامل في بياناتكِ.",
    sections: [
      {
        id: "profile",
        href: "/lab/profile",
        title: "شخصيتي المالية",
        term: "Risk & Capacity Profile",
        summary: "سبعة أبعاد؛ والأهداف القريبة والسيولة تتقدّم على الرغبة في المخاطرة.",
        milestone: 6,
        sheets: "04",
      },
      {
        id: "allocation",
        href: "/lab/allocation",
        title: "كيف أوزع فلوسي؟",
        term: "Allocation Engine",
        summary: "تسع سلال مستقلة وأربع استراتيجيات للمقارنة.",
        milestone: 6,
        sheets: "19",
      },
      {
        id: "income",
        href: "/lab/income",
        title: "راتبي من استثماراتي",
        term: "Income & FI Lab",
        summary: "دخل شهري مستهدف واستدامته على ٣٠ سنة.",
        milestone: 6,
        sheets: "20",
        deepOnly: true,
      },
      {
        id: "accelerator",
        href: "/lab/accelerator",
        title: "كيف أنمّي فلوسي؟",
        term: "Wealth Accelerator",
        summary: "الروافع التي بيدكِ، وحاسبة عكسية بحدود واقعية.",
        milestone: 6,
        sheets: "20",
        deepOnly: true,
      },
      {
        id: "stress",
        href: "/lab/stress",
        title: "مختبر «ماذا لو؟»",
        term: "15-Shock Stress Lab",
        summary: "خمس عشرة صدمة وأثرها الدقيق على السيولة والأحلام.",
        milestone: 6,
        sheets: "28",
        deepOnly: true,
      },
      {
        id: "bridge",
        href: "/lab/bridge",
        title: "استيراد وتصدير إكسل والنسخ الاحتياطي",
        term: "Excel 2.0 Bridge & Backup",
        summary: "معاينة قبل الاستيراد، ونسخة احتياطية مشفّرة.",
        milestone: 6,
        sheets: "01–30",
      },
    ],
  },
];

export function hubById(id: HubId): Hub {
  const hub = HUBS.find((h) => h.id === id);
  if (!hub) throw new Error(`Unknown hub ${id}`);
  return hub;
}
