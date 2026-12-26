import { useState, useEffect } from 'react';
import { ShieldCheck, Lock, Unlock, Trash2, FileText, Sparkles, AlertCircle } from 'lucide-react';
import { EncryptedArchive, type ArchiveRecordMeta } from '../core/adapters/encrypted-archive.ts';
import type { TranslationDictionary } from '../core/i18n/index.ts';

interface EncryptedArchiveViewProps {
  t: TranslationDictionary;
  localeCode: string;
}

export function EncryptedArchiveView({ t: _t, localeCode }: EncryptedArchiveViewProps) {
  const [archives, setArchives] = useState<ArchiveRecordMeta[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [archiveId, setArchiveId] = useState<string>('');
  const [archiveContent, setArchiveContent] = useState<string>('');
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>('');
  const [message, setMessage] = useState<string | null>(null);

  const loadArchives = async () => {
    try {
      setLoading(true);
      const list = await EncryptedArchive.list();
      setArchives(list);
    } catch (err) {
      console.error('Failed to load archives:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArchives();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewText(null);
    setPreviewName('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveId.trim() || !archiveContent.trim()) return;
    try {
      const blob = new Blob([archiveContent], { type: 'text/plain;charset=utf-8' });
      await EncryptedArchive.save(archiveId.trim(), blob);
      setMessage(
        localeCode === 'fa'
          ? 'آرشیو رمزنگاری‌شده با موفقیت در IndexedDB ذخیره شد.'
          : 'Encrypted archive saved successfully in IndexedDB.'
      );
      setArchiveId('');
      setArchiveContent('');
      await loadArchives();
    } catch (err) {
      console.error('Archive save failed:', err);
      setMessage(
        localeCode === 'fa' ? 'خطا در ذخیره‌سازی آرشیو.' : 'Error saving archive.'
      );
    }
  };

  const handleLoad = async (id: string) => {
    try {
      const blob = await EncryptedArchive.load(id);
      if (!blob) return;
      clearPreview();
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setPreviewName(id);
      if (blob.type.startsWith('text/') || blob.type === 'application/json' || !blob.type) {
        setPreviewText(await blob.text());
      } else {
        setPreviewText(null);
      }
      setMessage(
        localeCode === 'fa'
          ? `آرشیو «${id}» با موفقیت رمزگشایی شد.`
          : `Archive "${id}" decrypted successfully.`
      );
    } catch (err) {
      console.error('Decryption failed:', err);
      setMessage(localeCode === 'fa' ? 'خطا در رمزگشایی آرشیو.' : 'Decryption error.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await EncryptedArchive.remove(id);
      if (previewName === id) clearPreview();
      await loadArchives();
      setMessage(
        localeCode === 'fa' ? `آرشیو «${id}» حذف شد.` : `Archive "${id}" removed.`
      );
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const isFa = localeCode === 'fa';

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="border-b border-[#D4AF37]/20 pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3.5 py-1 text-xs font-semibold text-[#D4AF37]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{isFa ? 'رمزنگاری محلی AES-GCM' : 'Local AES-GCM Encryption'}</span>
        </div>
        <h1 className="mt-3 font-luxury-display text-3xl sm:text-4xl font-bold text-[#FAF3E3]">
          {isFa ? 'آرشیو رمزنگاری‌شده محلی' : 'Encrypted Vault & Archive'}
        </h1>
        <p className="mt-2 text-base text-[#B8A98E] max-w-2xl leading-relaxed">
          {isFa
            ? 'اطلاعات حساس شما با الگوریتم AES-GCM در مرورگر (IndexedDB) رمزنگاری و نگهداری می‌شود. توجه امنیتی: چون کلید خام در همین IndexedDB ذخیره می‌شود، این سازوکار در برابر بررسی سطحی حافظه محافظت می‌کند و جایگزین امنیت در برابر XSS نیست.'
            : 'Sensitive records are encrypted locally in IndexedDB with AES-GCM. Note: because the raw key is also stored in IndexedDB, this protects against casual inspection rather than same-origin XSS.'}
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 flex items-center gap-3 text-sm text-[#F0DEC0]">
          <Sparkles className="h-5 w-5 text-[#D4AF37] shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-6 shadow-xl space-y-6">
          <h2 className="text-lg font-bold text-[#FAF3E3] flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#D4AF37]" />
            <span>{isFa ? 'افزودن سند رمزنگاری‌شده' : 'Encrypt & Store'}</span>
          </h2>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#B8A98E] mb-1.5">
                {isFa ? 'شناسه سند (ID)' : 'Document Identifier'}
              </label>
              <input
                type="text"
                value={archiveId}
                onChange={(e) => setArchiveId(e.target.value)}
                placeholder={isFa ? 'مثال: confidential_notes_1' : 'e.g. confidential_notes_1'}
                required
                className="w-full min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-4 text-sm text-[#FAF3E3] placeholder-[#8E816C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B8A98E] mb-1.5">
                {isFa ? 'محتوای متنی / داده‌های محرمانه' : 'Confidential Data / Content'}
              </label>
              <textarea
                value={archiveContent}
                onChange={(e) => setArchiveContent(e.target.value)}
                placeholder={isFa ? 'اطلاعات خصوصی، یادداشت‌ها یا تنظیمات...' : 'Private notes, formulas, or settings...'}
                rows={5}
                required
                className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#12100E] p-4 text-sm text-[#FAF3E3] placeholder-[#8E816C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] text-[#09090B] font-semibold text-sm shadow-lg hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              <span>{isFa ? 'رمزنگاری و ذخیره در آرشیو' : 'Encrypt & Save to Archive'}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-6 shadow-xl space-y-6">
          <h2 className="text-lg font-bold text-[#FAF3E3] flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
              <span>{isFa ? 'آرشیوهای رمزنگاری‌شده فعال' : 'Encrypted Vault Records'}</span>
            </span>
            <span className="text-xs font-normal text-[#B8A98E]">
              {archives.length} {isFa ? 'مورد' : 'records'}
            </span>
          </h2>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#B8A98E]">
              {isFa ? 'در حال بارگذاری آرشیو امن...' : 'Loading secure vault...'}
            </div>
          ) : archives.length === 0 ? (
            <div className="py-16 text-center rounded-xl border border-dashed border-[#D4AF37]/20 p-8 space-y-3">
              <AlertCircle className="h-8 w-8 text-[#8E816C] mx-auto" />
              <p className="text-sm text-[#B8A98E]">
                {isFa ? 'هیچ سند رمزنگاری‌شده‌ای در آرشیو یافت نشد.' : 'No encrypted records found in vault.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pe-1">
              {archives.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-[#D4AF37]/20 bg-[#12100E] p-4 flex items-center justify-between gap-4 hover:border-[#D4AF37]/45 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold text-[#FAF3E3] truncate flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#D4AF37] shrink-0" />
                      <span>{rec.id}</span>
                    </div>
                    <div className="text-xs text-[#B8A98E] flex flex-wrap gap-x-4 gap-y-1">
                      <span>{rec.size} bytes</span>
                      <span>{rec.type || 'application/octet-stream'}</span>
                    </div>
                    <div className="text-[10px] text-[#8E816C]">
                      {new Date(rec.ts).toLocaleString(localeCode === 'fa' ? 'fa-IR' : 'en-US')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoad(rec.id)}
                      className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#191612] text-xs font-medium text-[#FAF3E3] hover:bg-[#D4AF37]/20 transition-colors cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5 text-[#D4AF37]" />
                      <span>{isFa ? 'رمزگشایی' : 'Decrypt'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rec.id)}
                      className="min-h-[38px] p-2.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                      title={isFa ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {previewUrl && (
            <div className="mt-4 p-4 rounded-xl border border-[#D4AF37]/40 bg-[#12100E] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#D4AF37] flex items-center gap-1.5">
                  <Unlock className="h-4 w-4" />
                  <span>
                    {isFa ? `خروجی رمزگشایی‌شده: ${previewName}` : `Decrypted Preview: ${previewName}`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={clearPreview}
                  className="text-xs text-[#B8A98E] hover:text-[#FAF3E3] cursor-pointer"
                >
                  {isFa ? 'بستن' : 'Close'}
                </button>
              </div>
              {previewText !== null ? (
                <pre className="p-3 rounded-lg bg-[#09090B] border border-[#D4AF37]/20 text-sm text-[#FAF3E3] font-mono whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                  {previewText}
                </pre>
              ) : (
                <p className="text-xs text-[#B8A98E]">
                  {isFa
                    ? 'پیش‌نمایش متنی برای این نوع فایل موجود نیست؛ می‌توانید فایل را دانلود کنید.'
                    : 'Text preview is unavailable for binary records; download to inspect.'}
                </p>
              )}
              <div className="flex justify-end">
                <a
                  href={previewUrl}
                  download={previewName || 'decrypted_document.txt'}
                  className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#09090B] text-xs font-semibold hover:opacity-90"
                >
                  {isFa ? 'دانلود فایل رمزگشایی‌شده' : 'Download Decrypted File'}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
