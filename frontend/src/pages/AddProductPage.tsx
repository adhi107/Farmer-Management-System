import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  ArrowLeft,
  PlusCircle,
  Clock,
  ShieldCheck,
  Check,
  Volume2,
  Sprout,
  Upload,
  Image as ImageIcon,
  Camera,
  Sparkles,
  MapPin
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { AddCustomCropModal } from '../components/AddCustomCropModal';

export const AddProductPage: React.FC = () => {
  const { lang, t, showNotification, user, addProduct } = useAppStore();
  const navigate = useNavigate();

  const [isCustomCropOpen, setIsCustomCropOpen] = useState(false);

  // Agricultural presets with verified high-definition produce photography
  const [cropPresets] = useState([
    // Vegetables
    {
      slug: 'vegetables',
      name_en: 'Tomatoes',
      name_te: 'నాటు టమాటాలు',
      modalRate: 22,
      shelfDays: 5,
      tag: 'VEG',
      image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&auto=format&fit=crop&q=80',
      advice_te: '12-15°C చల్లని ప్రదేశంలో ఉంచండి',
      advice_en: 'Keep at 12-15°C in cool shade'
    },
    {
      slug: 'vegetables',
      name_en: 'Red Chillies',
      name_te: 'గుంటూరు ఎండు మిర్చి',
      modalRate: 165,
      shelfDays: 180,
      tag: 'VEG',
      image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=400&auto=format&fit=crop&q=80',
      advice_te: 'గాలి చొరబడని పొడి సంచులలో ఉంచండి',
      advice_en: 'Store in dry airtight bags'
    },
    {
      slug: 'vegetables',
      name_en: 'Onions',
      name_te: 'ఎర్ర ఉల్లిపాయలు',
      modalRate: 28,
      shelfDays: 35,
      tag: 'VEG',
      image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=400&auto=format&fit=crop&q=80',
      advice_te: 'పొడి, గాలి ఆడే సంచులలో ఉంచండి',
      advice_en: 'Store in ventilated mesh bags'
    },
    {
      slug: 'vegetables',
      name_en: 'Brinjal',
      name_te: 'గుత్తి వంకాయలు',
      modalRate: 32,
      shelfDays: 4,
      tag: 'VEG',
      image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&auto=format&fit=crop&q=80',
      advice_te: 'చల్లని ప్రదేశంలో ఉంచండి',
      advice_en: 'Keep in cool shade'
    },
    {
      slug: 'vegetables',
      name_en: 'Gongura',
      name_te: 'గుంటూరు గోంగూర',
      modalRate: 18,
      shelfDays: 2,
      tag: 'VEG',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&auto=format&fit=crop&q=80',
      advice_te: '2 రోజులలోపు వాడండి',
      advice_en: 'Best used within 48 hours'
    },
    {
      slug: 'vegetables',
      name_en: 'Bhendi',
      name_te: 'లేత బెండకాయలు',
      modalRate: 35,
      shelfDays: 3,
      tag: 'VEG',
      image: 'https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?w=400&auto=format&fit=crop&q=80',
      advice_te: 'తేమ లేని పొడి బుట్టలో ఉంచండి',
      advice_en: 'Keep in dry basket'
    },
    {
      slug: 'vegetables',
      name_en: 'Potatoes',
      name_te: 'బంగాళాదుంపలు',
      modalRate: 26,
      shelfDays: 45,
      tag: 'VEG',
      image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&auto=format&fit=crop&q=80',
      advice_te: 'చీకటి, చల్లని ప్రదేశంలో ఉంచండి',
      advice_en: 'Store in dark cool place'
    },

    // Fruits
    {
      slug: 'fruits',
      name_en: 'Banganapalli Mango',
      name_te: 'బంగినపల్లి మామిడి',
      modalRate: 75,
      shelfDays: 8,
      tag: 'FRU',
      image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=400&auto=format&fit=crop&q=80',
      advice_te: 'గది ఉష్ణోగ్రత వద్ద ఉంచండి',
      advice_en: 'Ripen at room temperature'
    },
    {
      slug: 'fruits',
      name_en: 'Sweet Papaya',
      name_te: 'తీపి బొప్పాయి',
      modalRate: 25,
      shelfDays: 5,
      tag: 'FRU',
      image: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=400&auto=format&fit=crop&q=80',
      advice_te: 'చల్లని ప్రదేశంలో ఉంచండి',
      advice_en: 'Store in cool ventilated space'
    },
    {
      slug: 'fruits',
      name_en: 'Country Banana',
      name_te: 'అమృతపాణి అరటి',
      modalRate: 40,
      shelfDays: 6,
      tag: 'FRU',
      image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&auto=format&fit=crop&q=80',
      advice_te: 'గది ఉష్ణోగ్రత వద్ద ఉంచండి',
      advice_en: 'Keep hung at room temp'
    },
    {
      slug: 'fruits',
      name_en: 'Fresh Guava',
      name_te: 'తెల్ల జామకాయలు',
      modalRate: 35,
      shelfDays: 6,
      tag: 'FRU',
      image: 'https://images.unsplash.com/photo-1536511135773-61e3ba8fc586?w=400&auto=format&fit=crop&q=80',
      advice_te: 'చల్లని ప్రదేశంలో ఉంచండి',
      advice_en: 'Store in cool container'
    },

    // Grains & Millets
    {
      slug: 'grains',
      name_en: 'Sona Masoori Rice',
      name_te: 'సోనా మసూరి బియ్యం',
      modalRate: 52,
      shelfDays: 365,
      tag: 'GRN',
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&auto=format&fit=crop&q=80',
      advice_te: 'తేమ లేని డబ్బాల్లో ఉంచండి',
      advice_en: 'Store in dry airtight bins'
    },
    {
      slug: 'grains',
      name_en: 'Ragi Millets',
      name_te: 'రాగులు',
      modalRate: 45,
      shelfDays: 300,
      tag: 'GRN',
      image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&auto=format&fit=crop&q=80',
      advice_te: 'పొడి వాతావరణంలో భద్రపరచండి',
      advice_en: 'Keep in dry container'
    },

    // Pulses & Spices
    {
      slug: 'pulses',
      name_en: 'Toor Dal',
      name_te: 'కందిపప్పు',
      modalRate: 145,
      shelfDays: 240,
      tag: 'PLS',
      image: 'https://images.unsplash.com/photo-1585996746979-5ee4f710e08d?w=400&auto=format&fit=crop&q=80',
      advice_te: 'పొడి జార్‌లో భద్రపరచండి',
      advice_en: 'Store in dry sealed container'
    },
    {
      slug: 'spices',
      name_en: 'Turmeric',
      name_te: 'పసుపు కొమ్ములు',
      modalRate: 130,
      shelfDays: 365,
      tag: 'SPC',
      image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&auto=format&fit=crop&q=80',
      advice_te: 'పొడి సంచులలో ఉంచండి',
      advice_en: 'Store in dry burlap sacks'
    },

    // Dairy
    {
      slug: 'dairy',
      name_en: 'Pure Buffalo Ghee',
      name_te: 'నాటు గేదె నెయ్యి',
      modalRate: 650,
      shelfDays: 120,
      tag: 'DRY',
      image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&auto=format&fit=crop&q=80',
      advice_te: 'పొడి గ్లాస్ జార్‌లో ఉంచండి',
      advice_en: 'Keep in airtight glass jar'
    }
  ]);

  const [selectedCrop, setSelectedCrop] = useState(cropPresets[0]);
  const [productImage, setProductImage] = useState<string>(cropPresets[0].image);
  const [isCustomImage, setIsCustomImage] = useState<boolean>(false);
  const [quantity, setQuantity] = useState<number>(200);
  const [unit, setUnit] = useState<string>('kg');
  const [price, setPrice] = useState<number>(24);
  const [minReservePrice, setMinReservePrice] = useState<number>(20);
  const [shelfDays, setShelfDays] = useState<number>(5);
  const [qualityGrade, setQualityGrade] = useState<string>('Grade A Premium');
  const [isOrganic, setIsOrganic] = useState<boolean>(true);
  const [harvestDate, setHarvestDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [farmLocation, setFarmLocation] = useState<string>('Tenali, Guntur District');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live calculation: Gross, 2% platform fee, Net Farmer Payout
  const gross = quantity * price;
  const platformFee = Math.round((gross * 0.02) * 100) / 100;
  const netFarmerEarning = Math.round((gross - platformFee) * 100) / 100;

  const handleSelectPreset = (preset: typeof cropPresets[0]) => {
    setSelectedCrop(preset);
    if (!isCustomImage) {
      setProductImage(preset.image);
    }
    setPrice(preset.modalRate);
    setMinReservePrice(Math.round(preset.modalRate * 0.85));
    setShelfDays(preset.shelfDays);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setProductImage(reader.result);
          setIsCustomImage(true);
          showNotification(lang === 'te' ? 'పంట ఫోటో విజయవంతంగా అప్‌లోడ్ చేయబడింది!' : 'Crop photo uploaded successfully!');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const speakAudioPrompt = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        name_en: selectedCrop.name_en,
        name_te: selectedCrop.name_te,
        category_slug: selectedCrop.slug,
        total_quantity: Number(quantity),
        unit: unit,
        price_per_unit: Number(price),
        quality_grade: qualityGrade,
        organic_certified: isOrganic,
        shelf_life_days: Number(shelfDays),
        storage_advice_en: selectedCrop.advice_en,
        storage_advice_te: selectedCrop.advice_te,
        farm_location_name: farmLocation,
        district: user.district || 'Guntur',
        images: productImage ? [productImage] : []
      };

      const { data } = await apiClient.post('/products/', payload);
      addProduct({
        id: data.id,
        farmer_id: user.userId,
        farmer_name: user.fullName || data.farmer_name,
        name_en: payload.name_en,
        name_te: payload.name_te,
        category_slug: payload.category_slug,
        farm_location_name: payload.farm_location_name,
        district: payload.district,
        variety: data.variety || 'Standard',
        price_per_unit: payload.price_per_unit,
        benchmark_price: payload.price_per_unit,
        unit: payload.unit,
        available_quantity: data.available_quantity,
        reserved_quantity: data.reserved_quantity,
        shelf_life_days: payload.shelf_life_days,
        harvest_date: data.harvest_date,
        storage_advice_en: payload.storage_advice_en,
        storage_advice_te: payload.storage_advice_te,
        organic_certified: payload.organic_certified,
        quality_grade: payload.quality_grade,
        is_clearance_deal: data.is_clearance_deal,
        image: productImage || ''
      });
      showNotification(lang === 'te' ? 'పంట విజయవంతంగా నమోదైంది!' : 'Product listed successfully into market!');
      navigate('/farmer');
    } catch (err: any) {
      showNotification(err.response?.data?.detail || 'Failed to list product.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Dark Blue Header */}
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
                Direct Farm Registry
              </span>
              <span className="text-xs text-slate-400 font-medium">Tenant: {user.district || 'Guntur'} AMC</span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-0.5">
              {t.farmer.addNewProduce}
            </h1>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              {lang === 'te'
                ? 'పంటను ఎంచుకుని ఫోటో, ధర, పరిమాణం మరియు నిల్వ కాలం నమోదు చేయండి'
                : 'Select crop preset with HD photo, shelf life, and AP AMC benchmark guidance'}
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            speakAudioPrompt(
              lang === 'te'
                ? 'నమస్కారం. మీ పంటను ఎంచుకుని ఫోటో, పరిమాణం, ధర మరియు నిల్వ రోజులు నమోదు చేయండి.'
                : 'Select your crop, check photo, enter quantity, expected price, and shelf life days to list it.'
            )
          }
          className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-white transition active:scale-95 flex items-center space-x-2 text-xs font-semibold border border-slate-700/60"
        >
          <Volume2 className="w-4 h-4 text-rythu-400" />
          <span className="hidden sm:inline">{lang === 'te' ? 'ఆడియో సూచనలు' : 'Audio Help'}</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Step 1: Select Produce Preset with Real Produce Images */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-3.5">
          <div className="flex justify-between items-center">
            <div>
              <label className="text-sm font-bold text-slate-900">
                1. {lang === 'te' ? 'పంట రకాన్ని ఎంచుకోండి' : 'Choose Produce Preset with Photos'}
              </label>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Pre-configured AP varieties with real harvest photos & official AMC modal rates
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCustomCropOpen(true)}
              className="text-xs bg-rythu-600 hover:bg-rythu-500 text-white font-bold px-3.5 py-2 rounded-xl flex items-center space-x-1.5 transition active:scale-95 shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{lang === 'te' ? '+ కొత్త పంట నమోదు' : '+ Custom Crop'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-h-72 overflow-y-auto pr-1">
            {cropPresets.map((preset) => {
              const isSelected = selectedCrop.name_en === preset.name_en;
              return (
                <button
                  type="button"
                  key={preset.name_en}
                  onClick={() => handleSelectPreset(preset)}
                  className={`p-3 rounded-xl border text-left transition-all duration-200 flex items-center space-x-3 cursor-pointer ${
                    isSelected
                      ? 'border-rythu-600 bg-rythu-50/70 ring-2 ring-rythu-600 shadow-sm'
                      : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  {/* Real Produce Photo Thumbnail */}
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200 shadow-xs">
                    <img
                      src={preset.image}
                      alt={preset.name_en}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="overflow-hidden min-w-0">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 block truncate leading-tight">
                      {lang === 'te' ? preset.name_te : preset.name_en}
                    </span>
                    <span className="text-[11px] text-rythu-700 font-bold block mt-1">
                      Benchmark: ₹{preset.modalRate}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium block">
                      {preset.shelfDays}d shelf life
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dedicated Step: Product Photo & Custom Image Option */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <ImageIcon className="w-5 h-5 text-rythu-600" />
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  {lang === 'te' ? 'పంట ఫోటో & ఇమేజ్ నిర్వహణ' : 'Produce Photo & Real-Image Upload'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  High-quality photography builds trust with buyers and increases order conversions by 3x
                </p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-rythu-700 bg-rythu-50 px-2.5 py-1 rounded-md border border-rythu-200">
              Live Preview Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            {/* Live Interactive Product Card Preview */}
            <div className="sm:col-span-1">
              <span className="text-xs font-bold text-slate-700 block mb-2">Live Buyer View Preview:</span>
              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-card bg-white">
                <div className="relative h-40 w-full bg-slate-100">
                  <img
                    src={productImage}
                    alt={selectedCrop.name_en}
                    className="w-full h-full object-cover"
                    onError={(e: any) => {
                      e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div className="absolute top-2 left-2 bg-slate-950/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                    {qualityGrade}
                  </div>
                  {isOrganic && (
                    <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-xs text-rythu-800 text-[10px] font-bold px-2 py-0.5 rounded-md border border-rythu-200">
                      Organic
                    </div>
                  )}
                  <div className="absolute bottom-2 left-2 bg-slate-950/80 backdrop-blur-xs text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center">
                    <MapPin className="w-2.5 h-2.5 mr-1 text-rythu-300" />
                    {farmLocation}
                  </div>
                </div>
                <div className="p-3 space-y-1">
                  <p className="font-bold text-sm text-slate-900 leading-snug">
                    {lang === 'te' ? selectedCrop.name_te : selectedCrop.name_en}
                  </p>
                  <p className="text-xs text-rythu-700 font-extrabold">
                    ₹{price} / {unit}
                  </p>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>{shelfDays} Days Shelf Life</span>
                    <span className="font-semibold text-slate-800">{quantity} {unit} available</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Photo Controls: File Upload & Custom URL */}
            <div className="sm:col-span-2 space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
                  Option A: Upload Produce Photo from Device / Camera
                </label>
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-rythu-500 rounded-xl cursor-pointer bg-slate-50 hover:bg-rythu-50/50 transition">
                  <div className="flex items-center space-x-2 text-slate-600">
                    <Camera className="w-5 h-5 text-rythu-600" />
                    <span className="text-xs font-semibold text-slate-800">
                      Click to choose photo or take camera picture
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1">
                    Supports JPG, PNG, WebP up to 10MB
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Option B: Or Enter Image URL
                </label>
                <div className="flex space-x-2">
                  <input
                    type="url"
                    value={productImage}
                    onChange={(e) => {
                      setProductImage(e.target.value);
                      setIsCustomImage(true);
                    }}
                    placeholder="https://example.com/produce.jpg"
                    className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
                  />
                  {isCustomImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setProductImage(selectedCrop.image);
                        setIsCustomImage(false);
                      }}
                      className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                    >
                      Reset to Preset
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Step 2: Quantity & Unit Selector */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-3.5">
          <div className="flex justify-between items-center">
            <label className="text-sm font-bold text-slate-900">
              2. {t.farmer.quantityAvailable}
            </label>
            <span className="text-xs font-bold text-rythu-700 bg-rythu-50 px-2.5 py-1 rounded-md border border-rythu-200">
              {quantity} {unit} Total
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
              />
            </div>
            <div>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 cursor-pointer"
              >
                <option value="kg">kg</option>
                <option value="quintal">Quintal</option>
                <option value="ton">Ton</option>
                <option value="bag">Bag (50kg)</option>
                <option value="crate">Crate (25kg)</option>
                <option value="litre">Litre</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            {[50, 100, 250, 500, 1000].map((step) => (
              <button
                type="button"
                key={step}
                onClick={() => setQuantity(step)}
                className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition ${
                  quantity === step
                    ? 'bg-rythu-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {step} {unit}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Expected Selling Price */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-3.5">
          <div className="flex justify-between items-center">
            <label className="text-sm font-bold text-slate-900">
              3. {t.farmer.expectedPrice} / {unit}
            </label>
            <span className="text-xs text-slate-600 font-semibold bg-slate-100 px-2.5 py-1 rounded-md">
              AMC Benchmark: ₹{selectedCrop.modalRate}/{unit}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Asking Price per Unit
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(Math.max(1, Number(e.target.value)))}
                  className="w-full pl-8 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Minimum Reserve Price
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="1"
                  value={minReservePrice}
                  onChange={(e) => setMinReservePrice(Math.max(1, Number(e.target.value)))}
                  className="w-full pl-8 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Instant Net Payout Card */}
          <div className="bg-slate-50 border border-slate-200/90 p-4 rounded-xl space-y-2 text-xs">
            <div className="flex justify-between font-medium text-slate-600">
              <span>Gross Market Value:</span>
              <span className="font-bold text-slate-900">₹{gross.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-medium text-slate-600">
              <span>Platform Fee (Only 2%):</span>
              <span className="text-slate-800 font-semibold">-₹{platformFee.toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
              <span>Net Direct Farmer Credit (98%):</span>
              <span className="text-rythu-700 font-extrabold">₹{netFarmerEarning.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Step 4: Quality Grade, Harvest Date & Certification */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-3.5">
          <label className="text-sm font-bold text-slate-900 block">
            4. Quality & Harvest Traceability
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Quality Grade
              </label>
              <select
                value={qualityGrade}
                onChange={(e) => setQualityGrade(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 cursor-pointer"
              >
                <option value="Grade A Premium">Grade A Premium</option>
                <option value="Grade A Standard">Grade A Standard</option>
                <option value="Grade B Commercial">Grade B Commercial</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Harvest Date
              </label>
              <input
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Farming Certification
              </label>
              <button
                type="button"
                onClick={() => setIsOrganic(!isOrganic)}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                  isOrganic
                    ? 'bg-rythu-600 border-rythu-600 text-white shadow-xs'
                    : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isOrganic ? 'Organic Certified' : 'Conventional'}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Farm Location (Mandal & District)
            </label>
            <input
              type="text"
              value={farmLocation}
              onChange={(e) => setFarmLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
            />
          </div>
        </div>

        {/* Step 5: Shelf Life */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-3.5">
          <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm">
            <Clock className="w-4 h-4 text-rythu-600" />
            <span>5. {t.farmer.shelfLifeDays} & Storage Guideline</span>
          </div>

          <div className="flex items-center space-x-3">
            <input
              type="number"
              min="1"
              value={shelfDays}
              onChange={(e) => setShelfDays(Math.max(1, Number(e.target.value)))}
              className="w-24 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
            />
            <span className="text-xs text-slate-600 font-medium bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl flex-1">
              {lang === 'te' ? selectedCrop.advice_te : selectedCrop.advice_en}
            </span>
          </div>
        </div>

        {/* Publish Action Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-rythu-600 hover:bg-rythu-500 disabled:bg-slate-300 text-white py-3.5 rounded-xl font-bold text-sm shadow-md transition active:scale-98 flex items-center justify-center space-x-2 cursor-pointer"
        >
          <Check className="w-5 h-5 text-white" />
          <span>{isSubmitting ? t.common.loading : t.farmer.publishListing}</span>
        </button>
      </form>

      {/* Dynamic Crop Master Modal */}
      <AddCustomCropModal
        isOpen={isCustomCropOpen}
        onClose={() => setIsCustomCropOpen(false)}
        onAdded={() => {
          showNotification(lang === 'te' ? 'కొత్త పంట నమోదు చేయబడింది!' : 'New crop registered into catalog!');
        }}
      />
    </div>
  );
};
