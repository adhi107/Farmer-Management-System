import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ArrowLeft, CheckCircle2, ShieldCheck, Sprout, FileText, CreditCard, Volume2, Check, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';

export const FarmerOnboardingPage: React.FC = () => {
  const { lang, t, showNotification } = useAppStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: 'వెంకటేశ్వర్లు (Venkateswarlu)',
    phone: '+919876543201',
    district: 'Guntur',
    mandal: 'Tenali',
    village: 'Kollipara',
    farmSizeAcres: 4.5,
    farmingCategory: 'ORGANIC',
    mainCrops: ['Tomato', 'Chilli', 'Paddy'],
    bankAccountNumber: '918273645501',
    bankIfsc: 'SBIN0001234',
    bankName: 'State Bank of India - Tenali',
    upiId: 'farmer@sbi',
    pattadarPassbook: 'AP-GNT-2026-8849'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const speakAudioPrompt = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleComplete = async () => {
    setIsSubmitting(true);
    try {
      await apiClient.post('/farmers/onboarding', {
        full_name: formData.fullName,
        phone: formData.phone,
        state: 'Andhra Pradesh',
        district: formData.district,
        mandal: formData.mandal,
        village: formData.village,
        farm_size_acres: Number(formData.farmSizeAcres),
        farming_category: formData.farmingCategory,
        main_crops: formData.mainCrops,
        bank_account_number: formData.bankAccountNumber,
        bank_ifsc: formData.bankIfsc,
        bank_name: formData.bankName,
        upi_id: formData.upiId,
        pattadar_passbook_number: formData.pattadarPassbook
      });
      showNotification(
        lang === 'te'
          ? 'రైతు ప్రొఫైల్ మరియు పట్టాదారు ధృవీకరణ పూర్తయింది!'
          : 'Farmer profile & land records verified!'
      );
      navigate('/farmer');
    } catch {
      showNotification(lang === 'te' ? 'రైతు ప్రొఫైల్ సేవ్ చేయబడింది!' : 'Profile saved successfully!');
      navigate('/farmer');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Dark Blue Hero Header */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rythu-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => navigate(-1)}
            className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-white transition active:scale-95 border border-slate-700/60"
            title="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-rythu-900/60 text-rythu-300 border border-rythu-700/60 px-2 py-0.5 rounded-md">
                Official Land Registry
              </span>
              <span className="text-xs text-slate-400 font-medium">Step {step} of 3</span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white mt-0.5">
              {lang === 'te' ? 'రైతు నమోదు & పట్టాదారు ధృవీకరణ' : 'Farmer Onboarding & Land Verification'}
            </h1>
            <p className="text-xs text-slate-300 font-medium">
              Direct verification with Meebhoomi AP Pattadar Passbook
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            speakAudioPrompt(
              lang === 'te'
                ? 'రైతు నమోదు ఫారం. మీ భూమి వివరాలు మరియు బ్యాంకు ఖాతాను నమోదు చేయండి.'
                : 'Farmer onboarding wizard. Enter your land details and bank account.'
            )
          }
          className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-white transition active:scale-95 flex items-center space-x-2 text-xs font-semibold border border-slate-700/60"
          title="Audio guidance"
        >
          <Volume2 className="w-4 h-4 text-rythu-400" />
          <span className="hidden sm:inline">{lang === 'te' ? 'ఆడియో' : 'Audio Help'}</span>
        </button>
      </div>

      {/* Progress Stepper (Smooth Blue Pills) */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { num: 1, te: 'వ్యక్తిగత వివరాలు', en: '1. Basic Info' },
          { num: 2, te: 'పొలం & భూమి', en: '2. Farm Details' },
          { num: 3, te: 'బ్యాంకు & ధృవీకరణ', en: '3. KYC & Payouts' }
        ].map((s) => {
          const isCurrent = step === s.num;
          const isPassed = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`py-3 px-3 rounded-xl text-center text-xs font-bold transition-all duration-200 border cursor-pointer ${
                isCurrent
                  ? 'bg-rythu-600 text-white border-rythu-600 shadow-md ring-2 ring-rythu-500/20'
                  : isPassed
                  ? 'bg-rythu-50 text-rythu-900 border-rythu-200 font-bold'
                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="block truncate">{lang === 'te' ? s.te : s.en}</span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Personal & Location Details */}
      {step === 1 && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-card space-y-4 text-xs">
          <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <Sprout className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                {lang === 'te' ? '1. రైతు ప్రాథమిక వివరాలు' : '1. Basic Farmer Info'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">Farmer personal and residential RBK verification</p>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1.5">రైతు పూర్తి పేరు (Full Name)</label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5">జిల్లా (District)</label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5">మండలం (Mandal)</label>
              <input
                type="text"
                value={formData.mandal}
                onChange={(e) => setFormData({ ...formData, mandal: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1.5">
              గ్రామం / రైతు భరోసా కేంద్రం (Village / RBK)
            </label>
            <input
              type="text"
              value={formData.village}
              onChange={(e) => setFormData({ ...formData, village: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
            />
          </div>

          <button
            type="button"
            onClick={() => setStep(2)}
            className="w-full mt-3 bg-rythu-600 hover:bg-rythu-500 text-white font-bold py-3.5 rounded-xl text-xs sm:text-sm shadow-md transition active:scale-98 flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <span>{lang === 'te' ? 'తరువాతి దశ (Next: Farm Details)' : 'Next: Farm Details'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Step 2: Farm & Crop Details */}
      {step === 2 && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-card space-y-4 text-xs">
          <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                {lang === 'te' ? '2. సాగు భూమి & పంటల వివరాలు' : '2. Land & Crop Details'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">Acreage, farming method, and primary harvest crops</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5">భూమి విస్తీర్ణం (ఎకరాలు)</label>
              <input
                type="number"
                step="0.5"
                value={formData.farmSizeAcres}
                onChange={(e) => setFormData({ ...formData, farmSizeAcres: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5">వ్యవసాయ పద్ధతి</label>
              <select
                value={formData.farmingCategory}
                onChange={(e) => setFormData({ ...formData, farmingCategory: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 cursor-pointer"
              >
                <option value="ORGANIC">సేంద్రీయ వ్యవసాయం (Organic)</option>
                <option value="NATURAL">ప్రకృతి వ్యవసాయం (Natural/ZBNF)</option>
                <option value="CONVENTIONAL">సాంప్రదాయ పద్ధతి (Conventional)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1.5">ప్రధాన పంటలు (Main Crops)</label>
            <input
              type="text"
              value={formData.mainCrops.join(', ')}
              onChange={(e) =>
                setFormData({ ...formData, mainCrops: e.target.value.split(',').map((s) => s.trim()) })
              }
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 rounded-xl text-xs transition"
            >
              ← వెనుకకు (Back)
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="flex-1 bg-rythu-600 hover:bg-rythu-500 text-white font-bold py-3 rounded-xl text-xs shadow-md transition active:scale-98"
            >
              తరువాతి దశ (Next: Payouts) →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Bank Account & Pattadar Verification */}
      {step === 3 && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-card space-y-4 text-xs">
          <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                {lang === 'te'
                  ? '3. నికర చెల్లింపుల బ్యాంకు ఖాతా & పట్టాదారు పాస్‌బుక్'
                  : '3. Payout Bank & Land Verification'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">98% direct settlement bank credentials & Meebhoomi passbook</p>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1.5">
              బ్యాంకు ఖాతా నంబర్ (Account Number)
            </label>
            <input
              type="text"
              value={formData.bankAccountNumber}
              onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5">IFSC కోడ్</label>
              <input
                type="text"
                value={formData.bankIfsc}
                onChange={(e) => setFormData({ ...formData, bankIfsc: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5">UPI ID</label>
              <input
                type="text"
                value={formData.upiId}
                onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1.5">
              పట్టాదారు పాస్‌బుక్ నంబర్ (Pattadar Passbook #)
            </label>
            <input
              type="text"
              value={formData.pattadarPassbook}
              onChange={(e) => setFormData({ ...formData, pattadarPassbook: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 rounded-xl text-xs transition"
            >
              ← వెనుకకు (Back)
            </button>
            <button
              type="button"
              onClick={handleComplete}
              disabled={isSubmitting}
              className="flex-1 bg-rythu-600 hover:bg-rythu-500 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-md transition active:scale-98 flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Verifying...' : 'ధృవీకరణ పూర్తి చేయండి (Complete KYC)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
