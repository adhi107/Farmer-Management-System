import React, { useEffect, useState } from 'react';
import { DataTable, tableInputClass, type TableColumn } from '../components/DataTable';
import { getWorkspace } from '../workspace';
import { useAppStore } from '../store/useAppStore';
import {
  Package,
  PlusCircle,
  TrendingUp,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  CheckCircle2,
  X,
  Edit2,
  Edit3,
  DollarSign,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Bell,
  Send,
  Download,
  Building2,
  MapPin,
  ShieldCheck,
  Check,
  RefreshCw,
  Archive,
  Eye,
  Sliders,
  ChevronRight,
  FileSpreadsheet,
  Boxes,
  Warehouse
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface InventoryItem {
  id: string;
  sku: string;
  batchNo: string;
  name_en: string;
  name_te: string;
  variety: string;
  category: string;
  grade: string;
  organic: boolean;
  availableStock: number;
  reservedStock: number;
  unit: string;
  pricePerUnit: number;
  benchmarkPrice: number;
  shelfLifeDays: number;
  harvestDate: string;
  storageLocation: string;
  image: string;
  waitlistSubscribers: number;
}

interface StockMovement {
  id: string;
  timestamp: string;
  sku: string;
  productName: string;
  type: 'ORDER_DECREMENT' | 'HARVEST_INTAKE' | 'B2B_ALLOCATION' | 'ADJUSTMENT';
  deltaQty: number;
  unit: string;
  reference: string;
  balanceAfter: number;
}

export const InventoryManagementPage: React.FC = () => {
  const {
    lang,
    user,
    showNotification,
    products,
    updateProductPrice,
    updateProductStock,
    quickRestockProduct,
    updateProductDetails
  } = useAppStore();
  const farmer = getWorkspace(user).home === 'farm';
  const te = lang === 'te';
  const warehouseKey = 'rc_warehouse_' + user.userId;
  const [viewedInventoryId, setViewedInventoryId] = useState<string | null>(null);
  const [movementFilter, setMovementFilter] = useState('');
  const [warehouseDraft, setWarehouseDraft] = useState({ name: '', sku: '', unit: 'kg', quantity: 0, price: 0 });
  const [showWarehouseForm, setShowWarehouseForm] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'EXPIRING'>('ALL');
  const [sortBy, setSortBy] = useState<'STOCK_DESC' | 'STOCK_ASC' | 'EXPIRY_ASC' | 'VALUE_DESC'>('STOCK_DESC');

  // Master Inventory State
  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    if (!farmer) {
      try {
        const saved = localStorage.getItem(warehouseKey);
        const parsed = saved ? JSON.parse(saved) : null;
        if (Array.isArray(parsed)) return parsed;
      } catch {}
      if (user.phone !== '+910000000102') return [];
    }
    return [
    {
      id: 'inv_1',
      sku: 'SKU-GUN-TOM-01',
      batchNo: 'BTH-2026-1102A',
      name_en: 'Fresh Country Tomatoes',
      name_te: 'తాజా నాటు టమాటాలు',
      variety: 'Native Country Variety (నాటు రకం)',
      category: 'Vegetables',
      grade: 'Grade A Premium',
      organic: true,
      availableStock: 250,
      reservedStock: 40,
      unit: 'kg',
      pricePerUnit: 22,
      benchmarkPrice: 28,
      shelfLifeDays: 5,
      harvestDate: 'Today (06:00 AM)',
      storageLocation: 'Tenali Mandi Bay 4 (Cool Shade)',
      image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&auto=format&fit=crop&q=80',
      waitlistSubscribers: 0
    },
    {
      id: 'inv_2',
      sku: 'SKU-GUN-CHI-02',
      batchNo: 'BTH-2026-1030C',
      name_en: 'Guntur Teja Dry Chilli',
      name_te: 'గుంటూరు తేజ ఎండు మిర్చి',
      variety: 'Teja S17 Export Quality',
      category: 'Spices',
      grade: 'Grade A Export',
      organic: true,
      availableStock: 320,
      reservedStock: 25,
      unit: 'kg',
      pricePerUnit: 165,
      benchmarkPrice: 190,
      shelfLifeDays: 180,
      harvestDate: 'Sun-dried 2 days ago',
      storageLocation: 'Guntur Mirchi Yard Godown #3',
      image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=500&auto=format&fit=crop&q=80',
      waitlistSubscribers: 0
    },
    {
      id: 'inv_3',
      sku: 'SKU-KUR-ONI-03',
      batchNo: 'BTH-2026-1028K',
      name_en: 'Kurnool Red Onions',
      name_te: 'కర్నూలు ఎర్ర ఉల్లిపాయలు',
      variety: 'Medium Pungent Red Globe',
      category: 'Vegetables',
      grade: 'Grade A Standard',
      organic: false,
      availableStock: 0,
      reservedStock: 0,
      unit: 'kg',
      pricePerUnit: 28,
      benchmarkPrice: 36,
      shelfLifeDays: 35,
      harvestDate: 'Cured harvest (3 days ago)',
      storageLocation: 'Nandyal Mandi Well-Ventilated Shed',
      image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=500&auto=format&fit=crop&q=80',
      waitlistSubscribers: 38
    },
    {
      id: 'inv_4',
      sku: 'SKU-KRI-RIC-04',
      batchNo: 'BTH-2025-0815R',
      name_en: 'Sona Masoori Aged Rice',
      name_te: 'సోనా మసూరి వరి బియ్యం',
      variety: 'BPT 5204 Aged Grain',
      category: 'Grains',
      grade: 'Grade A Aged',
      organic: false,
      availableStock: 1200,
      reservedStock: 150,
      unit: 'kg',
      pricePerUnit: 48,
      benchmarkPrice: 58,
      shelfLifeDays: 365,
      harvestDate: '12-Month Aged Season Stock',
      storageLocation: 'Tenali Canal Basin Warehouse Bin 12',
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80',
      waitlistSubscribers: 0
    },
    {
      id: 'inv_5',
      sku: 'SKU-GUN-GON-05',
      batchNo: 'BTH-2026-1102G',
      name_en: 'Fresh Red Gongura Bunches',
      name_te: 'గుంటూరు నాటు ఎర్ర గోంగూర',
      variety: 'Traditional Sour Red Stem (ఎర్ర పుల్ల)',
      category: 'Vegetables',
      grade: 'Grade A Fresh Leaf',
      organic: true,
      availableStock: 45,
      reservedStock: 10,
      unit: 'bunch',
      pricePerUnit: 18,
      benchmarkPrice: 25,
      shelfLifeDays: 2,
      harvestDate: 'Today Dawn (05:30 AM)',
      storageLocation: 'Kollipara Farm Gate Moist Crates',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
      waitlistSubscribers: 0
    },
    {
      id: 'inv_6',
      sku: 'SKU-GUN-TUR-06',
      batchNo: 'BTH-2026-0920T',
      name_en: 'Duggirala Pure Turmeric',
      name_te: 'దుగ్గిరాల పసుపు కొమ్ములు',
      variety: 'High Curcumin (5.2%) GI Variety',
      category: 'Spices',
      grade: 'Grade A High Curcumin',
      organic: true,
      availableStock: 0,
      reservedStock: 0,
      unit: 'kg',
      pricePerUnit: 130,
      benchmarkPrice: 155,
      shelfLifeDays: 365,
      harvestDate: 'Sun-cured and naturally polished',
      storageLocation: 'Duggirala Dry Burlap Vault',
      image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=500&auto=format&fit=crop&q=80',
      waitlistSubscribers: 19
    }
    ];
  });
  useEffect(() => {
    if (!farmer) localStorage.setItem(warehouseKey, JSON.stringify(inventory));
  }, [farmer, inventory, warehouseKey]);

  // Movement & Audit Logs
  const [movements, setMovements] = useState<StockMovement[]>([
    {
      id: 'MOV-1001',
      timestamp: 'Today, 04:30 PM',
      sku: 'SKU-GUN-TOM-01',
      productName: 'Fresh Country Tomatoes',
      type: 'ORDER_DECREMENT',
      deltaQty: -20,
      unit: 'kg',
      reference: 'Order #RC-20261102-LK01 (Lakshmi Devi)',
      balanceAfter: 250
    },
    {
      id: 'MOV-1002',
      timestamp: 'Today, 02:15 PM',
      sku: 'SKU-KRI-RIC-04',
      productName: 'Sona Masoori Aged Rice',
      type: 'B2B_ALLOCATION',
      deltaQty: -100,
      unit: 'kg',
      reference: 'B2B Contract #CNT-902 Swagath Grand',
      balanceAfter: 1200
    },
    {
      id: 'MOV-1003',
      timestamp: 'Today, 08:00 AM',
      sku: 'SKU-GUN-TOM-01',
      productName: 'Fresh Country Tomatoes',
      type: 'HARVEST_INTAKE',
      deltaQty: +150,
      unit: 'kg',
      reference: 'Batch Intake BTH-2026-1102A',
      balanceAfter: 270
    },
    {
      id: 'MOV-1004',
      timestamp: 'Yesterday, 05:45 PM',
      sku: 'SKU-KUR-ONI-03',
      productName: 'Kurnool Red Onions',
      type: 'ORDER_DECREMENT',
      deltaQty: -180,
      unit: 'kg',
      reference: 'Order #RC-20261101-WS99 (Lot Exhausted)',
      balanceAfter: 0
    }
  ]);

  // Modals
  const [isIntakeModalOpen, setIsIntakeModalOpen] = useState(false);
  const [intakeForm, setIntakeForm] = useState({
    sku: 'SKU-GUN-TOM-01',
    batchNo: `BTH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-N`,
    intakeQty: 100,
    unit: 'kg',
    storageLocation: 'Tenali Mandi Shed #2',
    notes: 'Grade A sorted harvest lot'
  });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState('Moisture Loss / Sorting Shrinkage');

  const ownListings = farmer ? products.filter((product) =>
    product.farmer_id ? product.farmer_id === user.userId : Boolean(user.fullName) && product.farmer_name?.trim().toLowerCase() === user.fullName.trim().toLowerCase()
  ) : [];
  const effectiveInventory = farmer ? ownListings.map((product): InventoryItem => {
    const local = inventory.find((item) => item.sku === product.sku || item.name_en === product.name_en);
    return {
      id: product.id,
      sku: product.sku || product.id,
      batchNo: local?.batchNo || product.batch_no || '—',
      name_en: product.name_en,
      name_te: product.name_te,
      variety: product.variety,
      category: product.category_slug,
      grade: product.quality_grade,
      organic: product.organic_certified,
      availableStock: product.available_quantity,
      reservedStock: product.reserved_quantity ?? 0,
      unit: product.unit,
      pricePerUnit: product.price_per_unit,
      benchmarkPrice: product.benchmark_price,
      shelfLifeDays: product.shelf_life_days,
      harvestDate: product.harvest_date,
      storageLocation: local?.storageLocation || product.farm_location_name,
      image: product.image,
      waitlistSubscribers: local?.waitlistSubscribers ?? 0
    };
  }) : inventory;
  const visibleMovements = movements.filter((movement) =>
    effectiveInventory.some((item) => item.sku === movement.sku) &&
    (!movementFilter || movement.type === movementFilter)
  );

  function addWarehouseItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = warehouseDraft.name.trim();
    const sku = warehouseDraft.sku.trim();
    if (!name || !sku || inventory.some((item) => item.sku.toLowerCase() === sku.toLowerCase())) {
      showNotification(te ? 'కొత్త SKU మరియు పంట పేరు నమోదు చేయండి.' : 'Enter a product name and a unique SKU.');
      return;
    }
    setInventory((previous) => [...previous, {
      id: `warehouse-${Date.now()}`, sku, name_en: name, name_te: name,
      availableStock: warehouseDraft.quantity, pricePerUnit: warehouseDraft.price, unit: warehouseDraft.unit,
      reservedStock: 0, waitlistSubscribers: 0, benchmarkPrice: 0, shelfLifeDays: 0,
      batchNo: '—', variety: '—', category: '—', grade: '—', organic: false,
      harvestDate: '—', storageLocation: '—', image: ''
    }]);
    setWarehouseDraft({ name: '', sku: '', unit: 'kg', quantity: 0, price: 0 });
    setShowWarehouseForm(false);
    setStatusFilter('ALL');
    setSearchQuery('');
  }

  // Executive Metrics computed from real-time effective inventory
  const totalStockKg = effectiveInventory.reduce((acc, i) => acc + (i.unit === 'kg' ? i.availableStock : 0), 0);
  const totalReservedKg = effectiveInventory.reduce((acc, i) => acc + (i.unit === 'kg' ? i.reservedStock : 0), 0);
  const totalAssetValue = effectiveInventory.reduce((acc, i) => acc + (i.availableStock * i.pricePerUnit), 0);
  const lowStockCount = effectiveInventory.filter(i => i.availableStock > 0 && i.availableStock < 50).length;
  const outOfStockCount = effectiveInventory.filter(i => i.availableStock <= 0).length;
  const totalWaitlisted = effectiveInventory.reduce((acc, i) => acc + i.waitlistSubscribers, 0);
  const expiringCount = effectiveInventory.filter(i => i.shelfLifeDays <= 3 && i.availableStock > 0).length;

  // 1-Click Quick Restock (Real-time synced across whole app)
  const handleQuickRestock = (item: InventoryItem, delta: number) => {
    const updatedQty = item.availableStock + delta;
    setInventory(prev =>
      prev.map(i =>
        i.id === item.id ? { ...i, availableStock: updatedQty } : i
      )
    );

    // Sync globally with central products store
    if (farmer) quickRestockProduct(item.id, delta);

    const newMov: StockMovement = {
      id: `MOV-${Date.now()}`,
      timestamp: 'Just now',
      sku: item.sku,
      productName: item.name_en,
      type: 'HARVEST_INTAKE',
      deltaQty: delta,
      unit: item.unit,
      reference: `Quick 1-Click Harvest Restock (+${delta} ${item.unit})`,
      balanceAfter: updatedQty
    };
    setMovements(prev => [newMov, ...prev]);

    showNotification(
      lang === 'te'
        ? `+${delta} ${item.unit} స్టాక్ చేర్చబడింది! వినియోగదారుల మార్కెట్‌లో వెంటనే అందుబాటులోకి వచ్చింది.`
        : `+${delta} ${item.unit} restocked for ${item.name_en}! Live on consumer marketplace immediately.`
    );
  };

  // Submit Batch Intake
  const handleSaveIntake = (e: React.FormEvent) => {
    e.preventDefault();
    const target = effectiveInventory.find(i => i.sku === intakeForm.sku) ?? effectiveInventory[0];
    if (!target) return;

    const newStock = target.availableStock + Number(intakeForm.intakeQty);
    setInventory(prev =>
      prev.map(i =>
        i.sku === target.sku
          ? {
              ...i,
              availableStock: newStock,
              batchNo: intakeForm.batchNo,
              storageLocation: intakeForm.storageLocation
            }
          : i
      )
    );

    // Sync globally with central products store
    if (farmer) quickRestockProduct(target.id, Number(intakeForm.intakeQty));

    const newMov: StockMovement = {
      id: `MOV-${Date.now()}`,
      timestamp: 'Just now',
      sku: target.sku,
      productName: target.name_en,
      type: 'HARVEST_INTAKE',
      deltaQty: Number(intakeForm.intakeQty),
      unit: target.unit,
      reference: `Intake Batch ${intakeForm.batchNo} (${intakeForm.notes})`,
      balanceAfter: newStock
    };
    setMovements(prev => [newMov, ...prev]);

    showNotification(
      lang === 'te'
        ? `కొత్త బ్యాచ్ ${intakeForm.batchNo} ఇన్వెంటరీలో చేర్చబడింది!`
        : `Harvest Batch ${intakeForm.batchNo} (+${intakeForm.intakeQty} ${target.unit}) successfully added!`
    );
    setIsIntakeModalOpen(false);
  };

  // Submit Adjustment
  const handleSaveAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;

    const adjustmentDelta = Number(adjustQty);
    const newStock = Math.max(0, adjustItem.availableStock + adjustmentDelta);

    setInventory(prev =>
      prev.map(i => (i.id === adjustItem.id ? { ...i, availableStock: newStock } : i))
    );

    // Sync globally with central products store
    if (farmer) updateProductStock(adjustItem.id, newStock);

    const newMov: StockMovement = {
      id: `MOV-${Date.now()}`,
      timestamp: 'Just now',
      sku: adjustItem.sku,
      productName: adjustItem.name_en,
      type: 'ADJUSTMENT',
      deltaQty: adjustmentDelta,
      unit: adjustItem.unit,
      reference: `Audit Adjustment: ${adjustReason}`,
      balanceAfter: newStock
    };
    setMovements(prev => [newMov, ...prev]);

    showNotification(
      lang === 'te'
        ? `ఇన్వెంటరీ సర్దుబాటు పూర్తయింది. ప్రస్తుత నిల్వ: ${newStock} ${adjustItem.unit}`
        : `Stock adjusted by ${adjustmentDelta > 0 ? '+' : ''}${adjustmentDelta} ${adjustItem.unit}. New balance: ${newStock} ${adjustItem.unit}`
    );
    setIsAdjustmentModalOpen(false);
  };

  // Submit Edit Listing
  const handleSaveEditListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    setInventory(prev =>
      prev.map(i => (i.id === editingItem.id ? editingItem : i))
    );

    // Sync globally with central products store so marketplace updates immediately
    if (farmer) {
      updateProductPrice(editingItem.id, editingItem.pricePerUnit);
      updateProductStock(editingItem.id, editingItem.availableStock);
    }

    showNotification(
      lang === 'te'
        ? `${editingItem.name_te || editingItem.name_en} వివరాలు, ధర (₹${editingItem.pricePerUnit}) నవీకరించబడ్డాయి!`
        : `${editingItem.name_en} pricing (₹${editingItem.pricePerUnit}) and stock updated in real time!`
    );
    setIsEditModalOpen(false);
  };

  // Dispatch Stock Waitlist Alert
  const handleNotifySubscribers = (item: InventoryItem) => {
    showNotification(
      lang === 'te'
        ? `${item.waitlistSubscribers} మంది వినియోగదారులకు స్టాక్ అలర్ట్ SMS & WhatsApp ద్వారా విజయవంతంగా పంపబడింది!`
        : `Restock notification dispatched to ${item.waitlistSubscribers} waitlisted buyers via SMS and WhatsApp!`
    );
    setInventory(prev =>
      prev.map(i => (i.id === item.id ? { ...i, waitlistSubscribers: 0 } : i))
    );
  };

  // Export CSV
  const handleExportStockSheet = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SKU,Batch,Crop,Variety,Grade,Available,Reserved,Unit,Price,Location,ShelfLifeDays']
        .concat(
          effectiveInventory.map(
            i =>
              `${i.sku},${i.batchNo},"${i.name_en}","${i.variety}",${i.grade},${i.availableStock},${i.reservedStock},${i.unit},${i.pricePerUnit},"${i.storageLocation}",${i.shelfLifeDays}`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `RythuConnect_Inventory_Audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('Inventory Audit Sheet CSV downloaded!');
  };

  // Filtering and Sorting
  const filteredInventory = effectiveInventory
    .filter(item => {
      const matchesSearch =
        searchQuery === '' ||
        item.name_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.name_te.includes(searchQuery) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.batchNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.storageLocation.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'IN_STOCK' && item.availableStock >= 50) ||
        (statusFilter === 'LOW_STOCK' && item.availableStock > 0 && item.availableStock < 50) ||
        (statusFilter === 'OUT_OF_STOCK' && item.availableStock <= 0) ||
        (statusFilter === 'EXPIRING' && item.shelfLifeDays <= 3 && item.availableStock > 0);

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'STOCK_DESC') return b.availableStock - a.availableStock;
      if (sortBy === 'STOCK_ASC') return a.availableStock - b.availableStock;
      if (sortBy === 'EXPIRY_ASC') return a.shelfLifeDays - b.shelfLifeDays;
      if (sortBy === 'VALUE_DESC')
        return b.availableStock * b.pricePerUnit - a.availableStock * a.pricePerUnit;
      return 0;
    });

  return (
    <div className="space-y-5">
      {/* Module Hero Header (Dark Blue Gradient with Crisp Typography) */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] bg-blue-900/60 border border-blue-700/60 text-blue-200 px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider">
              Warehouse & Stock Control
            </span>
            <span className="text-xs text-slate-300 font-medium">
              Role: {user.role} • {user.district || 'Guntur'} District Hub
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {lang === 'te' ? 'పంట ఇన్వెంటరీ & బ్యాచ్ స్టాక్ నిర్వహణ' : 'Harvest Inventory & Batch Control Hub'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-normal max-w-2xl">
            {lang === 'te'
              ? 'రియల్-టైమ్ స్టాక్ తగ్గింపు • Zepto తరహా అవుట్-ఆఫ్-స్టాక్ అలర్ట్స్ • 1-క్లిక్ క్విక్ రీస్టాక్'
              : 'Live atomic order decrement • Zepto-level out of stock controls • 1-click batch replenishment'}
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExportStockSheet}
            className="flex items-center space-x-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition active:scale-95 shadow-sm"
            title="Download CSV Inventory Audit Sheet"
          >
            <Download className="w-4 h-4 text-slate-300" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            onClick={() => setIsIntakeModalOpen(true)}
            className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition active:scale-95 shadow-md shadow-blue-950/40"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            <span>+ New Batch Intake</span>
          </button>
        </div>
      </div>

      {/* 6 Executive Metric Cards (Smooth Elevation + Crisp Labels) */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200">
          <span className="text-slate-500 text-[11px] font-medium uppercase tracking-wider block">Live Harvest Stock</span>
          <span className="text-xl font-bold text-slate-900 mt-1 block">{totalStockKg.toLocaleString()} kg</span>
          <span className="text-[11px] text-slate-600 font-medium mt-1 block">{inventory.length} active listings</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200">
          <span className="text-slate-500 text-[11px] font-medium uppercase tracking-wider block">Reserved for Orders</span>
          <span className="text-xl font-bold text-blue-900 mt-1 block">{totalReservedKg.toLocaleString()} kg</span>
          <span className="text-[11px] text-slate-600 font-medium mt-1 block">Locked in dispatches</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200">
          <span className="text-slate-500 text-[11px] font-medium uppercase tracking-wider block">Asset Valuation</span>
          <span className="text-xl font-bold text-slate-900 mt-1 block">₹{totalAssetValue.toLocaleString()}</span>
          <span className="text-[11px] text-slate-600 font-medium mt-1 block">At farm gate asking prices</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200">
          <span className="text-slate-500 text-[11px] font-medium uppercase tracking-wider block">Low Stock (&lt;50kg)</span>
          <span className={`text-xl font-bold mt-1 block ${lowStockCount > 0 ? 'text-blue-900' : 'text-slate-400'}`}>
            {lowStockCount} Items
          </span>
          <span className="text-[11px] text-slate-600 font-medium mt-1 block">Restock alert warning</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200">
          <span className="text-slate-500 text-[11px] font-medium uppercase tracking-wider block">Out of Stock</span>
          <span className={`text-xl font-bold mt-1 block ${outOfStockCount > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
            {outOfStockCount} Items
          </span>
          <span className="text-[11px] text-blue-700 font-semibold mt-1 block">{totalWaitlisted} buyers waitlisted</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200">
          <span className="text-slate-500 text-[11px] font-medium uppercase tracking-wider block">Expiring in &le;3 Days</span>
          <span className={`text-xl font-bold mt-1 block ${expiringCount > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
            {expiringCount} Lots
          </span>
          <span className="text-[11px] text-slate-600 font-medium mt-1 block">Eligible for clearance</span>
        </div>
      </div>

      {/* Out-of-Stock Zepto Waitlist Notification Bar (Dark Blue Accent) */}
      {totalWaitlisted > 0 && (
        <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-900/60 border border-blue-700/60 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <p className="font-bold text-sm text-white">
                Zepto-Style Consumer Waitlist Alert ({totalWaitlisted} Subscribed Consumers)
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Consumers requested restock alerts for Kurnool Red Onions or Duggirala Turmeric.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              inventory
                .filter(i => i.waitlistSubscribers > 0)
                .forEach(i => handleNotifySubscribers(i));
            }}
            className="self-start sm:self-auto bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl font-bold transition flex items-center space-x-2 shadow-sm"
          >
            <Send className="w-4 h-4 text-white" />
            <span>Send Stock Alert Blast (SMS & WhatsApp)</span>
          </button>
        </div>
      )}

      {/* Filter, Search & Sort Control Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-card space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by crop, variety, SKU, batch code, or warehouse bin location..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium transition"
            />
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-xs font-semibold text-slate-600">Sort By:</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="STOCK_DESC">Highest Stock</option>
              <option value="STOCK_ASC">Lowest Stock</option>
              <option value="EXPIRY_ASC">Earliest Expiry First</option>
              <option value="VALUE_DESC">Highest Asset Value</option>
            </select>
          </div>
        </div>

        {/* Status Filter Chips */}
        <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap font-semibold ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Inventory ({inventory.length})
          </button>

          <button
            onClick={() => setStatusFilter('IN_STOCK')}
            className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap font-semibold ${
              statusFilter === 'IN_STOCK'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            In Stock ({effectiveInventory.filter(i => i.availableStock >= 50).length})
          </button>

          <button
            onClick={() => setStatusFilter('LOW_STOCK')}
            className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap font-semibold ${
              statusFilter === 'LOW_STOCK'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Low Stock Alerts ({lowStockCount})
          </button>

          <button
            onClick={() => setStatusFilter('OUT_OF_STOCK')}
            className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap font-semibold ${
              statusFilter === 'OUT_OF_STOCK'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Out of Stock ({outOfStockCount})
          </button>

          <button
            onClick={() => setStatusFilter('EXPIRING')}
            className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap font-semibold ${
              statusFilter === 'EXPIRING'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Expiring &le;3 Days ({expiringCount})
          </button>
        </div>
      </div>

      {!farmer && (
        <button type="button" onClick={() => setShowWarehouseForm(!showWarehouseForm)} className="min-h-11 rounded-xl bg-rythu-700 px-4 text-sm font-bold text-white hover:bg-rythu-800">{te ? 'గిడ్డంగి వస్తువు చేర్చండి' : 'Add warehouse item'}</button>
      )}
      {!farmer && showWarehouseForm && (
        <form onSubmit={addWarehouseItem} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-sm font-semibold">{te ? 'పంట పేరు' : 'Product name'}<input required value={warehouseDraft.name} onChange={(event) => setWarehouseDraft({ ...warehouseDraft, name: event.target.value })} className={tableInputClass} /></label>
          <label className="grid gap-1 text-sm font-semibold">SKU<input required value={warehouseDraft.sku} onChange={(event) => setWarehouseDraft({ ...warehouseDraft, sku: event.target.value })} className={tableInputClass} /></label>
          <label className="grid gap-1 text-sm font-semibold">{te ? 'యూనిట్' : 'Unit'}<select value={warehouseDraft.unit} onChange={(event) => setWarehouseDraft({ ...warehouseDraft, unit: event.target.value })} className={tableInputClass}><option>kg</option><option>bunch</option><option>piece</option><option>box</option></select></label>
          <label className="grid gap-1 text-sm font-semibold">{te ? 'పరిమాణం' : 'Quantity'}<input required type="number" min="0" step="any" value={warehouseDraft.quantity} onChange={(event) => setWarehouseDraft({ ...warehouseDraft, quantity: Number(event.target.value) })} className={tableInputClass} /></label>
          <label className="grid gap-1 text-sm font-semibold">{te ? 'ధర (₹)' : 'Cost per unit (₹)'}<input required type="number" min="0" step="any" value={warehouseDraft.price} onChange={(event) => setWarehouseDraft({ ...warehouseDraft, price: Number(event.target.value) })} className={tableInputClass} /></label>
          <button type="submit" className="min-h-11 self-end rounded-xl bg-rythu-700 px-4 text-sm font-semibold text-white">{te ? 'సేవ్ చేయండి' : 'Save item'}</button>
        </form>
      )}

      {/* Main Inventory Listings Cards with High Font Visibility */}
      <div className="space-y-3.5">
        {filteredInventory.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-slate-200 text-center space-y-2">
            <Package className="w-10 h-10 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-900">No inventory items matching this filter</p>
            <button
              onClick={() => {
                setStatusFilter('ALL');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-blue-600 underline"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
          <DataTable
            label={te ? 'స్టాక్ పట్టిక' : 'Inventory'}
            rows={filteredInventory}
            rowKey={(item) => item.id}
            columns={[
              { key: 'product', heading: te ? 'పంట' : 'Product', render: (item) => <div className="min-w-36"><strong>{te ? item.name_te : item.name_en}</strong><p className="text-xs text-slate-600">{item.sku}</p></div> },
              { key: 'batch', heading: te ? 'బ్యాచ్' : 'Batch', render: (item) => <span className="whitespace-nowrap">{item.batchNo}</span> },
              { key: 'quantity', heading: te ? 'లభ్యం' : 'Available', render: (item) => <span className={`whitespace-nowrap font-semibold ${item.availableStock < 50 ? 'text-amber-800' : 'text-rythu-800'}`}>{item.availableStock} {item.unit}</span> },
              { key: 'price', heading: te ? 'ధర' : 'Price', render: (item) => `₹${item.pricePerUnit} / ${item.unit}` },
              { key: 'location', heading: te ? 'నిల్వ స్థలం' : 'Storage', render: (item) => <span className="block min-w-28">{item.storageLocation}</span> },
              { key: 'actions', heading: te ? 'చర్యలు' : 'Actions', render: (item) => <button type="button" className="min-h-10 rounded-xl border border-rythu-200 px-3 text-xs font-semibold text-rythu-800 hover:bg-rythu-50" onClick={() => setViewedInventoryId((previous) => previous === item.id ? null : item.id)}>{te ? 'వివరాలు' : 'Manage'}</button> }
            ]}
          />
          {filteredInventory.filter((item) => item.id === viewedInventoryId).map(item => {
            const isOut = item.availableStock <= 0;
            const isLow = !isOut && item.availableStock < 50;
            const isExpiring = item.shelfLifeDays <= 3 && !isOut;
            const totalItemValue = item.availableStock * item.pricePerUnit;

            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200 p-4 sm:p-5 space-y-3.5"
              >
                {/* Top Row: Visual + Identifiers + Badges */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <img
                      src={item.image}
                      alt={item.name_en}
                      className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0 shadow-xs"
                    />

                    <div className="space-y-1">
                      {/* Status Badges */}
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
                        <span className="text-[11px] font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md border border-slate-300">
                          {item.sku}
                        </span>
                        <span className="text-xs text-slate-600 font-semibold">
                          Batch: {item.batchNo}
                        </span>

                        {isOut ? (
                          <span className="text-[11px] bg-slate-900 text-white px-2.5 py-0.5 rounded-md font-bold tracking-wide">
                            OUT OF STOCK
                          </span>
                        ) : isLow ? (
                          <span className="text-[11px] bg-blue-900 text-white px-2.5 py-0.5 rounded-md font-bold">
                            LOW STOCK (&lt;50 {item.unit})
                          </span>
                        ) : (
                          <span className="text-[11px] bg-blue-50 text-blue-900 border border-blue-200 px-2.5 py-0.5 rounded-md font-bold">
                            IN STOCK
                          </span>
                        )}

                        {isExpiring && (
                          <span className="text-[11px] bg-slate-800 text-white px-2 py-0.5 rounded-md font-bold">
                            EXPIRES IN {item.shelfLifeDays}D
                          </span>
                        )}

                        {item.organic && (
                          <span className="text-[11px] bg-slate-50 text-slate-800 border border-slate-300 px-2 py-0.5 rounded-md font-semibold flex items-center">
                            <Check className="w-3 h-3 mr-0.5 text-blue-600" />
                            Organic Certified
                          </span>
                        )}
                      </div>

                      {/* Prominent High-Contrast Crop Title */}
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {lang === 'te' ? item.name_te : item.name_en}
                      </h3>

                      {/* CLEAR, CRISP, VISIBLE VARIETY & STORAGE INFORMATION (Addressing user feedback) */}
                      <div className="space-y-0.5 pt-0.5">
                        <p className="text-xs sm:text-sm font-semibold text-slate-800">
                          {item.variety} • <span className="text-slate-700">Quality: {item.grade}</span>
                        </p>
                        <p className="text-xs sm:text-sm font-medium text-slate-700 flex items-center">
                          <MapPin className="w-3.5 h-3.5 mr-1 text-blue-700 shrink-0" />
                          <span>Storage Location: <strong className="text-slate-900 font-semibold">{item.storageLocation}</strong></span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Stock Metrics Card */}
                  <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-center shrink-0">
                    <div>
                      <span className="text-[11px] text-slate-500 font-semibold uppercase block">Available</span>
                      <span className={`text-base font-bold block ${isOut ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                        {item.availableStock} {item.unit}
                      </span>
                    </div>

                    <div className="border-l border-slate-200 pl-3">
                      <span className="text-[11px] text-slate-500 font-semibold uppercase block">Reserved</span>
                      <span className="text-base font-semibold text-blue-900 block">
                        {item.reservedStock} {item.unit}
                      </span>
                    </div>

                    <div className="border-l border-slate-200 pl-3">
                      <span className="text-[11px] text-slate-500 font-semibold uppercase block">Farm Price</span>
                      <span className="text-base font-bold text-slate-900 block">
                        ₹{item.pricePerUnit}/{item.unit}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Freshness Bar & Asset Valuation */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/90 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-700 font-medium flex items-center space-x-1.5">
                      <Clock className="w-4 h-4 text-slate-500" />
                      <span>Shelf-Life Remaining: <strong className="text-slate-900 font-bold">{item.shelfLifeDays} Days</strong></span>
                    </span>
                    <span className="text-slate-700 font-medium">
                      Total Lot Asset Value: <strong className="text-slate-900 font-bold">₹{totalItemValue.toLocaleString()}</strong>
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(10, (item.shelfLifeDays / 14) * 100))}%`
                      }}
                    ></div>
                  </div>
                </div>

                {/* 1-Click Quick Restock Presets & Action Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                  {/* Quick Preset Buttons */}
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-600 mr-1">
                      1-Click Restock:
                    </span>
                    <button
                      onClick={() => handleQuickRestock(item, 50)}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-lg text-xs font-bold transition active:scale-95"
                    >
                      +50 {item.unit}
                    </button>
                    <button
                      onClick={() => handleQuickRestock(item, 100)}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-lg text-xs font-bold transition active:scale-95"
                    >
                      +100 {item.unit}
                    </button>
                    <button
                      onClick={() => handleQuickRestock(item, 250)}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-lg text-xs font-bold transition active:scale-95"
                    >
                      +250 {item.unit}
                    </button>
                  </div>

                  {/* Operational Controls */}
                  <div className="flex items-center space-x-2">
                    {/* Notify Waitlisted Buyers Button */}
                    {item.waitlistSubscribers > 0 && (
                      <button
                        onClick={() => handleNotifySubscribers(item)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                        title="Alert registered buyers that stock is ready"
                      >
                        <Bell className="w-3.5 h-3.5 text-white" />
                        <span>Notify {item.waitlistSubscribers} Waitlisted</span>
                      </button>
                    )}

                    {/* Adjust / Spoilage Write-Off Button */}
                    <button
                      onClick={() => {
                        setAdjustItem(item);
                        setAdjustQty(0);
                        setIsAdjustmentModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition"
                    >
                      Audit Adjust
                    </button>

                    {/* Edit Listing Button */}
                    <button
                      onClick={() => {
                        setEditingItem({ ...item });
                        setIsEditModalOpen(true);
                      }}
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-white" />
                      <span>Edit Specs</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </>
        )}
      </div>

      <section aria-labelledby="movement-heading" className="space-y-3">
        <h2 id="movement-heading" className="text-xl">{te ? 'స్టాక్ మార్పుల చరిత్ర' : 'Stock movement log'}</h2>
        <label className="grid max-w-md gap-1 text-sm font-semibold">
          {te ? 'మార్పు రకం' : 'Movement type'}
          <select value={movementFilter} onChange={(event) => setMovementFilter(event.target.value)} className={tableInputClass}>
            <option value="">{te ? 'అన్ని రకాలు' : 'All movement types'}</option>
            <option value="HARVEST_INTAKE">Intake</option>
            <option value="ORDER_DECREMENT">Order</option>
            <option value="B2B_ALLOCATION">Allocation</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>
        </label>
        <DataTable
          label={te ? 'స్టాక్ మార్పులు' : 'Stock movements'}
          rows={visibleMovements}
          rowKey={(movement) => movement.id}
          columns={[
            { key: 'product', heading: te ? 'పంట' : 'Product', render: (movement) => <span className="block min-w-32">{movement.productName}</span> },
            { key: 'type', heading: te ? 'రకం' : 'Type', render: (movement) => movement.type.replace(/_/g, ' ') },
            { key: 'reference', heading: te ? 'వివరాలు' : 'Reference', render: (movement) => <span className="block min-w-32">{movement.reference}</span> },
            { key: 'change', heading: te ? 'మార్పు' : 'Change', render: (movement) => `${movement.deltaQty > 0 ? '+' : ''}${movement.deltaQty} ${movement.unit}` },
            { key: 'balance', heading: te ? 'మిగులు' : 'Balance', render: (movement) => `${movement.balanceAfter} ${movement.unit}` },
            { key: 'time', heading: te ? 'సమయం' : 'Time', render: (movement) => movement.timestamp }
          ]}
        />
      </section>

      {/* MODAL 1: NEW BATCH INTAKE MODAL (Dark Blue Header + Smooth UI) */}
      {isIntakeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 text-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Package className="w-5 h-5 text-blue-300" />
                <h4 className="font-bold text-sm">Record New Harvest Batch Intake</h4>
              </div>
              <button onClick={() => setIsIntakeModalOpen(false)} className="p-1 text-slate-400 hover:text-white transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveIntake} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Target Produce / SKU *
                </label>
                <select
                  value={intakeForm.sku}
                  onChange={e => setIntakeForm({ ...intakeForm, sku: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {effectiveInventory.map(i => (
                    <option key={i.sku} value={i.sku}>
                      {i.name_en} ({i.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Batch Code Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={intakeForm.batchNo}
                    onChange={e => setIntakeForm({ ...intakeForm, batchNo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Intake Quantity (kg / bunch) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={intakeForm.intakeQty}
                    onChange={e => setIntakeForm({ ...intakeForm, intakeQty: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Storage Bin / Godown Location *
                </label>
                <input
                  type="text"
                  required
                  value={intakeForm.storageLocation}
                  onChange={e => setIntakeForm({ ...intakeForm, storageLocation: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="e.g. Tenali Mandi Shed #2, Bin B-04"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Batch Quality & Harvest Notes
                </label>
                <input
                  type="text"
                  value={intakeForm.notes}
                  onChange={e => setIntakeForm({ ...intakeForm, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="e.g. Moisture checked, Grade A certified"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsIntakeModalOpen(false)}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition shadow-sm"
                >
                  Confirm Batch Intake
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: AUDIT ADJUSTMENT & SPOILAGE WRITE-OFF MODAL */}
      {isAdjustmentModalOpen && adjustItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 text-xs">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-blue-300" />
                <h4 className="font-bold text-sm">Inventory Audit Adjustment</h4>
              </div>
              <button onClick={() => setIsAdjustmentModalOpen(false)} className="p-1 text-slate-400 hover:text-white transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdjustment} className="p-5 space-y-3.5">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <p className="font-bold text-sm text-slate-900">{adjustItem.name_en}</p>
                <p className="text-xs text-slate-600 font-medium mt-0.5">
                  SKU: {adjustItem.sku} • Current Available: <strong className="text-slate-900 font-bold">{adjustItem.availableStock} {adjustItem.unit}</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Quantity Adjustment (+ to add, - to write-off)
                </label>
                <input
                  type="number"
                  required
                  value={adjustQty}
                  onChange={e => setAdjustQty(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="e.g. -5 or +20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Reason for Adjustment
                </label>
                <select
                  value={adjustReason}
                  onChange={e => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Moisture Loss / Sorting Shrinkage">Moisture Loss / Sorting Shrinkage</option>
                  <option value="Damaged Crate / Spoilage Write-Off">Damaged Crate / Spoilage Write-Off</option>
                  <option value="Audit Physical Recount Surplus">Audit Physical Recount Surplus</option>
                  <option value="Sample Testing Extraction">Sample Testing Extraction</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdjustmentModalOpen(false)}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition shadow-sm"
                >
                  Apply Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: FULL EDIT LISTING & SPECIFICATIONS MODAL */}
      {isEditModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 text-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Edit2 className="w-5 h-5 text-blue-300" />
                <h4 className="font-bold text-sm">Edit Listing & Price Specifications</h4>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 text-slate-400 hover:text-white transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditListing} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Produce Name (English)
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.name_en}
                  onChange={e => setEditingItem({ ...editingItem, name_en: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Asking Price (₹ / {editingItem.unit})
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingItem.pricePerUnit}
                    onChange={e => setEditingItem({ ...editingItem, pricePerUnit: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Shelf Life (Days Remaining)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingItem.shelfLifeDays}
                    onChange={e => setEditingItem({ ...editingItem, shelfLifeDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Variety</label>
                  <input
                    type="text"
                    value={editingItem.variety}
                    onChange={e => setEditingItem({ ...editingItem, variety: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Quality Grade</label>
                  <select
                    value={editingItem.grade}
                    onChange={e => setEditingItem({ ...editingItem, grade: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Grade A Premium">Grade A Premium</option>
                    <option value="Grade A Export">Grade A Export</option>
                    <option value="Grade A Standard">Grade A Standard</option>
                    <option value="Grade B Commercial">Grade B Commercial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Storage Location</label>
                <input
                  type="text"
                  value={editingItem.storageLocation}
                  onChange={e => setEditingItem({ ...editingItem, storageLocation: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Image URL</label>
                <input
                  type="url"
                  value={editingItem.image}
                  onChange={e => setEditingItem({ ...editingItem, image: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
