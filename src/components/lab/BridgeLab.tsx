"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Badge, btn, Notice, PageHeader, Section, VaultGate } from "@/components/ui/kit";
import { BackupError, decryptBackup, encryptBackup, MIN_PASSPHRASE } from "@/lib/backup/crypto";
import {
  exportSheets,
  previewDreamsImport,
  previewProfileImport,
  previewWalletImport,
  SHEET,
  type ImportPreview,
  type ListPreview,
  type RowChange,
} from "@/lib/bridge/excel";
import type { OverviewDream } from "@/lib/finance-engine/overview";
import { todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import type { VaultDoc, WalletPurchase } from "@/lib/vault/model";
import { loadVault, updateVault, useVault } from "@/lib/vault/store";
import { LAB_BACK } from "./shared";

const BACKUP_ERR: Record<BackupError["code"], string> = {
  weak_passphrase: `عبارة المرور قصيرة — ${MIN_PASSPHRASE} أحرف على الأقل.`,
  bad_file: "هذا ليس ملف نسخة احتياطية من «ثروتي وأحلامي».",
  wrong_passphrase: "عبارة المرور غير صحيحة، أو أن الملف تعرّض للتعديل.",
  bad_content: "الملف سليم التشفير لكن محتواه غير مفهوم.",
};

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Write a whole document into the PERSONAL vault (never the demo), keeping its revision chain. */
async function writePersonal(fn: (cur: VaultDoc) => VaultDoc) {
  await updateVault("personal", (cur) => ({
    ...fn(cur),
    vaultId: "personal",
    revision: cur.revision,
  }));
  setPrefs({ vault: "personal" });
}

interface Preview {
  profile: ImportPreview | null;
  dreams: ListPreview<OverviewDream> | null;
  wallet: ListPreview<WalletPurchase> | null;
  walletOff: boolean;
}
const countOf = (p: Preview) =>
  (p.profile?.changes.length ?? 0) +
  (p.dreams?.changes.length ?? 0) +
  (p.wallet?.changes.length ?? 0);

const errorsOf = (p: Preview) => [
  ...(p.profile?.errors ?? []),
  ...(p.dreams?.errors.map((e) => `الأحلام — ${e}`) ?? []),
  ...(p.wallet?.errors.map((e) => `صندوق الدلع — ${e}`) ?? []),
];

/** Pure: every sheet of the file → one combined preview against her personal vault. */
function buildPreview(
  sheets: { sheet: string; data: unknown[][] }[],
  base: VaultDoc,
): Preview | null {
  const rows = (name: string) => sheets.find((s) => s.sheet === name)?.data;
  const p = rows(SHEET.profile);
  const d = rows(SHEET.dreams);
  const w = rows(SHEET.wallet);
  if (!p && !d && !w) return null;
  const walletRows = w && w.slice(1).some((r) => r.some((c) => c !== null && c !== ""));
  return {
    profile: p ? previewProfileImport(p, base.profile) : null,
    dreams: d ? previewDreamsImport(d, base.dreams, () => `dr-${crypto.randomUUID()}`) : null,
    wallet:
      w && base.wallet
        ? previewWalletImport(w, base.wallet.purchases, () => `dl-${crypto.randomUUID()}`, {
            from: `${base.wallet.startMonth}-01`,
            to: todayRiyadh(),
          })
        : null,
    walletOff: Boolean(walletRows && !base.wallet),
  };
}

export function BridgeLab() {
  const { id, entry } = useVault();
  const { numerals } = usePrefs();
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [pass, setPass] = useState({ a: "", b: "" });
  const [restore, setRestore] = useState<{ file: File | null; pass: string; doc: VaultDoc | null }>(
    {
      file: null,
      pass: "",
      doc: null,
    },
  );
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="استيراد وتصدير إكسل والنسخ الاحتياطي"
      term="Excel 2.0 Bridge & Backup"
      back={LAB_BACK}
      intro="بياناتكِ تبقى على جهازكِ. التصدير والنسخ يتمّان داخل المتصفح، ولا يُرسل شيء لأي خادم."
    />
  );
  if (entry.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={entry.status === "loading"}>{null}</VaultGate>
      </div>
    );
  const doc = entry.doc;
  const n = (x: number) => localizeDigits(String(x), numerals);
  const say = (tone: "ok" | "err", text: string) => setMsg({ tone, text });

  const exportExcel = async () => {
    setBusy(true);
    try {
      const { default: writeExcelFile } = await import("write-excel-file/browser");
      const blob = await writeExcelFile(
        exportSheets(doc).map((s) => ({
          sheet: s.sheet,
          data: s.data.map((row, i) =>
            i === 0
              ? row.map((value) => ({ value: String(value ?? ""), fontWeight: "bold" as const }))
              : row,
          ),
          rightToLeft: true,
        })),
      ).toBlob();
      download(blob, `thrwati-${id}-${todayRiyadh()}.xlsx`);
      say("ok", "صُدّر ملف إكسل بأربع أوراق.");
    } catch {
      say("err", "تعذّر إنشاء ملف إكسل.");
    } finally {
      setBusy(false);
    }
  };

  const importExcel = async (file: File | undefined) => {
    setPreview(null);
    if (!file) return;
    setBusy(true);
    try {
      const { default: readXlsxFile } = await import("read-excel-file/browser");
      const sheets = await readXlsxFile(file, { parseNumber: (s: string) => s });
      const base = id === "personal" ? doc : await loadVault("personal");
      const p = buildPreview(sheets as { sheet: string; data: unknown[][] }[], base);
      if (!p) throw new Error("no sheets");
      setPreview(p);
      setMsg(null);
    } catch {
      say(
        "err",
        "لم نجد أوراق الملف الشخصي أو الأحلام أو صندوق الدلع — استخدمي ملفاً صدّرتِه من هنا.",
      );
    } finally {
      setBusy(false);
    }
  };

  const makeBackup = async (e: FormEvent) => {
    e.preventDefault();
    if (pass.a !== pass.b) return say("err", "عبارتا المرور غير متطابقتين.");
    setBusy(true);
    try {
      const text = await encryptBackup(doc, pass.a);
      download(
        new Blob([text], { type: "application/json" }),
        `thrwati-${id}-${todayRiyadh()}.mmdbackup`,
      );
      setPass({ a: "", b: "" });
      say("ok", "حُفظت النسخة المشفّرة. احفظي عبارة المرور في مكان آمن — لا يمكن استعادتها.");
    } catch (err) {
      say(
        "err",
        err instanceof BackupError ? BACKUP_ERR[err.code] : "تعذّر التشفير على هذا المتصفح.",
      );
    } finally {
      setBusy(false);
    }
  };

  const openBackup = async (e: FormEvent) => {
    e.preventDefault();
    if (!restore.file) return;
    setBusy(true);
    try {
      const d = await decryptBackup(await restore.file.text(), restore.pass);
      setRestore((s) => ({ ...s, doc: d, pass: "" }));
      setMsg(null);
    } catch (err) {
      say("err", err instanceof BackupError ? BACKUP_ERR[err.code] : "تعذّر فتح الملف.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {header}
      <div aria-live="polite">
        {msg && (
          <Notice
            tone={msg.tone === "ok" ? "verified" : "risk"}
            title={msg.tone === "ok" ? "تم" : "تنبيه"}
          >
            {msg.text}
          </Notice>
        )}
      </div>

      <Section title="تصدير إلى إكسل">
        <p className="mb-3 text-sm text-taupe">
          أربع أوراق من اليمين لليسار: الملف الشخصي، الأحلام، صندوق الدلع، وسجل الاستثمار.
          {id === "demo" && " (أنتِ في التجربة الخيالية — سيُصدَّر محتواها.)"}
        </p>
        <button type="button" className={btn.primary} disabled={busy} onClick={exportExcel}>
          تنزيل ملف إكسل
        </button>
      </Section>

      <Section title="استيراد من إكسل">
        <p className="mb-3 text-sm text-taupe">
          نقرأ أوراق «الملف الشخصي» و«الأحلام» و«صندوق الدلع» من ملف صدّرتِه هنا، ونعرض الفروق قبل أي
          تغيير. يُكتب الاستيراد في مساحتكِ الخاصة فقط، ولا يمس التجربة الخيالية. سجل الاستثمار للعرض
          فقط ولا يُستورد.
        </p>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          اختاري ملف ‎.xlsx
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={busy}
            onChange={(e) => importExcel(e.target.files?.[0])}
            className="tap text-sm file:me-3 file:rounded-full file:border-0 file:bg-plum file:px-4 file:py-2 file:text-white"
          />
        </label>
        {preview && (
          <div className="mt-4 flex flex-col gap-4">
            {errorsOf(preview).length > 0 && (
              <Notice tone="attention" title="صفوف أو خلايا لم نقبلها">
                <ul className="list-inside list-disc">
                  {errorsOf(preview).map((e, i) => (
                    <li key={i}>{localizeDigits(e, numerals)}</li>
                  ))}
                </ul>
              </Notice>
            )}
            {preview.walletOff && (
              <Notice tone="attention" title="صندوق الدلع غير مفعّل">
                في الملف مشتريات دلع، لكن صندوق الدلع غير مفعّل في مساحتكِ الخاصة. فعّليه أولاً ثم أعيدي
                الاستيراد.
              </Notice>
            )}
            {countOf(preview) === 0 ? (
              <p className="text-sm text-taupe">لا فروق عن بياناتكِ الحالية.</p>
            ) : (
              <>
                {preview.profile && preview.profile.changes.length > 0 && (
                  <ScrollTable caption={`الملف الشخصي: ${n(preview.profile.changes.length)} تغيير`}>
                    <thead>
                      <tr className="border-b border-hairline text-taupe">
                        <th className="py-2 text-start font-semibold">البند</th>
                        <th className="py-2 text-end font-semibold">الآن</th>
                        <th className="py-2 text-end font-semibold">بعد الاستيراد</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.profile.changes.map((c) => (
                        <tr key={c.key} className="border-b border-hairline/60">
                          <th scope="row" className="py-2 pe-3 text-start font-normal">
                            {c.label}
                          </th>
                          <td className="num py-2 pe-3 text-end text-taupe" dir="ltr">
                            {localizeDigits(c.before, numerals)}
                          </td>
                          <td className="num py-2 text-end font-semibold" dir="ltr">
                            {localizeDigits(c.after, numerals)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </ScrollTable>
                )}
                {preview.dreams && preview.dreams.changes.length > 0 && (
                  <RowChanges title="الأحلام" changes={preview.dreams.changes} n={n} />
                )}
                {preview.wallet && preview.wallet.changes.length > 0 && (
                  <RowChanges title="صندوق الدلع" changes={preview.wallet.changes} n={n} />
                )}
                <p className="text-xs text-taupe">
                  نطابق الصفوف بعمود «المعرّف». الخلية الفارغة تُبقي القيمة الحالية، والصفوف غير
                  الموجودة في الملف تبقى كما هي — الاستيراد لا يحذف شيئاً.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className={btn.primary}
                    disabled={busy}
                    onClick={async () => {
                      const p = preview;
                      await writePersonal((cur) => ({
                        ...cur,
                        profile: { ...cur.profile, ...(p.profile?.next ?? {}) },
                        dreams: p.dreams?.changes.length ? p.dreams.next : cur.dreams,
                        wallet:
                          cur.wallet && p.wallet?.changes.length
                            ? { ...cur.wallet, purchases: p.wallet.next }
                            : cur.wallet,
                      }));
                      setPreview(null);
                      say("ok", "طُبّق الاستيراد على مساحتكِ الخاصة.");
                    }}
                  >
                    طبّقي التغييرات على مساحتي الخاصة
                  </button>
                  <button type="button" className={btn.ghost} onClick={() => setPreview(null)}>
                    إلغاء
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Section>

      <Section title="نسخة احتياطية مشفّرة">
        <p className="mb-3 text-sm text-taupe">
          تشفير AES-256 بعبارة مرور تختارينها. لا نحفظ العبارة، ولا توجد طريقة لاستعادتها إن نُسيت.
        </p>
        <form onSubmit={makeBackup} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PassField
            label="عبارة المرور"
            value={pass.a}
            onChange={(a) => setPass((s) => ({ ...s, a }))}
          />
          <PassField
            label="أعيدي كتابتها"
            value={pass.b}
            onChange={(b) => setPass((s) => ({ ...s, b }))}
          />
          <div>
            <button
              type="submit"
              className={btn.primary}
              disabled={busy || pass.a.length < MIN_PASSPHRASE}
            >
              تنزيل النسخة المشفّرة
            </button>
            <p className="mt-1 text-xs text-taupe">{n(MIN_PASSPHRASE)} أحرف على الأقل.</p>
          </div>
        </form>
      </Section>

      <Section title="استعادة نسخة احتياطية">
        {!restore.doc ? (
          <form onSubmit={openBackup} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              ملف النسخة
              <input
                type="file"
                accept=".mmdbackup,application/json"
                onChange={(e) => setRestore((s) => ({ ...s, file: e.target.files?.[0] ?? null }))}
                className="tap text-sm file:me-3 file:rounded-full file:border-0 file:bg-plum file:px-4 file:py-2 file:text-white"
              />
            </label>
            <PassField
              label="عبارة مرور النسخة"
              value={restore.pass}
              onChange={(p) => setRestore((s) => ({ ...s, pass: p }))}
            />
            <div>
              <button
                type="submit"
                className={btn.secondary}
                disabled={busy || !restore.file || !restore.pass}
              >
                افتحي النسخة للمعاينة
              </button>
            </div>
          </form>
        ) : (
          <div role="alertdialog" aria-label="تأكيد الاستعادة" className="flex flex-col gap-3">
            <p className="text-sm">
              النسخة سليمة: {n(restore.doc.dreams.length)} أحلام •{" "}
              {n(restore.doc.ledger.events.length)} حركة استثمار •{" "}
              {n(restore.doc.wallet?.purchases.length ?? 0)} مشتريات دلع.
            </p>
            <Badge tone="risk">الاستعادة تستبدل كل ما في مساحتكِ الخاصة بمحتوى هذه النسخة.</Badge>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className={btn.danger}
                disabled={busy}
                onClick={async () => {
                  const d = restore.doc!;
                  await writePersonal(() => d);
                  setRestore({ file: null, pass: "", doc: null });
                  say("ok", "استُعيدت النسخة في مساحتكِ الخاصة.");
                }}
              >
                نعم، استبدلي مساحتي الخاصة
              </button>
              <button
                type="button"
                className={btn.ghost}
                onClick={() => setRestore({ file: null, pass: "", doc: null })}
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}

function PassField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      <input
        type="password"
        autoComplete="new-password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="tap rounded-xl border border-hairline bg-input px-3 py-2 text-base outline-none focus:ring-2 focus:ring-champagne"
        dir="ltr"
      />
    </label>
  );
}

function ScrollTable({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div
      className="relative overflow-x-auto"
      tabIndex={0}
      role="region"
      aria-label={`${caption} — جدول قابل للتمرير أفقيًا`}
    >
      <table className="w-full min-w-[24rem] text-sm">
        <caption className="text-start text-sm font-bold">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function RowChanges({
  title,
  changes,
  n,
}: {
  title: string;
  changes: RowChange[];
  n: (x: number) => string;
}) {
  const { numerals } = usePrefs();
  const adds = changes.filter((c) => c.status === "add").length;
  const caption = `${title}: ${n(adds)} جديد • ${n(changes.length - adds)} تعديل`;
  return (
    <ScrollTable caption={caption}>
      <thead>
        <tr className="border-b border-hairline text-taupe">
          <th className="py-2 text-start font-semibold">الصف</th>
          <th className="py-2 text-start font-semibold">التغيير</th>
        </tr>
      </thead>
      <tbody>
        {changes.map((c) => (
          <tr key={c.id} className="border-b border-hairline/60 align-top">
            <th scope="row" className="py-2 pe-3 text-start font-normal">
              <span className="me-2">{c.name}</span>
              <Badge tone={c.status === "add" ? "verified" : "whisper"}>
                {c.status === "add" ? "جديد" : "تعديل"}
              </Badge>
            </th>
            <td className="py-2">
              <ul className="flex flex-col gap-0.5">
                {c.fields.map((f) => (
                  <li key={f.label}>
                    <span className="text-taupe">{f.label}: </span>
                    {c.status === "update" && (
                      <>
                        <span className="num text-taupe">{localizeDigits(f.before, numerals)}</span>
                        {" ← "}
                      </>
                    )}
                    <span className="num font-semibold">{localizeDigits(f.after, numerals)}</span>
                  </li>
                ))}
              </ul>
            </td>
          </tr>
        ))}
      </tbody>
    </ScrollTable>
  );
}
