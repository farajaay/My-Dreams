"use client";

import { useState, type FormEvent } from "react";
import { Badge, btn, Notice, PageHeader, Section, VaultGate } from "@/components/ui/kit";
import { BackupError, decryptBackup, encryptBackup, MIN_PASSPHRASE } from "@/lib/backup/crypto";
import { exportSheets, previewProfileImport, type ImportPreview } from "@/lib/bridge/excel";
import { todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import type { VaultDoc } from "@/lib/vault/model";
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

export function BridgeLab() {
  const { id, entry } = useVault();
  const { numerals } = usePrefs();
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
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
      const { readSheet } = await import("read-excel-file/browser");
      const rows = await readSheet(file, "الملف الشخصي", { parseNumber: (s: string) => s });
      const base = id === "personal" ? doc.profile : (await loadVault("personal")).profile;
      setPreview(previewProfileImport(rows as unknown[][], base));
      setMsg(null);
    } catch {
      say("err", "لم نجد ورقة «الملف الشخصي» في هذا الملف — استخدمي ملفاً صدّرتِه من هنا.");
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
          نقرأ ورقة «الملف الشخصي» من ملف صدّرتِه هنا، ونعرض الفروق قبل أي تغيير. يُكتب الاستيراد في
          مساحتكِ الخاصة فقط، ولا يمس التجربة الخيالية.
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
          <div className="mt-4 flex flex-col gap-3">
            {preview.errors.length > 0 && (
              <Notice tone="attention" title="خلايا لم نقبلها">
                {preview.errors.join(" • ")}
              </Notice>
            )}
            {preview.changes.length === 0 ? (
              <p className="text-sm text-taupe">لا فروق عن بياناتكِ الحالية.</p>
            ) : (
              <>
                <div
                  className="relative overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="جدول قابل للتمرير أفقيًا"
                >
                  <table className="w-full min-w-[24rem] text-sm">
                    <caption className="text-start text-sm font-bold">
                      معاينة: {n(preview.changes.length)} تغيير
                    </caption>
                    <thead>
                      <tr className="border-b border-hairline text-taupe">
                        <th className="py-2 text-start font-semibold">البند</th>
                        <th className="py-2 text-end font-semibold">الآن</th>
                        <th className="py-2 text-end font-semibold">بعد الاستيراد</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.changes.map((c) => (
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
                  </table>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className={btn.primary}
                    disabled={busy}
                    onClick={async () => {
                      const next = preview.next;
                      await writePersonal((cur) => ({
                        ...cur,
                        profile: { ...cur.profile, ...next },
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
