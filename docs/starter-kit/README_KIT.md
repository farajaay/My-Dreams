# حزمة البداية الذكية لتطبيق «ثروتي وأحلامي 2.0» (Web App Starter Kit)

فك الضغط مباشرة داخل جذر مستودع GitHub — كل ملف موضوع مسبقاً في مساره الصحيح لـ Next.js App Router:

1. `src/data/saudi-products.json` — الـ 20 منتجاً موثقاً + مسارات البداية الـ 3 + أسئلة «أي أداة تناسب حلمي؟» + 59 مرجعاً رسمياً + `domainAllowlist`.
2. `src/data/academy-lessons.json` — الـ 26 درساً تفاعلياً (5 فصول) مع الحاسبة المصغّرة والاختبارات الـ 3 لكل درس.
3. `src/data/financial-glossary.json` — الـ 112 مصطلحاً مالياً مفهرسة ومطبّعة للبحث العربي الفوري (`searchNormalized`) ومربوطة بمسارات التطبيق.
4. `src/data/guides-and-safety.json` — خطوات البنك (20 خطوة + نفاذ + 5 بنوك)، 7 منصات CMA، 9 دروس تنفيذ عملية، رحلة 12 شهراً، ودرع الحماية من الاحتيال (`330330` / ساما / CMA / كلنا أمن).
5. `src/data/demo-vault-and-tests.json` — خزنة التجربة الاصطناعية (`سارة`) + أسئلة الشخصية المالية + 15 صدمة + تقويم تسوية تداول وأمريكا + اختبارات القبول الـ 16 (`Tests A–P`) لـ Vitest.
6. `src/styles/design-tokens.ts` — هوية الألوان والخطوط (`Atelier Velvet & Champagne`).
7. `src/types/types.ts` — عقود TypeScript الصارمة (بالهللات الصحيحة `Halalas`).
8. `src/lib/finance-engine/finance-wizard.ts` — خوارزمية مساعد اختيار الصندوق المناسب («أي أداة تناسب حلمي؟») بحواجز أمان تمنع ترشيح الأسهم للأهداف القريبة الثابتة.
9. `src/app/api/market/quotes/route.ts` — مسار API جاهز لجلب أسعار الصناديق المتداولة (`9403.SR`..`ISWD.L`) والذهب والصرف مع كاش 15 دقيقة وشارة `isStale`.
