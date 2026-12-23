import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  Sprout,
  DollarSign,
  Package,
  TrendingUp,
  PlusCircle,
  Volume2,
  Mic,
  ShieldCheck,
  CloudSun,
  AlertTriangle,
  FileCheck,
  Camera,
  Sparkles,
  Edit3,
  X,
  MapPin,
  User,
  CheckCircle2,
  Check,
  ArrowUpRight,
  BarChart3,
  Flame,
  Layers,
  Clock,
  RefreshCw,
  Sliders,
  ChevronRight,
  Image as ImageIcon
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { AICropScannerModal } from '../components/AICropScannerModal';
import { AIForecastModal } from '../components/AIForecastModal';
import { AddCustomCropModal } from '../components/AddCustomCropModal';
import { DataTable, tableInputClass, type TableColumn } from '../components/DataTable';

export const FarmerDashboardPage: React.FC = () => {
  const {
    lang,
    t,
    user,
    showNotification,
    products,
    updateProductPrice,
    updateProductStock,
    quickRestockProduct
  } = useAppStore();
  const navigate = useNavigate();
  const te = lang === 'te';
  const [stockSearch, setStockSearch] = useState('');
  const [stockStatus, setStockStatus] = useState('');

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isForecastOpen, setIsForecastOpen] = useState(false);
  const [isCustomCropOpen, setIsCustomCropOpen] = useState(false);

  // Synchronized farmer produce from central reactive products store
  const farmerProduce = products
    .filter((product) => product.farmer_id ? product.farmer_id === user.userId : Boolean(user.fullName) && product.farmer_name?.trim().toLowerCase() === user.fullName.trim().toLowerCase())
    .map((p) => ({
      id: p.id,
      sku: p.sku || 'SKU-GUN-01',
      name_en: p.name_en,
      name_te: p.name_te,
      quantity: p.available_quantity,
      reserved: p.reserved_quantity ?? 0,
      unit: p.unit,
      price: p.price_per_unit,
      shelf_days: p.shelf_life_days,
      grade: p.quality_grade || 'Grade A',
      status: p.available_quantity > 0 ? 'ACTIVE' : 'OUT_OF_STOCK',
      harvest_date: p.harvest_date,
      batch_no: p.batch_no || 'BTH-2026-1102A',
      image: p.image
    }));

  const [stats, setStats] = useState({
    todaySales: 11000,
    totalEarned: 84500,
    activeListingsCount: farmerProduce.length,
    pendingOrdersCount: 2
  });

  const [ledgerSummary, setLedgerSummary] = useState<any>(null);
  const [advisory, setAdvisory] = useState<any>(null);

  // 6-month farmer income chart data
  const incomeTrendData = [
    { month: 'Jun', gross: 32000, net: 31360 },
    { month: 'Jul', gross: 45000, net: 44100 },
    { month: 'Aug', gross: 58000, net: 56840 },
    { month: 'Sep', gross: 64000, net: 62720 },
    { month: 'Oct', gross: 79000, net: 77420 },
    { month: 'Nov', gross: 86200, net: 84476 }
  ];

  // Mandi Demand Index for AP
  const mandiDemandData = [
    { crop: 'Tomatoes', demandScore: 95, priceChange: '+4.2%' },
    { crop: 'Teja Chilli', demandScore: 88, priceChange: '+2.5%' },
    { crop: 'Red Onions', demandScore: 82, priceChange: '-1.5%' },
    { crop: 'Sona Masoori', demandScore: 78, priceChange: '+1.0%' },
    { crop: 'Banganapalli', demandScore: 70, priceChange: '+6.5%' }
  ];

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [ledgerRes, advRes] = await Promise.all([
          apiClient.get('/ledger/farmer-summary'),
          apiClient.get('/farmers/advisory?district=Guntur')
        ]);
        setLedgerSummary(ledgerRes.data);
        setAdvisory(advRes.data);
      } catch {
        // Fallback
      }
    };
    fetchDashboard();
  }, []);

  const speakAudioPrompt = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  // Custom on-screen modal for updating Stock & Price
  const [editModal, setEditModal] = useState<{
    isOpen: boolean;
    type: 'STOCK' | 'PRICE';
    productId: string;
    productName: string;
    currentValue: number;
    unit: string;
  }>({
    isOpen: false,
    type: 'STOCK',
    productId: '',
    productName: '',
    currentValue: 0,
    unit: 'kg'
  });
  const [inputValue, setInputValue] = useState<number>(0);

  const handleOpenEditStock = (item: any) => {
    setEditModal({
      isOpen: true,
      type: 'STOCK',
      productId: item.id,
      productName: lang === 'te' ? item.name_te : item.name_en,
      currentValue: item.quantity,
      unit: item.unit
    });
    setInputValue(item.quantity);
  };

  const handleOpenEditPrice = (item: any) => {
    setEditModal({
      isOpen: true,
      type: 'PRICE',
      productId: item.id,
      productName: lang === 'te' ? item.name_te : item.name_en,
      currentValue: item.price,
      unit: item.unit
    });
    setInputValue(item.price);
  };

  // 1-Click Quick Restock Increment (Globally synchronized across app)
  const handleQuickRestock = (productId: string, addQty: number) => {
    quickRestockProduct(productId, addQty);
    showNotification(
      lang === 'te'
        ? `+${addQty} kg స్టాక్ వెంటనే జతచేయబడింది!`
        : `+${addQty} kg restocked into inventory! Available immediately to consumers.`
    );
  };

  const handleSaveModal = () => {
    if (inputValue <= 0) {
      showNotification(lang === 'te' ? 'దయచేసి సరైన సంఖ్యను నమోదు చేయండి' : 'Please enter a valid positive number');
      return;
    }

    if (editModal.type === 'STOCK') {
      updateProductStock(editModal.productId, inputValue);
      showNotification(
        lang === 'te'
          ? `నిల్వ ${inputValue} ${editModal.unit}కి నవీకరించబడింది!`
          : `Stock updated to ${inputValue} ${editModal.unit} in real time!`
      );
    } else {
      updateProductPrice(editModal.productId, inputValue);
      showNotification(
        lang === 'te'
          ? `ధర ₹${inputValue}/${editModal.unit}కి నవీకరించబడింది!`
          : `Price updated to ₹${inputValue}/${editModal.unit} across marketplace in real time!`
      );
    }

    setEditModal({ ...editModal, isOpen: false });
  };

  const inventoryAction = 'min-h-10 whitespace-nowrap rounded-xl border border-rythu-200 px-3 text-xs font-semibold text-rythu-800 hover:bg-rythu-50';
  const stockColumns: TableColumn<(typeof farmerProduce)[number]>[] = [
    { key: 'produce', heading: te ? 'పంట' : 'Produce', render: (item) => <div className="min-w-36"><strong>{te ? item.name_te : item.name_en}</strong><p className="text-xs text-slate-600">{item.sku} · {item.batch_no}</p></div> },
    { key: 'available', heading: te ? 'లభ్యం' : 'Available', render: (item) => <strong className={item.quantity < 50 ? 'whitespace-nowrap text-amber-800' : 'whitespace-nowrap text-rythu-800'}>{item.quantity} {item.unit}</strong> },
    { key: 'reserved', heading: te ? 'రిజర్వ్' : 'Reserved', render: (item) => `${item.reserved} ${item.unit}` },
    { key: 'price', heading: te ? 'ధర' : 'Price', render: (item) => `₹${item.price}/${item.unit}` },
    { key: 'shelf', heading: te ? 'నిల్వ రోజులు' : 'Shelf life', render: (item) => `${item.shelf_days} d` },
    { key: 'actions', heading: te ? 'చర్యలు' : 'Actions', render: (item) => (
      <div className="flex gap-2">
        <button type="button" className={inventoryAction} onClick={() => handleQuickRestock(item.id, 50)}>+50 {item.unit}</button>
        <button type="button" className={inventoryAction} onClick={() => handleOpenEditStock(item)}>{te ? 'స్టాక్ మార్చండి' : 'Edit stock'}</button>
        <button type="button" className={inventoryAction} onClick={() => handleOpenEditPrice(item)}>{te ? 'ధర మార్చండి' : 'Edit price'}</button>
      </div>
    ) }
  ];

  return (
    <div className="space-y-5">
      {/* Farmer Profile Hero Header (Dark Blue Gradient) */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rythu-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-rythu-900/60 border border-rythu-700/60 px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-rythu-300">
              Verified Farmer Portal
            </span>
            <span className="text-xs text-slate-400 font-medium">Tenant: {user.district || 'Guntur'} AMC</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
            {user.fullName || (lang === 'te' ? 'వెంకటేశ్వర్లు (రైతు)' : 'Venkateswarlu (Farmer)')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">
            {lang === 'te'
              ? 'ప్రత్యక్ష అమ్మకాలు • సున్నా దళారీలు • 98% నేరుగా మీ బ్యాంక్ ఖాతాకు'
              : 'Direct Farm-to-Consumer • 0% Middlemen • 98% Net Direct Bank Settlement'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => {
              speakAudioPrompt(
                lang === 'te'
                  ? 'మీ రైతు డ్యాష్‌బోర్డ్‌కు స్వాగతం. ఈరోజు మీ అమ్మకాలు 11 వేల రూపాయలు.'
                  : 'Welcome to your farmer dashboard. Your today sales are 11,000 rupees.'
              );
            }}
            aria-label="Audio summary"
            className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/70 hover:bg-slate-700 text-white transition active:scale-95"
            title="Listen to audio overview"
          >
            <Volume2 className="w-4 h-4 text-rythu-400" />
          </button>

          <Link
            to="/farmer/add-product"
            className="flex items-center space-x-2 bg-rythu-600 hover:bg-rythu-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition active:scale-95 shadow-md"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            <span>{lang === 'te' ? '+ కొత్త పంట నమోదు' : '+ Add Produce'}</span>
          </Link>
        </div>
      </div>

      {/* Universal Clickable Stat Cards (Smooth Card Elevation) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          to="/orders"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Today's Gross</span>
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">₹{stats.todaySales.toLocaleString()}</span>
            <span className="text-xs text-slate-600 font-medium block mt-1">3 orders settled today</span>
          </div>
        </Link>

        <Link
          to="/orders"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Net Realized Payout</span>
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">₹{stats.totalEarned.toLocaleString()}</span>
            <span className="text-xs text-slate-600 font-medium block mt-1">98% direct payout rate</span>
          </div>
        </Link>

        <Link
          to="/inventory"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Active Harvest Stock</span>
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">900 kg</span>
            <span className="text-xs text-rythu-700 font-bold block mt-1">3 active listings • Manage Hub &rarr;</span>
          </div>
        </Link>

        <Link
          to="/prices"
          className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-slate-600 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Mandi Spread Gain</span>
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-rythu-700">+14.2%</span>
            <span className="text-xs text-slate-600 font-medium block mt-1">Above Guntur AMC middleman</span>
          </div>
        </Link>
      </div>

      {/* 4 Interactive Quick Tools (Smooth Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setIsScannerOpen(true)}
          className="p-3.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl text-left transition-all duration-200 flex items-center justify-between shadow-card hover:shadow-card-hover hover:-translate-y-0.5"
        >
          <div>
            <span className="text-[10px] uppercase tracking-wider text-rythu-700 block font-bold">Computer Vision</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 block mt-0.5">AI Crop Quality Scan</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <Camera className="w-4 h-4" />
          </div>
        </button>

        <button
          onClick={() => setIsForecastOpen(true)}
          className="p-3.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl text-left transition-all duration-200 flex items-center justify-between shadow-card hover:shadow-card-hover hover:-translate-y-0.5"
        >
          <div>
            <span className="text-[10px] uppercase tracking-wider text-rythu-700 block font-bold">Market Intel</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 block mt-0.5">7-Day Price Forecast</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        </button>

        <button
          onClick={() => setIsCustomCropOpen(true)}
          className="p-3.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl text-left transition-all duration-200 flex items-center justify-between shadow-card hover:shadow-card-hover hover:-translate-y-0.5"
        >
          <div>
            <span className="text-[10px] uppercase tracking-wider text-rythu-700 block font-bold">Ecosystem Catalog</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 block mt-0.5">Register Custom Crop</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <PlusCircle className="w-4 h-4" />
          </div>
        </button>

        <Link
          to="/farmer/onboard"
          className="p-3.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl text-left transition-all duration-200 flex items-center justify-between shadow-card hover:shadow-card-hover hover:-translate-y-0.5"
        >
          <div>
            <span className="text-[10px] uppercase tracking-wider text-rythu-700 block font-bold">Compliance</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 block mt-0.5">Land Records KYC</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <FileCheck className="w-4 h-4" />
          </div>
        </Link>
      </div>

      {/* DEDICATED REAL-TIME INVENTORY & STOCK MANAGEMENT MODULE (With Images & High Contrast Fonts) */}
      <div id="inventory-section" className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-rythu-50 flex items-center justify-center text-rythu-700">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                {lang === 'te' ? 'ప్రత్యక్ష ఇన్వెంటరీ & స్టాక్ నిర్వహణ' : 'Real-Time Inventory & Stock Control'}
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Automatic atomic decrement on customer orders • 1-click batch replenishment
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2.5 self-start sm:self-auto">
            <Link
              to="/inventory"
              className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5"
            >
              <span>Full Stock Hub</span>
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </Link>
            <Link
              to="/farmer/add-product"
              className="text-xs bg-rythu-600 hover:bg-rythu-500 text-white font-bold px-3.5 py-2 rounded-xl transition shadow-xs flex items-center space-x-1"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{lang === 'te' ? '+ కొత్త పంట' : '+ Add Listing'}</span>
            </Link>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold">
            {te ? 'పంటలను వెతకండి' : 'Search your produce'}
            <input type="search" value={stockSearch} onChange={(event) => setStockSearch(event.target.value)} className={tableInputClass} placeholder={te ? 'పేరు, బ్యాచ్ లేదా SKU' : 'Produce, batch, or SKU'} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {te ? 'స్టాక్ స్థితి' : 'Stock status'}
            <select value={stockStatus} onChange={(event) => setStockStatus(event.target.value)} className={tableInputClass}>
              <option value="">{te ? 'అన్ని స్థితులు' : 'All statuses'}</option>
              <option value="low">{te ? 'తక్కువ స్టాక్' : 'Low stock'}</option>
              <option value="out">{te ? 'స్టాక్ లేదు' : 'Out of stock'}</option>
              <option value="available">{te ? 'స్టాక్ ఉంది' : 'In stock'}</option>
            </select>
          </label>
        </div>
        <DataTable
          label={te ? 'రైతు స్టాక్' : 'Farmer stock'}
          rows={farmerProduce.filter((item) => {
            const status = item.quantity === 0 ? 'out' : item.quantity < 50 ? 'low' : 'available';
            return (!stockStatus || status === stockStatus) && [item.name_en, item.name_te, item.sku, item.batch_no].some((value) => value.toLowerCase().includes(stockSearch.trim().toLowerCase()));
          })}
          columns={stockColumns}
          rowKey={(item) => item.id}
        />
      </div>

      {/* TARGETED BUSINESS ANALYTICS PANEL (High-Utility for Farmers) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-rythu-600" />
            <h3 className="font-extrabold text-base text-slate-900">
              Farmer Business Analytics & Demand Intelligence
            </h3>
          </div>
          <span className="text-xs font-bold bg-rythu-50 text-rythu-700 px-2.5 py-1 rounded-md border border-rythu-200">
            AP Mandi Real-time Sync
          </span>
        </div>

        {/* 4 High-Utility Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-600 text-[11px] block uppercase font-bold">Sell-Through Rate</span>
            <span className="text-lg font-extrabold text-slate-900 mt-1 block">94.2%</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">Sold before shelf-life expires</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-600 text-[11px] block uppercase font-bold">Repeat Consumer Rate</span>
            <span className="text-lg font-extrabold text-slate-900 mt-1 block">68.5%</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">Loyal household buyers</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-600 text-[11px] block uppercase font-bold">Avg Customer Rating</span>
            <span className="text-lg font-extrabold text-slate-900 mt-1 block">4.9 / 5.0</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">Based on 142 deliveries</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-600 text-[11px] block uppercase font-bold">30-Day Revenue Projection</span>
            <span className="text-lg font-extrabold text-rythu-700 mt-1 block">₹1,12,000</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">Based on 6-mo velocity</span>
          </div>
        </div>

        {/* Mandi Demand Heatmap Table */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 flex items-center space-x-1.5 text-sm">
              <Flame className="w-4 h-4 text-orange-500" />
              <span>Top AP Mandi Consumer Demand Heatmap</span>
            </span>
            <span className="text-slate-600 text-xs font-medium">Updated every 30 mins</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            {mandiDemandData.map((d) => (
              <div key={d.crop} className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900">{d.crop}</span>
                  <span className="text-xs text-rythu-700 font-extrabold">{d.priceChange}</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-rythu-600 h-full rounded-full" style={{ width: `${d.demandScore}%` }}></div>
                </div>
                <span className="text-[11px] text-slate-600 font-semibold block">Demand Index: {d.demandScore}/100</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly Net Income Visual Chart (Royal Blue Theme) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm uppercase tracking-wider">
            <TrendingUp className="w-4 h-4 text-rythu-600" />
            <span>Monthly Net Farmer Income (6-Month Trend)</span>
          </div>
          <span className="text-xs bg-rythu-50 text-rythu-700 font-bold px-2.5 py-0.5 rounded-md border border-rythu-200">
            +32% Growth
          </span>
        </div>

        <div className="h-48 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={incomeTrendData}>
              <defs>
                <linearGradient id="netIncomeColorBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="#64748B" fontSize={11} fontStyle="bold" />
              <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `₹${v / 1000}k`} />
              <Tooltip formatter={(value: any) => [`₹${value}`, 'Net Earnings']} />
              <Area
                type="monotone"
                dataKey="net"
                stroke="#1D4ED8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#netIncomeColorBlue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weather & Advisory */}
      {advisory && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm">
              <CloudSun className="w-4 h-4 text-rythu-600" />
              <span>Agri Weather & Crop Advisory ({advisory.district})</span>
            </div>
            <span className="text-xs text-slate-500 font-medium">{advisory.date}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-slate-500 text-[10px] block uppercase font-bold">Temperature</span>
              <span className="font-extrabold text-slate-900 text-base">{advisory.weather.temperature_celsius}°C</span>
              <span className="text-xs text-slate-600 block mt-0.5">{advisory.weather.condition}</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-slate-500 text-[10px] block uppercase font-bold">Rainfall 48h</span>
              <span className="font-extrabold text-slate-900 text-base">{advisory.weather.rain_forecast_next_48h}</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
              <span className="text-slate-500 text-[10px] block uppercase font-bold">Spraying Advisory</span>
              <span className="text-xs text-slate-800 font-semibold block mt-0.5">{advisory.weather.spraying_advisory}</span>
            </div>
          </div>
        </div>
      )}

      {/* Double-Entry Settlement Banner (Dark Blue Gradient) */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rythu-950 text-white rounded-2xl border border-slate-800 p-5 space-y-3 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-rythu-400" />
            <h3 className="font-bold text-sm text-white uppercase tracking-wider">
              Transparent Double-Entry Settlement (98% Direct Credit)
            </h3>
          </div>
        </div>
        <p className="text-xs text-slate-300 font-medium">{t.farmer.netEarningNotice}</p>
        <div className="grid grid-cols-3 gap-3 pt-2 text-center text-xs">
          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase font-bold">Gross Sales</span>
            <span className="font-extrabold text-white text-base">₹{ledgerSummary?.total_gross_sales || 86200}</span>
          </div>
          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase font-bold">Platform Fee (2%)</span>
            <span className="font-bold text-slate-400 text-base">-₹{ledgerSummary?.total_platform_fee || 1724}</span>
          </div>
          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[10px] block uppercase font-bold">Net Payout</span>
            <span className="font-extrabold text-rythu-300 text-base">₹{ledgerSummary?.total_net_earnings || 84476}</span>
          </div>
        </div>
      </div>

      {/* Global Modals for Farmer */}
      <AICropScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
      <AIForecastModal isOpen={isForecastOpen} onClose={() => setIsForecastOpen(false)} />
      <AddCustomCropModal
        isOpen={isCustomCropOpen}
        onClose={() => setIsCustomCropOpen(false)}
        onAdded={() => {
          showNotification(lang === 'te' ? 'కొత్త పంట నమోదు చేయబడింది!' : 'Custom crop registered!');
        }}
      />

      {/* Premium On-Screen Custom Modal for Updating Stock & Price */}
      {editModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Dark Blue Header */}
            <div className="p-4 bg-gradient-to-r from-slate-950 to-rythu-950 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-rythu-900/60 border border-rythu-700/60 flex items-center justify-center text-rythu-300">
                  {editModal.type === 'STOCK' ? (
                    <Package className="w-4 h-4" />
                  ) : (
                    <DollarSign className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-xs sm:text-sm leading-tight text-white">
                    {editModal.type === 'STOCK' ? 'Update Harvest Stock' : 'Update Asking Price'}
                  </h3>
                  <p className="text-[11px] text-slate-300 truncate max-w-[200px]">
                    {editModal.productName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditModal({ ...editModal, isOpen: false })}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-slate-600 font-medium">Currently Listed:</span>
                <span className="font-extrabold text-slate-900">
                  {editModal.currentValue} {editModal.type === 'STOCK' ? editModal.unit : `₹/${editModal.unit}`}
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  {editModal.type === 'STOCK' ? 'Enter Updated Stock Quantity' : 'Enter Updated Asking Price (₹)'}
                </label>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() =>
                      setInputValue((prev) => Math.max(1, prev - (editModal.type === 'STOCK' ? 10 : 2)))
                    }
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-base flex items-center justify-center border border-slate-300"
                  >
                    -
                  </button>

                  <input
                    type="number"
                    min="1"
                    value={inputValue}
                    onChange={(e) => setInputValue(Math.max(1, Number(e.target.value)))}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-center text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  />

                  <button
                    type="button"
                    onClick={() => setInputValue((prev) => prev + (editModal.type === 'STOCK' ? 10 : 2))}
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-base flex items-center justify-center border border-slate-300"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-600 uppercase tracking-wider font-bold block">
                  Quick Presets:
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {(editModal.type === 'STOCK' ? [50, 100, 250, 500] : [20, 30, 50, 100]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setInputValue(val)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        inputValue === val
                          ? 'bg-rythu-600 text-white border-rythu-600 shadow-xs'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {editModal.type === 'STOCK' ? `${val} kg` : `₹${val}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditModal({ ...editModal, isOpen: false })}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModal}
                  className="py-2.5 px-3 bg-rythu-600 hover:bg-rythu-500 text-white rounded-xl font-bold text-xs transition shadow-xs"
                >
                  Confirm & Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
