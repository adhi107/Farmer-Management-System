import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Clock, ShoppingCart, MapPin, Info, Tag, Check, Zap, ChevronRight } from 'lucide-react';
import { apiClient } from '../api/client';
import { Link } from 'react-router-dom';
import { getWorkspace } from '../workspace';

export const ExpiryDealsPage: React.FC<{ onOpenCart: () => void }> = ({ onOpenCart }) => {
  const { lang, t, addToCart, showNotification, user } = useAppStore();
  const canCheckout = getWorkspace(user).tools.includes('checkout');

  const [clearanceProducts, setClearanceProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fallbackDeals = [
    {
      id: 'prod_gongura_tenali',
      name_en: 'Fresh Guntur Gongura Bunches',
      name_te: 'గుంటూరు ఎర్ర గోంగూర కట్టలు',
      farmer_name: 'Venkateswarlu',
      district: 'Guntur',
      price_per_unit: 18,
      unit: 'bunch',
      available_quantity: 150,
      shelf_life_days: 2,
      freshness_score: 85,
      discount_percentage: 20,
      storage_advice_en: 'Consume within 48 hours for maximum tangy flavor',
      storage_advice_te: '2 రోజులలోపు వాడండి',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&auto=format&fit=crop&q=80'
    },
    {
      id: 'prod_papaya_red_lady',
      name_en: 'Red Lady Sweet Papaya',
      name_te: 'తీపి బొప్పాయి పండ్లు',
      farmer_name: 'Raghavendra',
      district: 'Kurnool',
      price_per_unit: 25,
      unit: 'kg',
      available_quantity: 300,
      shelf_life_days: 3,
      freshness_score: 88,
      discount_percentage: 25,
      storage_advice_en: 'Keep in ventilated fruit crate or refrigerator',
      storage_advice_te: 'చల్లని ప్రదేశంలో ఉంచండి',
      image: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=400&auto=format&fit=crop&q=80'
    },
    {
      id: 'prod_tomato_guntur',
      name_en: 'Country Tomatoes (Ripe Lot)',
      name_te: 'నాటు టమాటాలు (పండిన లాట్)',
      farmer_name: 'Venkateswarlu',
      district: 'Guntur',
      price_per_unit: 22,
      unit: 'kg',
      available_quantity: 250,
      shelf_life_days: 3,
      freshness_score: 90,
      discount_percentage: 15,
      storage_advice_en: 'Ready for consumption, curries or juice',
      storage_advice_te: 'వెంటనే వంటకు లేదా రసానికి అనుకూలం',
      image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&auto=format&fit=crop&q=80'
    }
  ];

  useEffect(() => {
    const fetchClearance = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/products/');
        const items = res.data || [];
        const deals = items.filter(
          (i: any) => i.is_clearance_deal || (i.shelf_life_days && i.shelf_life_days <= 5)
        );
        setClearanceProducts(deals.length > 0 ? deals : fallbackDeals);
      } catch {
        setClearanceProducts(fallbackDeals);
      } finally {
        setLoading(false);
      }
    };
    fetchClearance();
  }, []);

  return (
    <div className="space-y-5">
      {/* Zero Waste Clearance Banner (Dark Blue Gradient) */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-blue-900/60 border border-blue-700/60 px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-blue-300">
              Direct Farm Clearance
            </span>
            <span className="text-xs text-slate-400 font-medium">Zero Harvest Waste</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
            {t.expiry.clearanceTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium max-w-xl">
            {t.expiry.clearanceSubtitle}
          </p>
        </div>
        <div className="flex items-center space-x-2 text-xs font-bold bg-blue-950/80 border border-blue-800/80 px-3.5 py-2 rounded-xl text-blue-300 self-start sm:self-auto">
          <Zap className="w-4 h-4 text-amber-400" />
          <span>Save up to 25% Off</span>
        </div>
      </div>

      {/* Product List with Smooth Cards & Real Photos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {clearanceProducts.map((p) => {
          const discountPct = p.discount_percentage || 20;
          const discountedPrice = Math.round(p.price_per_unit * (1 - discountPct / 100));

          return (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col justify-between"
            >
              {/* Image & Discount Badge */}
              <div className="relative h-44 w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                <img
                  src={
                    p.image ||
                    'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&auto=format&fit=crop&q=80'
                  }
                  alt={p.name_en}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={(e: any) => {
                    e.target.src =
                      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                  }}
                />
                <div className="absolute top-2.5 left-2.5 bg-red-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-lg shadow-sm">
                  {discountPct}% OFF • Urgent Clearance
                </div>
                <div className="absolute bottom-2.5 right-2.5 bg-slate-950/80 backdrop-blur-xs text-white text-xs font-semibold px-2.5 py-1 rounded-md flex items-center space-x-1">
                  <MapPin className="w-3 h-3 text-blue-300" />
                  <span>{p.district || 'Guntur'}</span>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-3.5">
                {/* Title & Farmer */}
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                    {lang === 'te' ? p.name_te : p.name_en}
                  </h3>
                  <p className="text-xs text-slate-700 font-semibold mt-0.5">
                    {lang === 'te' ? 'రైతు' : 'Farmer'}: <span className="text-slate-900">{p.farmer_name}</span>
                  </p>
                </div>

                {/* Freshness & Estimated Expiry Details */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 font-medium">{t.expiry.freshnessScore}:</span>
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-bold text-xs">
                      {p.freshness_score || 85}% Fresh
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${p.freshness_score || 85}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between text-xs text-slate-800 font-bold pt-1">
                    <span>{t.expiry.bestBefore}:</span>
                    <span className="text-blue-700">{p.shelf_life_days || 2} Days Remaining</span>
                  </div>

                  {(p.storage_advice_te || p.storage_advice_en) && (
                    <p className="text-xs text-slate-600 border-t border-slate-200/80 pt-1.5 flex items-start space-x-1 font-medium">
                      <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{lang === 'te' ? p.storage_advice_te : p.storage_advice_en}</span>
                    </p>
                  )}
                </div>

                <div className="text-xs text-slate-600 font-semibold flex justify-between">
                  <span>Available Lot:</span>
                  <span className="font-extrabold text-slate-900">
                    {p.available_quantity} {p.unit}
                  </span>
                </div>
              </div>

              {/* Price & Action Row */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-slate-400 line-through text-xs font-semibold">₹{p.price_per_unit}</span>
                    <span className="text-lg font-extrabold text-blue-700">₹{discountedPrice}</span>
                    <span className="text-xs text-slate-500 font-medium">/{p.unit}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 block font-medium">Direct farm gate pickup</span>
                </div>

                {canCheckout ? <button
                  onClick={() => {
                    addToCart({
                      productId: p.id,
                      name_en: p.name_en,
                      name_te: p.name_te,
                      farmerName: p.farmer_name,
                      pricePerUnit: discountedPrice,
                      quantity: 5,
                      unit: p.unit
                    });
                    onOpenCart();
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition active:scale-95 shadow-xs flex items-center space-x-1 cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>{t.common.buyNow}</span>
                </button> : (
                  <Link to="/login" className="rounded-xl bg-rythu-700 px-3 py-2 text-xs font-semibold text-white">{lang === 'te' ? 'కొనడానికి లాగిన్' : 'Sign in to buy'}</Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
