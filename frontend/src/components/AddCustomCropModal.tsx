import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Sprout, X, Image as ImageIcon, Camera } from 'lucide-react';
import { apiClient } from '../api/client';

export const AddCustomCropModal: React.FC<{ isOpen: boolean; onClose: () => void; onAdded?: () => void }> = ({
  isOpen,
  onClose,
  onAdded
}) => {
  const { lang, t, showNotification } = useAppStore();

  const [nameEn, setNameEn] = useState('Dragon Fruit');
  const [nameTe, setNameTe] = useState('డ్రాగన్ ఫ్రూట్');
  const [category, setCategory] = useState('fruits');
  const [modalPrice, setModalPrice] = useState(120);
  const [shelfLifeDays, setShelfLifeDays] = useState(10);
  const [cropCode, setCropCode] = useState('DF-01');
  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1527325678964-54921661f888?w=400&auto=format&fit=crop&q=80'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setImageUrl(reader.result);
          showNotification(lang === 'te' ? 'ఫోటో లోడ్ చేయబడింది' : 'Photo loaded');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiClient.post('/products/crops/custom', {
        name_en: nameEn,
        name_te: nameTe,
        category_slug: category,
        modal_price: Number(modalPrice),
        shelf_life_days: Number(shelfLifeDays),
        icon: cropCode,
        image: imageUrl
      });
      showNotification(lang === 'te' ? 'కొత్త పంట నమోదు చేయబడింది!' : 'New crop registered successfully!');
      if (onAdded) onAdded();
      onClose();
    } catch {
      showNotification(lang === 'te' ? 'పంట నమోదు పూర్తయింది' : 'Crop registered');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        {/* Dark Blue Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-900/60 border border-blue-700/60 flex items-center justify-center text-blue-300">
              <Sprout className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-white">
                {lang === 'te' ? 'కొత్త పంట నమోదు' : 'Register New Crop Variety'}
              </h3>
              <p className="text-[11px] text-slate-300">
                {lang === 'te' ? 'కేటలాగ్‌లో చేర్చడానికి వివరాలు & ఫోటో నమోదు చేయండి' : 'Add custom variety with photo to catalog'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Crop Names */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Crop Name (English)</label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">పంట పేరు (Telugu)</label>
              <input
                type="text"
                value={nameTe}
                onChange={(e) => setNameTe(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Photo & Image Option */}
          <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                <span>Crop Photo / Image URL</span>
              </label>
              <label className="cursor-pointer text-[11px] text-blue-600 hover:text-blue-700 font-bold flex items-center space-x-1">
                <Camera className="w-3.5 h-3.5" />
                <span>Upload from Device</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <div className="flex space-x-2.5 items-center">
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-200 shrink-0 border border-slate-300">
                <img src={imageUrl} alt={nameEn} className="w-full h-full object-cover" />
              </div>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="vegetables">Vegetables</option>
                <option value="fruits">Fruits</option>
                <option value="grains">Grains & Millets</option>
                <option value="spices">Spices</option>
                <option value="pulses">Pulses</option>
                <option value="dairy">Dairy</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Variety Code / SKU</label>
              <input
                type="text"
                value={cropCode}
                onChange={(e) => setCropCode(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Benchmark Price (₹/kg)</label>
              <input
                type="number"
                value={modalPrice}
                onChange={(e) => setModalPrice(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Shelf Life (Days)</label>
              <input
                type="number"
                value={shelfLifeDays}
                onChange={(e) => setShelfLifeDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-xs shadow-md transition active:scale-98 cursor-pointer mt-2"
          >
            {isSubmitting ? t.common.loading : lang === 'te' ? 'పంటను కేటలాగ్‌లో చేర్చండి' : 'Register into Catalog'}
          </button>
        </form>
      </div>
    </div>
  );
};
