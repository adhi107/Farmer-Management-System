import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  Search,
  ShoppingCart,
  Clock,
  Camera,
  MapPin,
  Zap,
  Info,
  Sprout,
  Package,
  Minus,
  Plus,
  Check,
  Bell,
  X,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { getWorkspace } from '../workspace';
import { Link } from 'react-router-dom';
import { AICropScannerModal } from '../components/AICropScannerModal';
import { AIForecastModal } from '../components/AIForecastModal';

export const MarketplacePage: React.FC<{ onOpenCart: () => void }> = ({ onOpenCart }) => {
  const {
    lang,
    t,
    products,
    addToCart,
    showNotification,
    user
  } = useAppStore();
  const workspace = getWorkspace(user);
  const canCheckout = workspace.tools.includes('checkout');

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedShelfFilter, setSelectedShelfFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('All');
  const [quantities, setQuantities] = useState<{ [id: string]: number }>({});
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isForecastOpen, setIsForecastOpen] = useState(false);

  // Selected produce for traceability modal (universal card click)
  const [selectedProduceDetail, setSelectedProduceDetail] = useState<any | null>(null);

  // Notify Me Modal
  const [notifyModalItem, setNotifyModalItem] = useState<any | null>(null);
  const [notifyPhone, setNotifyPhone] = useState(user.phone || '+919123456789');

  const categories = [
    { slug: 'all', name_en: 'All Produce', name_te: 'అన్ని పంటలు' },
    { slug: 'vegetables', name_en: 'Vegetables', name_te: 'కూరగాయలు' },
    { slug: 'fruits', name_en: 'Fruits', name_te: 'పండ్లు' },
    { slug: 'grains', name_en: 'Grains & Rice', name_te: 'ధాన్యాలు & బియ్యం' },
    { slug: 'spices', name_en: 'Spices & Chilli', name_te: 'మిర్చి & మసాలాలు' },
    { slug: 'pulses', name_en: 'Pulses & Dal', name_te: 'పప్పు దినుసులు' },
    { slug: 'clearance', name_en: 'Clearance Deals', name_te: 'క్లియరెన్స్ ఆఫర్లు' }
  ];

  const getQuantity = (id: string, defaultVal: number = 2) => {
    return quantities[id] || defaultVal;
  };

  const updateQuantity = (id: string, delta: number) => {
    const current = getQuantity(id);
    const updated = Math.max(1, current + delta);
    setQuantities((prev) => ({ ...prev, [id]: updated }));
  };

  const handleNotifyMe = (item: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifyModalItem(item);
  };

  const submitNotifySubscription = (e: React.FormEvent) => {
    e.preventDefault();
    showNotification(
      lang === 'te'
        ? `హార్వెస్ట్ అలర్ట్ నమోదైంది! ${notifyModalItem?.name_te || notifyModalItem?.name_en} స్టాక్ రాగానే SMS ద్వారా తెలియజేస్తాము.`
        : `Stock Alert Registered! You will be notified instantly via SMS to ${notifyPhone} when ${notifyModalItem?.name_en} is back in stock.`
    );
    setNotifyModalItem(null);
  };

  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      (selectedCategory === 'clearance' ? p.is_clearance_deal : p.category_slug === selectedCategory);

    const matchesSearch =
      searchQuery === '' ||
      p.name_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.name_te?.includes(searchQuery) ||
      p.farmer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.variety?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDistrict =
      selectedDistrict === 'All' || p.district?.toLowerCase() === selectedDistrict.toLowerCase();

    const matchesShelf =
      selectedShelfFilter === 'ALL' ||
      (selectedShelfFilter === 'URGENT' && p.shelf_life_days <= 3) ||
      (selectedShelfFilter === 'FRESH' && p.shelf_life_days > 3 && p.shelf_life_days <= 10) ||
      (selectedShelfFilter === 'LONG' && p.shelf_life_days > 10);

    return matchesCategory && matchesSearch && matchesDistrict && matchesShelf;
  });

  // Persona Quick Cards - Dark Blue & Smooth Elevation
  return (
    <div className="space-y-5">
      {/* Freshness & Inspection Banner (Dark Blue Gradient) */}
      {workspace.tools.includes('scan') && <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rythu-950 text-white p-5 rounded-2xl border border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5 text-center sm:text-left">
          <div className="w-11 h-11 rounded-xl bg-rythu-900/60 border border-rythu-700/60 flex items-center justify-center text-rythu-300 shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm sm:text-base text-white">
              {user.role === 'CUSTOMER'
                ? lang === 'te'
                  ? 'పంట తాజాదనం & నాణ్యత స్కానర్'
                  : 'Produce Freshness & Quality Scanner'
                : lang === 'te'
                ? 'వ్యవసాయ నాణ్యత స్కానర్'
                : 'Computer Vision Quality Scanner'}
            </h4>
            <p className="text-xs text-slate-300 max-w-xl">
              {user.role === 'CUSTOMER'
                ? lang === 'te'
                  ? 'కూరగాయలు & పండ్ల తాజాదనం, నిల్వ సామర్థ్యాన్ని కెమెరా ద్వారా తనిఖీ చేయండి'
                  : 'Verify harvest freshness score and shelf life using visual computer vision'
                : lang === 'te'
                ? 'కంప్యూటర్ విజన్ ద్వారా నాణ్యత పరీక్ష మరియు ధరల అంచనా'
                : 'Neural image inspection for grade, defect detection, and shelf life'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5 w-full sm:w-auto">
          <button
            onClick={() => setIsScannerOpen(true)}
            className="flex-1 sm:flex-initial bg-rythu-600 hover:bg-rythu-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition active:scale-98 flex items-center justify-center space-x-2 shadow-sm"
          >
            <Camera className="w-4 h-4 text-white" />
            <span>{lang === 'te' ? 'నాణ్యత స్కాన్ చేయండి' : 'Run Quality Scan'}</span>
          </button>

          {workspace.tools.includes('forecast') && (
            <button
              onClick={() => setIsForecastOpen(true)}
              className="flex-1 sm:flex-initial bg-slate-800 hover:bg-slate-700 text-slate-100 px-4 py-2.5 rounded-xl text-xs font-semibold transition active:scale-98 border border-slate-700"
            >
              <span>{lang === 'te' ? 'ధరల అంచనా' : 'Price Forecast'}</span>
            </button>
          )}
        </div>
      </div>}

      {/* Search, Location, and Shelf-Life Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-card space-y-3.5">
        <div className="flex gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder={t.market.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-rythu-600 focus:bg-white transition"
            />
          </div>
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 cursor-pointer"
          >
            <option value="All">{lang === 'te' ? 'అన్ని జిల్లాలు' : 'All AP Districts'}</option>
            <option value="Guntur">Guntur (గుంటూరు)</option>
            <option value="Krishna">Krishna (కృష్ణా)</option>
            <option value="Kurnool">Kurnool (కర్నూలు)</option>
            <option value="East Godavari">East Godavari (గోదావరి)</option>
          </select>
        </div>

        {/* Shelf Life Fast Filters & Categories */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 border-t border-slate-100">
          {/* Produce Category Pills */}
          <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((c) => (
              <button
                key={c.slug}
                onClick={() => setSelectedCategory(c.slug)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === c.slug
                    ? 'bg-rythu-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {lang === 'te' ? c.name_te : c.name_en}
              </button>
            ))}
          </div>

          {/* Dedicated Shelf-Life Filter */}
          <div className="flex items-center space-x-1.5 text-xs text-slate-600 shrink-0 font-medium">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Shelf Life:</span>
            <button
              onClick={() => setSelectedShelfFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                selectedShelfFilter === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setSelectedShelfFilter('URGENT')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                selectedShelfFilter === 'URGENT'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Less than 3 days remaining"
            >
              1-3 Days
            </button>
            <button
              onClick={() => setSelectedShelfFilter('FRESH')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                selectedShelfFilter === 'FRESH'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="3 to 10 days remaining"
            >
              3-10 Days
            </button>
            <button
              onClick={() => setSelectedShelfFilter('LONG')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                selectedShelfFilter === 'LONG'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Extended shelf life (grains, spices, dry items)"
            >
              10+ Days
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid with Images, Zepto-Level Stock Management, and Universal Clickability */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white p-12 rounded-lg border border-neutral-200 text-center space-y-3">
          <Package className="w-10 h-10 text-neutral-400 mx-auto" />
          <p className="text-sm font-bold text-black">No produce matching the selected filter</p>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSelectedShelfFilter('ALL');
              setSelectedDistrict('All');
              setSearchQuery('');
            }}
            className="bg-black text-white px-4 py-2 rounded-md text-xs font-medium"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredProducts.map((p) => {
            const discountPct = p.discount_percentage || 0;
            const finalPrice =
              discountPct > 0 ? Math.round(p.price_per_unit * (1 - discountPct / 100)) : p.price_per_unit;
            const qty = getQuantity(p.id, 2);
            const benchmark = p.benchmark_price || Math.round(p.price_per_unit * 1.18);
            const savings = benchmark - finalPrice;
            const isOutOfStock = p.available_quantity <= 0;
            const isLowStock = !isOutOfStock && p.available_quantity < 50;

            return (
              <div
                key={p.id}
                onClick={() => setSelectedProduceDetail(p)}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-rythu-400 transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-card hover:shadow-card-hover cursor-pointer group"
              >
                {/* Product Image Header with Status Overlays */}
                <div className="relative h-48 w-full bg-slate-100 overflow-hidden border-b border-slate-200">
                  <img
                    src={p.image}
                    alt={p.name_en}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    loading="lazy"
                    onError={(e: any) => {
                      e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
                    }}
                  />

                  {/* Stock & Discount Badges */}
                  <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
                    {isOutOfStock ? (
                      <span className="bg-slate-950 text-white font-bold text-xs px-2.5 py-0.5 rounded-md shadow-sm">
                        OUT OF STOCK
                      </span>
                    ) : isLowStock ? (
                      <span className="bg-rythu-950 text-white text-xs font-bold px-2.5 py-0.5 rounded-md shadow-sm">
                        Only {p.available_quantity} {p.unit} left
                      </span>
                    ) : null}

                    {p.is_clearance_deal && (
                      <span className="bg-slate-950 text-white font-bold text-xs px-2.5 py-0.5 rounded-md shadow-sm">
                        {p.discount_percentage}% OFF
                      </span>
                    )}
                  </div>

                  {/* Farmer Location & Organic Badge */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs font-medium">
                    <span className="bg-slate-950/80 backdrop-blur-xs text-white px-2.5 py-1 rounded-lg flex items-center font-semibold">
                      <MapPin className="w-3 h-3 mr-1 text-rythu-300" />
                      {p.farm_location_name || p.district}
                    </span>

                    {p.organic_certified && (
                      <span className="bg-white/95 backdrop-blur-xs text-slate-900 border border-slate-300 px-2 py-0.5 rounded-md font-bold flex items-center shadow-xs">
                        <Check className="w-3 h-3 mr-0.5 text-rythu-600" />
                        Organic
                      </span>
                    )}
                  </div>

                </div>

                <div className="p-4 sm:p-5 space-y-3.5">
                  {/* Product Title & Farmer Details (Crisp High-Visibility Typography) */}
                  <div>
                    <div className="flex items-start justify-between">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {lang === 'te' ? p.name_te : p.name_en}
                      </h3>
                      <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-rythu-600 transition" />
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 font-semibold mt-0.5">
                      {p.variety || 'Native Farm Variety'}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 font-medium mt-1">
                      {lang === 'te' ? 'రైతు' : 'Farmer'}: <span className="font-bold text-slate-900">{p.farmer_name}</span>
                    </p>
                  </div>

                  {/* PROMINENT SHELF LIFE & STORAGE SECTION (High contrast text) */}
                  <div className="bg-slate-50 border border-slate-200/90 p-3 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5 text-slate-900 font-bold text-xs">
                        <Clock className="w-4 h-4 text-rythu-700" />
                        <span>Shelf Life:</span>
                      </div>
                      <span className="font-bold text-xs bg-rythu-900 text-white px-2.5 py-0.5 rounded-md">
                        {p.shelf_life_days} Days Remaining
                      </span>
                    </div>

                    {/* Freshness Bar */}
                    <div className="space-y-1">
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-rythu-600 h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(15, (p.shelf_life_days / 14) * 100))}%`
                          }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-xs text-slate-600 font-medium">
                        <span>Harvest: {p.harvest_date || 'Fresh today'}</span>
                        <span className="font-semibold text-slate-800">{p.quality_grade || 'Grade A'}</span>
                      </div>
                    </div>

                    {/* Storage Advice (Clearly visible text) */}
                    {(p.storage_advice_te || p.storage_advice_en) && (
                      <p className="text-xs text-slate-700 font-medium border-t border-slate-200/80 pt-1.5 flex items-start space-x-1.5">
                        <Info className="w-3.5 h-3.5 text-rythu-600 shrink-0 mt-0.5" />
                        <span>Storage: <strong>{lang === 'te' ? p.storage_advice_te : p.storage_advice_en}</strong></span>
                      </p>
                    )}
                  </div>

                  {/* Available Stock & Benchmark Savings */}
                  <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
                    <span>
                      Stock:{' '}
                      <strong className={isOutOfStock ? 'text-slate-400 line-through' : 'text-slate-900 font-bold'}>
                        {p.available_quantity} {p.unit}
                      </strong>
                    </span>
                    {savings > 0 && !isOutOfStock && (
                      <span className="text-rythu-900 font-bold bg-rythu-50 border border-rythu-200 px-2 py-0.5 rounded">
                        Save ₹{savings}/{p.unit} vs Market
                      </span>
                    )}
                  </div>
                </div>

                {/* Pricing & Zepto-Level Action Row */}
                <div
                  className="p-3.5 sm:p-4 bg-slate-50 border-t border-slate-200/90 flex items-center justify-between"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div>
                    <div className="flex items-baseline space-x-1">
                      <span className="text-lg font-bold text-slate-900">₹{finalPrice}</span>
                      <span className="text-xs text-slate-600 font-semibold">/{p.unit}</span>
                      {benchmark > finalPrice && (
                        <span className="text-slate-400 line-through text-xs ml-1.5">₹{benchmark}</span>
                      )}
                    </div>
                  </div>

                  {/* Zepto-Style Stock Logic */}
                  {!canCheckout ? (
                    <Link to="/login" className="rounded-xl bg-rythu-700 px-3 py-2 text-xs font-semibold text-white">{lang === 'te' ? 'కొనడానికి లాగిన్' : 'Sign in to buy'}</Link>
                  ) : isOutOfStock ? (
                    <button
                      onClick={(e) => handleNotifyMe(p, e)}
                      className="bg-slate-950 hover:bg-slate-800 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 active:scale-95 shadow-sm"
                    >
                      <Bell className="w-4 h-4 text-rythu-300" />
                      <span>Notify Me</span>
                    </button>
                  ) : (
                    <div className="flex items-center space-x-2">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-slate-300 rounded-xl bg-white shadow-xs">
                        <button
                          onClick={() => updateQuantity(p.id, -1)}
                          className="p-1.5 hover:bg-slate-100 text-slate-800 transition rounded-l-xl"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-slate-900">
                          {qty}
                        </span>
                        <button
                          onClick={() => updateQuantity(p.id, 1)}
                          className="p-1.5 hover:bg-slate-100 text-slate-800 transition rounded-r-xl"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Add to Cart */}
                      <button
                        onClick={() => {
                          addToCart({
                            productId: p.id,
                            name_en: p.name_en,
                            name_te: p.name_te,
                            farmerName: p.farmer_name,
                            pricePerUnit: finalPrice,
                            quantity: qty,
                            unit: p.unit,
                            image: p.image
                          });
                          showNotification(`${qty} ${p.unit} added to cart`);
                        }}
                        className="bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 p-2 rounded-xl text-xs font-medium transition shadow-xs"
                        title="Add to cart"
                      >
                        <ShoppingCart className="w-4 h-4 text-slate-700" />
                      </button>

                      {/* Direct Buy */}
                      <button
                        onClick={() => {
                          addToCart({
                            productId: p.id,
                            name_en: p.name_en,
                            name_te: p.name_te,
                            farmerName: p.farmer_name,
                            pricePerUnit: finalPrice,
                            quantity: qty,
                            unit: p.unit,
                            image: p.image
                          });
                          onOpenCart();
                        }}
                        className="bg-rythu-600 hover:bg-rythu-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition active:scale-95 shadow-sm shadow-rythu-900/30"
                      >
                        Buy
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Zepto-Style Notify Me Modal */}
      {notifyModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white w-full max-w-sm rounded-lg shadow-xl border border-neutral-300 overflow-hidden">
            <div className="bg-black text-white px-4 py-3 flex items-center justify-between border-b border-neutral-800">
              <div className="flex items-center space-x-2">
                <Bell className="w-4 h-4 text-white" />
                <h4 className="font-bold text-xs">Notify When In Stock</h4>
              </div>
              <button onClick={() => setNotifyModalItem(null)} className="p-1 text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submitNotifySubscription} className="p-4 space-y-3.5 text-xs">
              <div className="bg-neutral-50 p-2.5 rounded border border-neutral-200">
                <p className="font-bold text-black">{notifyModalItem.name_en}</p>
                <p className="text-[11px] text-neutral-500 font-mono">
                  Farmer: {notifyModalItem.farmer_name} • {notifyModalItem.district}
                </p>
                <span className="text-[10px] text-neutral-600 block mt-1">
                  We will send an automated SMS alert the instant fresh harvest stock is replenished.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                  Your Mobile Number for Stock Alert
                </label>
                <input
                  type="tel"
                  required
                  value={notifyPhone}
                  onChange={(e) => setNotifyPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded font-mono text-xs text-black focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setNotifyModalItem(null)}
                  className="py-2 px-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded font-medium text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-3 bg-black hover:bg-neutral-800 text-white rounded font-bold text-xs transition flex items-center justify-center space-x-1"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Set Stock Alert</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Universal Produce Detail & Traceability Modal (Opened upon card click) */}
      {selectedProduceDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white w-full max-w-lg rounded-lg shadow-xl border border-neutral-300 overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-black text-white px-4 py-3 flex items-center justify-between border-b border-neutral-800">
              <div className="flex items-center space-x-2">
                <Sprout className="w-4 h-4 text-white" />
                <h4 className="font-bold text-xs">Farm Gate Traceability & Specs</h4>
              </div>
              <button
                onClick={() => setSelectedProduceDetail(null)}
                className="p-1 text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-4 space-y-4 text-xs">
              {/* Large Image & Status */}
              <div className="relative h-48 w-full bg-neutral-100 rounded-lg overflow-hidden border border-neutral-200">
                <img
                  src={selectedProduceDetail.image}
                  alt={selectedProduceDetail.name_en}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2.5 left-2.5">
                  <span className="bg-black text-white px-2 py-0.5 rounded font-mono text-[10px] font-bold">
                    {selectedProduceDetail.available_quantity > 0
                      ? `Stock: ${selectedProduceDetail.available_quantity} ${selectedProduceDetail.unit}`
                      : 'OUT OF STOCK'}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-black">
                  {lang === 'te' ? selectedProduceDetail.name_te : selectedProduceDetail.name_en}
                </h3>
                <p className="text-xs text-neutral-500 font-mono mt-0.5">
                  {selectedProduceDetail.variety} • Quality: {selectedProduceDetail.quality_grade}
                </p>
              </div>

              {/* Farmer & Location Verification */}
              <div className="p-3 bg-neutral-50 rounded border border-neutral-200 space-y-2">
                <div className="flex justify-between items-center text-[11px] font-mono">
                  <span className="text-neutral-500">Verified Farmer:</span>
                  <span className="font-bold text-black">{selectedProduceDetail.farmer_name}</span>
                </div>
                <div className="flex justify-between items-center text-[11px] font-mono">
                  <span className="text-neutral-500">Farm Location:</span>
                  <span className="font-bold text-black">{selectedProduceDetail.farm_location_name || selectedProduceDetail.district}</span>
                </div>
                <div className="flex justify-between items-center text-[11px] font-mono">
                  <span className="text-neutral-500">Harvest Timestamp:</span>
                  <span className="font-bold text-black">{selectedProduceDetail.harvest_date || 'Today Morning'}</span>
                </div>
                <div className="flex justify-between items-center text-[11px] font-mono">
                  <span className="text-neutral-500">Organic Certification:</span>
                  <span className="font-bold text-black">
                    {selectedProduceDetail.organic_certified ? 'AP Organic Certified' : 'Traditional Farming'}
                  </span>
                </div>
              </div>

              {/* Shelf Life Breakdown */}
              <div className="p-3 bg-neutral-50 rounded border border-neutral-200 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-black flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-neutral-700" />
                    <span>Estimated Freshness Duration:</span>
                  </span>
                  <span className="bg-black text-white font-mono font-bold text-xs px-2 py-0.5 rounded">
                    {selectedProduceDetail.shelf_life_days} Days
                  </span>
                </div>
                <p className="text-[11px] text-neutral-600 font-mono">
                  Storage Recommendation: {selectedProduceDetail.storage_advice_en}
                </p>
              </div>

              {/* Price Transparency Comparison */}
              <div className="p-3 bg-neutral-50 rounded border border-neutral-200 space-y-1.5 text-xs font-mono">
                <div className="flex justify-between text-neutral-500">
                  <span>Direct Farm Gate Price:</span>
                  <span className="font-bold text-black">₹{selectedProduceDetail.price_per_unit} / {selectedProduceDetail.unit}</span>
                </div>
                <div className="flex justify-between text-neutral-500">
                  <span>Mandi / Retail Benchmark:</span>
                  <span className="line-through">₹{selectedProduceDetail.benchmark_price} / {selectedProduceDetail.unit}</span>
                </div>
                <div className="pt-1 border-t border-neutral-200 flex justify-between font-bold text-black">
                  <span>Net Direct Buyer Savings:</span>
                  <span>₹{selectedProduceDetail.benchmark_price - selectedProduceDetail.price_per_unit} / {selectedProduceDetail.unit}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-3 bg-neutral-100 border-t border-neutral-200 flex items-center justify-between">
              <div>
                <span className="text-lg font-bold font-mono text-black">
                  ₹{selectedProduceDetail.price_per_unit}
                </span>
                <span className="text-xs text-neutral-500 font-mono">/{selectedProduceDetail.unit}</span>
              </div>

              <div className="flex items-center space-x-2">

                {!canCheckout ? (
                  <Link to="/login" className="rounded-xl bg-rythu-700 px-3 py-2 text-xs font-semibold text-white">{lang === 'te' ? 'కొనడానికి లాగిన్' : 'Sign in to buy'}</Link>
                ) : selectedProduceDetail.available_quantity <= 0 ? (
                  <button
                    onClick={(e) => handleNotifyMe(selectedProduceDetail, e)}
                    className="px-4 py-1.5 bg-black hover:bg-neutral-800 text-white rounded text-xs font-bold transition flex items-center space-x-1"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Notify Me</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      addToCart({
                        productId: selectedProduceDetail.id,
                        name_en: selectedProduceDetail.name_en,
                        name_te: selectedProduceDetail.name_te,
                        farmerName: selectedProduceDetail.farmer_name,
                        pricePerUnit: selectedProduceDetail.price_per_unit,
                        quantity: 2,
                        unit: selectedProduceDetail.unit,
                        image: selectedProduceDetail.image
                      });
                      setSelectedProduceDetail(null);
                      onOpenCart();
                    }}
                    className="px-4 py-1.5 bg-black hover:bg-neutral-800 text-white rounded text-xs font-bold transition active:scale-95"
                  >
                    Buy Now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Futuristic Modals */}
      {workspace.tools.includes('scan') && <AICropScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />}
      {workspace.tools.includes('forecast') && <AIForecastModal isOpen={isForecastOpen} onClose={() => setIsForecastOpen(false)} />}
    </div>
  );
};
