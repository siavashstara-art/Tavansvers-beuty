import { useState, useEffect } from 'react';
import { Database, Plus, Trash2, UserCheck, Sparkles, AlertCircle } from 'lucide-react';
import { BeautyProfile, type BeautyProfileRecord } from '../core/adapters/beauty-profile.ts';
import type { TranslationDictionary } from '../core/i18n/index.ts';

interface BeautyProfilesViewProps {
  t: TranslationDictionary;
  localeCode: string;
}

export function BeautyProfilesView({ t: _t, localeCode }: BeautyProfilesViewProps) {
  const [profiles, setProfiles] = useState<BeautyProfileRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [profileName, setProfileName] = useState<string>('');
  const [profileStyle, setProfileStyle] = useState<string>('natural-glow');
  const [skinTone, setSkinTone] = useState<string>('ivory');
  const [blushLevel, setBlushLevel] = useState<number>(30);
  const [lipstickColor, setLipstickColor] = useState<string>('#C54B6C');
  const [message, setMessage] = useState<string | null>(null);

  const loadProfiles = async () => {
    try {
      setLoading(true);
      const list = await BeautyProfile.list();
      setProfiles(list);
    } catch (err) {
      console.error('Failed to load profiles:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    try {
      const params = {
        style: profileStyle,
        skinTone,
        blushLevel,
        lipstickColor,
        createdAt: new Date().toISOString(),
      };
      await BeautyProfile.save(profileName.trim(), params);
      setMessage(localeCode === 'fa' ? 'پروفایل زیبایی با موفقیت در IndexedDB ذخیره شد.' : 'Beauty profile saved successfully in IndexedDB.');
      setProfileName('');
      loadProfiles();
    } catch (err) {
      console.error('Save failed:', err);
      setMessage(localeCode === 'fa' ? 'خطا در ذخیره‌سازی پروفایل.' : 'Error saving profile.');
    }
  };

  const handleDelete = async (name: string) => {
    try {
      await BeautyProfile.remove(name);
      loadProfiles();
      setMessage(localeCode === 'fa' ? `پروفایل «${name}» حذف شد.` : `Profile "${name}" removed.`);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleSelect = (p: BeautyProfileRecord) => {
    setProfileName(p.name);
    setProfileStyle(p.params.style || 'natural-glow');
    setSkinTone(p.params.skinTone || 'ivory');
    setBlushLevel(p.params.blushLevel ?? 30);
    setLipstickColor(p.params.lipstickColor || '#C54B6C');
    setMessage(localeCode === 'fa' ? `بارگذاری تنظیمات «${p.name}»` : `Loaded settings for "${p.name}"`);
  };

  const isFa = localeCode === 'fa';

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-[#D4AF37]/20 pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3.5 py-1 text-xs font-semibold text-[#D4AF37]">
          <Database className="h-3.5 w-3.5" />
          <span>{isFa ? 'ذخیره‌سازی محلی IndexedDB' : 'Local IndexedDB Storage'}</span>
        </div>
        <h1 className="mt-3 font-luxury-display text-3xl sm:text-4xl font-bold text-[#FAF3E3]">
          {isFa ? 'مدیریت پروفایل‌های زیبایی' : 'Beauty Profiles Vault'}
        </h1>
        <p className="mt-2 text-base text-[#B8A98E] max-w-2xl leading-relaxed">
          {isFa
            ? 'تنظیمات شخصی‌سازی چهره، آرایش و استایل شما کاملاً به صورت محلی در مرورگر (IndexedDB) بدون هیچ‌گونه ارسال به سرور ذخیره می‌شود.'
            : 'Your facial, makeup, and styling presets are securely stored locally in your browser via IndexedDB with zero server dependency.'}
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 flex items-center gap-3 text-sm text-[#F0DEC0]">
          <Sparkles className="h-5 w-5 text-[#D4AF37] shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Creator Form */}
        <div className="lg:col-span-5 rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-6 shadow-xl space-y-6">
          <h2 className="text-lg font-bold text-[#FAF3E3] flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[#D4AF37]" />
            <span>{isFa ? 'ثبت / ویرایش پروفایل' : 'Save Beauty Profile'}</span>
          </h2>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#B8A98E] mb-1.5">
                {isFa ? 'نام پروفایل (کلیدتاک)' : 'Profile Name'}
              </label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder={isFa ? 'مثال: عروس کلاسیک، استایل مهمانی...' : 'e.g. Classic Evening, Natural Glow...'}
                required
                className="w-full min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-4 text-sm text-[#FAF3E3] placeholder-[#8E816C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B8A98E] mb-1.5">
                {isFa ? 'سبک آرایش و زیبایی' : 'Beauty Style'}
              </label>
              <select
                value={profileStyle}
                onChange={(e) => setProfileStyle(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-4 text-sm text-[#FAF3E3] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="natural-glow">{isFa ? 'درخشش طبیعی (Natural Glow)' : 'Natural Glow'}</option>
                <option value="glamorous-evening">{isFa ? 'مجلسی لوکس (Glamorous Evening)' : 'Glamorous Evening'}</option>
                <option value="modern-minimal">{isFa ? 'مینیمال مدرن (Modern Minimal)' : 'Modern Minimal'}</option>
                <option value="classic-paris">{isFa ? 'کلاسیک پاریسی (Classic Paris)' : 'Classic Paris'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B8A98E] mb-1.5">
                {isFa ? 'تناژ پوست (Skin Tone)' : 'Skin Tone'}
              </label>
              <select
                value={skinTone}
                onChange={(e) => setSkinTone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#12100E] px-4 text-sm text-[#FAF3E3] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="ivory">{isFa ? 'عاجی / روشن (Ivory)' : 'Ivory'}</option>
                <option value="beige">{isFa ? 'بژ / طبیعی (Beige)' : 'Beige'}</option>
                <option value="olive">{isFa ? 'زیتونی (Olive)' : 'Olive'}</option>
                <option value="bronze">{isFa ? 'برنزه (Bronze)' : 'Bronze'}</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#B8A98E] mb-1.5">
                <span>{isFa ? 'شدت رژگونه (Blush Intensity)' : 'Blush Intensity'}</span>
                <span>{blushLevel}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={blushLevel}
                onChange={(e) => setBlushLevel(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B8A98E] mb-1.5">
                {isFa ? 'رنگ رژلب (Lipstick Color)' : 'Lipstick Color'}
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={lipstickColor}
                  onChange={(e) => setLipstickColor(e.target.value)}
                  className="h-11 w-16 rounded-xl border border-[#D4AF37]/35 bg-[#12100E] cursor-pointer p-1"
                />
                <span className="text-sm font-mono text-[#FAF3E3]">{lipstickColor}</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0DEC0] text-[#09090B] font-semibold text-sm shadow-lg hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{isFa ? 'ذخیره در IndexedDB' : 'Save to IndexedDB'}</span>
            </button>
          </form>
        </div>

        {/* Profiles List */}
        <div className="lg:col-span-7 rounded-2xl border border-[#D4AF37]/25 bg-[#0D0B09] p-6 shadow-xl space-y-6">
          <h2 className="text-lg font-bold text-[#FAF3E3] flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#D4AF37]" />
              <span>{isFa ? 'پروفایل‌های ذخیره‌شده' : 'Saved Profiles'}</span>
            </span>
            <span className="text-xs font-normal text-[#B8A98E]">
              {profiles.length} {isFa ? 'مورد' : 'saved'}
            </span>
          </h2>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#B8A98E]">
              {isFa ? 'در حال بارگذاری از دیتابیس محلی...' : 'Loading from local database...'}
            </div>
          ) : profiles.length === 0 ? (
            <div className="py-16 text-center rounded-xl border border-dashed border-[#D4AF37]/20 p-8 space-y-3">
              <AlertCircle className="h-8 w-8 text-[#8E816C] mx-auto" />
              <p className="text-sm text-[#B8A98E]">
                {isFa ? 'هنوز هیچ پروفایل زیبایی در IndexedDB ثبت نشده است.' : 'No beauty profiles saved in IndexedDB yet.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {profiles.map((p) => (
                <div
                  key={p.name}
                  className="rounded-xl border border-[#D4AF37]/20 bg-[#12100E] p-4 flex items-center justify-between gap-4 hover:border-[#D4AF37]/45 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold text-[#FAF3E3] truncate">{p.name}</div>
                    <div className="text-xs text-[#B8A98E] flex flex-wrap gap-x-3 gap-y-1">
                      <span>Style: {p.params.style}</span>
                      <span>Skin: {p.params.skinTone}</span>
                      <span>Blush: {p.params.blushLevel}%</span>
                    </div>
                    <div className="text-[10px] text-[#8E816C]">
                      {new Date(p.updated).toLocaleString(localeCode === 'fa' ? 'fa-IR' : 'en-US')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelect(p)}
                      className="min-h-[38px] px-3 rounded-lg border border-[#D4AF37]/35 bg-[#191612] text-xs font-medium text-[#FAF3E3] hover:bg-[#D4AF37]/20 transition-colors cursor-pointer"
                    >
                      {isFa ? 'بارگذاری' : 'Load'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.name)}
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
        </div>
      </div>
    </div>
  );
}
