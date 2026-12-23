import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  TrendingUp,
  Calculator,
  Truck,
  MapPin,
  CheckCircle2,
  Edit2,
  Plus,
  X,
  Gauge,
  Fuel,
  ArrowRight,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ChevronRight,
  BarChart3,
  Clock,
  Layers
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Link } from 'react-router-dom';
import { FreightRoutesPage } from './FreightRoutesPage';
import { DataTable, tableInputClass } from '../components/DataTable';

export const PriceComparisonPage: React.FC = () => {
  const { lang, t, user, showNotification } = useAppStore();
  const te = lang === 'te';
  const [priceSearch, setPriceSearch] = useState('');
  const matches = (...fields: string[]) => fields.some((field) => field.toLowerCase().includes(priceSearch.trim().toLowerCase()));

  // Agricultural Yard Rates for Farmers, Wholesalers, Admins
  const benchmarkYards = [
    {
      commodity: 'Tomato (నాటు టమాటా)',
      name_te: 'నాటు టమాటాలు',
      min: 18,
      max: 26,
      modal: 22,
      trend: '+4%',
      yard: 'గుంటూరు మార్కెట్ యార్డ్ (Guntur AMC)',
      image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=300&auto=format&fit=crop&q=80',
      volumeToday: '420 Quintals'
    },
    {
      commodity: 'Guntur Teja Chilli (గుంటూరు తేజ ఎండు మిర్చి)',
      name_te: 'తేజ ఎండు మిర్చి',
      min: 140,
      max: 190,
      modal: 165,
      trend: '+2.5%',
      yard: 'ఆసియాలోనే అతిపెద్ద గుంటూరు మిర్చి యార్డ్',
      image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=300&auto=format&fit=crop&q=80',
      volumeToday: '1,850 Bags'
    },
    {
      commodity: 'Onion (ఎర్ర ఉల్లిపాయలు)',
      name_te: 'ఎర్ర ఉల్లిపాయలు',
      min: 24,
      max: 35,
      modal: 28,
      trend: '-1.5%',
      yard: 'కర్నూలు మార్కెట్ యార్డ్ (Kurnool AMC)',
      image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=300&auto=format&fit=crop&q=80',
      volumeToday: '680 Quintals'
    },
    {
      commodity: 'Sona Masoori Paddy (వరి ధాన్యం)',
      name_te: 'సోనా మసూరి వరి',
      min: 42,
      max: 58,
      modal: 48,
      trend: '0%',
      yard: 'విజయవాడ మార్కెట్ యార్డ్ (Krishna)',
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&auto=format&fit=crop&q=80',
      volumeToday: '950 Quintals'
    }
  ];

  // Consumer Retail Transparency Data
  const consumerFairPriceData = [
    {
      commodity: 'Country Tomatoes',
      name_te: 'నాటు టమాటాలు',
      rythuPrice: 22,
      supermarketPrice: 38,
      quickCommercePrice: 44,
      unit: 'kg',
      savingsPerKg: 22,
      image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&auto=format&fit=crop&q=80',
      shelfLifeDays: 5
    },
    {
      commodity: 'Kurnool Red Onions',
      name_te: 'కర్నూలు ఉల్లిపాయలు',
      rythuPrice: 28,
      supermarketPrice: 45,
      quickCommercePrice: 52,
      unit: 'kg',
      savingsPerKg: 24,
      image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=400&auto=format&fit=crop&q=80',
      shelfLifeDays: 35
    },
    {
      commodity: 'Guntur Teja Chilli',
      name_te: 'గుంటూరు తేజ మిర్చి',
      rythuPrice: 165,
      supermarketPrice: 230,
      quickCommercePrice: 260,
      unit: 'kg',
      savingsPerKg: 95,
      image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=400&auto=format&fit=crop&q=80',
      shelfLifeDays: 180
    },
    {
      commodity: 'Banganapalli Mangoes',
      name_te: 'బంగినపల్లి మామిడి పండ్లు',
      rythuPrice: 75,
      supermarketPrice: 120,
      quickCommercePrice: 145,
      unit: 'kg',
      savingsPerKg: 70,
      image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=400&auto=format&fit=crop&q=80',
      shelfLifeDays: 8
    }
  ];

  // Interactive Net Calculator for Farmers
  const [calcCommodity, setCalcCommodity] = useState('Tomato');
  const [calcQty, setCalcQty] = useState(100);
  const [calcPrice, setCalcPrice] = useState(24);
  const [calcResult, setCalcResult] = useState<any>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleCalculateFarmer = async () => {
    setIsCalculating(true);
    try {
      const res = await apiClient.post('/prices/compare', {
        commodity: calcCommodity,
        quantity: calcQty,
        farmer_asking_price: calcPrice,
        district: user.district || 'Guntur'
      });
      setCalcResult(res.data);
    } catch {
      const gross = calcQty * calcPrice;
      const fee = Math.round(gross * 0.02 * 100) / 100;
      setCalcResult({
        local_amc_modal: 22,
        estimated_gross: gross,
        estimated_platform_fee: fee,
        estimated_net_farmer_earning: gross - fee,
        price_recommendation: 'Optimal fair price matching market benchmarks.',
        price_recommendation_te: 'చక్కని న్యాయమైన ధర! స్థానిక మార్కెట్ యార్డు రేట్లకు అనుగుణంగా ఉంది, మంచి లాభం వస్తుంది.'
      });
    } finally {
      setIsCalculating(false);
    }
  };

  // 1. BUYER / CONSUMER VIEW: FAIR PRICE TRANSPARENCY & SAVINGS
  if (user.role === 'CUSTOMER') {
    return (
      <div className="space-y-5">
        {/* Dark Blue Hero Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="text-[10px] bg-blue-900/60 border border-blue-700/60 px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-blue-300">
                Fair Price Transparency
              </span>
              <span className="text-xs text-slate-400 font-medium">Zero Commission Markups</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
              {lang === 'te' ? 'రైతు కనెక్ట్ vs సూపర్ మార్కెట్ ధరల పోలిక' : 'Farm Direct vs Retail Price Benchmark'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium">
              {lang === 'te'
                ? 'మీరు చెల్లించే ప్రతి రూపాయిలో 98% నేరుగా రైతు ఖాతాకు వెళ్తుంది. దళారీ ఖర్చులు లేవు.'
                : 'Every rupee you pay goes 98% straight to the AP farmer. 0% middlemen inflation.'}
            </p>
          </div>
          <Link
            to="/"
            className="self-start sm:self-auto bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition active:scale-95 shadow-md flex items-center space-x-1.5"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Shop Fresh Produce</span>
          </Link>
        </div>

        <label className="grid max-w-md gap-1 text-sm font-semibold">{te ? 'ధరలను వెతకండి' : 'Search prices'}<input type="search" value={priceSearch} onChange={(event) => setPriceSearch(event.target.value)} className={tableInputClass} /></label>
        <DataTable
          label={te ? 'చిల్లర ధరల పోలిక' : 'Retail price comparison'}
          rows={consumerFairPriceData.filter((item) => matches(item.commodity, item.name_te))}
          rowKey={(item) => item.commodity}
          columns={[
            { key: 'crop', heading: te ? 'పంట' : 'Produce', render: (item) => <strong className="block min-w-36">{te ? item.name_te : item.commodity}</strong> },
            { key: 'farm', heading: te ? 'నేరుగా రైతు ధర' : 'Farm price', render: (item) => <strong className="whitespace-nowrap text-rythu-800">₹{item.rythuPrice}/{item.unit}</strong> },
            { key: 'retail', heading: te ? 'సూపర్‌మార్కెట్' : 'Supermarket', render: (item) => `₹${item.supermarketPrice}` },
            { key: 'quick', heading: te ? 'త్వరిత డెలివరీ' : 'Quick delivery', render: (item) => `₹${item.quickCommercePrice}` },
            { key: 'saving', heading: te ? 'ఆదా' : 'Savings vs supermarket', render: (item) => `₹${item.supermarketPrice - item.rythuPrice}/${item.unit}` }
          ]}
        />

        {/* 98% Farmer Direct Notice */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-card flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <span className="font-extrabold text-slate-900 text-sm block">98% Net Direct Farmer Settlement</span>
            <span className="text-slate-600 font-medium">Only 2% platform hosting fee • Zero commission intermediary cuts</span>
          </div>
          <Link
            to="/"
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2 rounded-xl font-bold transition flex items-center space-x-1"
          >
            <span>Explore All Produce</span>
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </Link>
        </div>
      </div>
    );
  }

  if (user.role === 'DELIVERY_PARTNER') return <FreightRoutesPage />;

  // 3. STANDARD FARMER / WHOLESALER / ADMIN VIEW
  return (
    <div className="space-y-5">
      {/* Dark Blue Hero Header */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-blue-900/60 border border-blue-700/60 px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-blue-300">
              AP AMC e-NAM Integration
            </span>
            <span className="text-xs text-slate-400 font-medium">Daily Official Benchmarks</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">{t.prices.title}</h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">{t.prices.subtitle}</p>
        </div>
        <span className="text-xs font-bold text-blue-300 bg-blue-950/80 border border-blue-800/80 px-3 py-1.5 rounded-xl self-start sm:self-auto">
          Reference prices
        </span>
      </div>

      <label className="grid max-w-md gap-1 text-sm font-semibold">{te ? 'ధరలను వెతకండి' : 'Search prices'}<input type="search" value={priceSearch} onChange={(event) => setPriceSearch(event.target.value)} className={tableInputClass} /></label>
      <DataTable
        label={te ? 'మార్కెట్ యార్డ్ ధరలు' : 'Market yard prices'}
        rows={benchmarkYards.filter((item) => matches(item.commodity, item.name_te, item.yard))}
        rowKey={(item) => item.commodity}
        columns={[
          { key: 'crop', heading: te ? 'పంట' : 'Produce', render: (item) => <strong className="block min-w-36">{te ? item.name_te : item.commodity}</strong> },
          { key: 'market', heading: te ? 'మార్కెట్' : 'Market yard', render: (item) => <span className="block min-w-36">{item.yard}</span> },
          { key: 'modal', heading: te ? 'మోడల్ ధర' : 'Modal rate', render: (item) => <strong className="whitespace-nowrap text-rythu-800">₹{item.modal}/kg</strong> },
          { key: 'range', heading: te ? 'ధర పరిధి' : 'Price range', render: (item) => <span className="whitespace-nowrap">₹{item.min}–₹{item.max}/kg</span> },
          { key: 'arrival', heading: te ? 'రాక' : 'Arrival volume', render: (item) => item.volumeToday }
        ]}
      />

      {/* Interactive Net Payout Calculator for Farmers & Wholesalers */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
          <Calculator className="w-5 h-5 text-blue-600" />
          <h3 className="font-extrabold text-base text-slate-900">{t.prices.netCalcTitle}</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {lang === 'te' ? 'పంట రకం' : 'Commodity'}
            </label>
            <select
              value={calcCommodity}
              onChange={(e) => setCalcCommodity(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="Tomato">Tomato (నాటు టమాటా)</option>
              <option value="Guntur Chilli">Guntur Chilli (తేజ మిర్చి)</option>
              <option value="Onion">Onion (ఎర్ర ఉల్లి)</option>
              <option value="Paddy">Paddy (వరి ధాన్యం)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {lang === 'te' ? 'పరిమాణం (కేజీలలో)' : 'Quantity (kg)'}
            </label>
            <input
              type="number"
              min="1"
              value={calcQty}
              onChange={(e) => setCalcQty(Math.max(1, Number(e.target.value)))}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {lang === 'te' ? 'మీ అమ్మకపు ధర (₹/కేజీ)' : 'Your Asking Price (₹/kg)'}
            </label>
            <input
              type="number"
              min="1"
              value={calcPrice}
              onChange={(e) => setCalcPrice(Math.max(1, Number(e.target.value)))}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <button
          onClick={handleCalculateFarmer}
          disabled={isCalculating}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-xs sm:text-sm transition active:scale-98 disabled:opacity-50 shadow-md cursor-pointer"
        >
          {isCalculating ? 'Computing Ledger Settlement...' : t.prices.calculate}
        </button>

        {calcResult && (
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-700 font-semibold">Local AMC Benchmark Rate:</span>
              <span className="font-extrabold text-blue-700 text-sm">₹{calcResult.local_amc_modal} / kg</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Gross Value</span>
                <span className="font-extrabold text-base text-slate-900">₹{calcResult.estimated_gross}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase font-bold">2% Platform Fee</span>
                <span className="font-bold text-base text-slate-600">-₹{calcResult.estimated_platform_fee}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase font-bold">Net Direct Farmer Payout</span>
                <span className="font-extrabold text-base text-blue-700">
                  ₹{calcResult.estimated_net_farmer_earning}
                </span>
              </div>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800">
              {lang === 'te' ? calcResult.price_recommendation_te : calcResult.price_recommendation}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
