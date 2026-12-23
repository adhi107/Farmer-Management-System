import React, { useEffect, useState } from 'react';
import { DataTable, tableInputClass, type TableColumn } from '../components/DataTable';
import { useAppStore } from '../store/useAppStore';
import {
  Building2,
  Repeat,
  CheckCircle2,
  FileText,
  Plus,
  Edit2,
  X,
  PauseCircle,
  PlayCircle,
  Truck,
  Layers,
  Clock,
  ChevronRight,
  TrendingUp,
  MapPin,
  Calendar,
  Check
} from 'lucide-react';

interface ContractItem {
  id: string;
  commodity: string;
  quantityKg: number;
  cadence: string;
  pricePerKg: number;
  destination: string;
  status: 'ACTIVE' | 'NEGOTIATING' | 'ON_HOLD' | 'FULFILLED';
  farmerGroup: string;
  holdReason?: string;
  image?: string;
}

export const B2BWholesalePage: React.FC = () => {
  const { lang, t, user, showNotification } = useAppStore();
  const te = lang === 'te';
  const storageKey = 'rc_contracts_' + user.userId;
  const [contractSearch, setContractSearch] = useState('');
  const [contractStatus, setContractStatus] = useState('');

  const [commodity, setCommodity] = useState('Onions (కర్నూలు ఉల్లి)');
  const [weeklyQty, setWeeklyQty] = useState(500);
  const [cadence, setCadence] = useState('WEEKLY');
  const [deliveryPoint, setDeliveryPoint] = useState('Vijayawada Central Kitchen');
  const [submittedQuote, setSubmittedQuote] = useState<any>(null);

  // Active Contracts with Add & Edit
  const [contracts, setContracts] = useState<ContractItem[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      const rows = saved ? JSON.parse(saved) : null;
      if (Array.isArray(rows)) return rows;
    } catch {}
    if (user.phone !== '+910000000102') return [];
    return [
    {
      id: 'CNT-901',
      commodity: 'Kurnool Red Onions',
      quantityKg: 1000,
      cadence: 'WEEKLY',
      pricePerKg: 24.5,
      destination: 'Vijay Supermarket Wholesale Hub, Guntur',
      status: 'ACTIVE',
      farmerGroup: 'Nandyal Farmers FPO (18 Farmers)',
      image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=300&auto=format&fit=crop&q=80'
    },
    {
      id: 'CNT-902',
      commodity: 'Sona Masoori Aged Paddy Rice',
      quantityKg: 2500,
      cadence: 'MONTHLY',
      pricePerKg: 48.0,
      destination: 'Swagath Grand Hotel Chain, Vijayawada',
      status: 'ACTIVE',
      farmerGroup: 'Tenali Krishna Basin Cooperative (24 Farmers)',
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&auto=format&fit=crop&q=80'
    }
    ];
  });
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(contracts)); }, [storageKey, contracts]);

  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);

  const [contractForm, setContractForm] = useState({
    commodity: 'Kurnool Red Onions',
    quantityKg: 1000,
    cadence: 'WEEKLY',
    pricePerKg: 25.0,
    destination: 'Vijay Supermarket Wholesale Hub, Guntur',
    farmerGroup: 'Direct AP FPO Cluster'
  });

  const handleOpenAddContract = () => {
    setEditingContractId(null);
    setContractForm({
      commodity: 'Kurnool Red Onions',
      quantityKg: 1000,
      cadence: 'WEEKLY',
      pricePerKg: 25.0,
      destination: 'Vijay Supermarket Wholesale Hub, Guntur',
      farmerGroup: 'Direct AP FPO Cluster'
    });
    setIsContractModalOpen(true);
  };

  const handleOpenEditContract = (c: ContractItem, duplicate = false) => {
    setEditingContractId(duplicate ? null : c.id);
    setContractForm({
      commodity: c.commodity,
      quantityKg: c.quantityKg,
      cadence: c.cadence,
      pricePerKg: c.pricePerKg,
      destination: c.destination,
      farmerGroup: c.farmerGroup
    });
    setIsContractModalOpen(true);
  };

  const handleSaveContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingContractId) {
      setContracts((prev) =>
        prev.map((c) => (c.id === editingContractId ? { ...c, ...contractForm } : c))
      );
      showNotification(lang === 'te' ? 'ఒప్పందం నవీకరించబడింది!' : 'Contract updated successfully!');
    } else {
      const newContract: ContractItem = {
        id: `CNT-${Date.now()}`,
        commodity: contractForm.commodity,
        quantityKg: contractForm.quantityKg,
        cadence: contractForm.cadence,
        pricePerKg: contractForm.pricePerKg,
        destination: contractForm.destination,
        farmerGroup: contractForm.farmerGroup,
        status: 'ACTIVE',
        image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=300&auto=format&fit=crop&q=80'
      };
      setContracts((prev) => [newContract, ...prev]);
      showNotification(lang === 'te' ? 'కొత్త ఒప్పందం జోడించబడింది!' : 'New contract registered successfully!');
    }
    setIsContractModalOpen(false);
  };

  const handleToggleHoldContract = (id: string) => {
    setContracts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status: c.status === 'ON_HOLD' ? 'ACTIVE' : 'ON_HOLD',
              holdReason:
                c.status === 'ON_HOLD'
                  ? undefined
                  : 'Transit pause requested by wholesale kitchen procurement desk'
            }
          : c
      )
    );
    showNotification(lang === 'te' ? 'ఒప్పంద స్థితి నవీకరించబడింది' : 'Contract state toggled');
  };

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuote({
      commodity,
      weeklyQty,
      cadence,
      deliveryPoint,
      estUnitPrice: 24.5,
      totalWeeklyBilling: weeklyQty * 24.5,
      status: 'DRAFT'
    });
    showNotification(lang === 'te' ? 'హోల్‌సేల్ ఆర్డర్ అభ్యర్థన నమోదు చేయబడింది!' : 'Wholesale quote prepared.');
  };

  const bulkSlabs = [
    { range: '100 - 499 kg', discount: '5% Bulk Rebate', suitableFor: 'Retail Vegetable Stores' },
    { range: '500 - 1,999 kg', discount: '12% Wholesale Benchmark', suitableFor: 'Hotels, Messes & Supermarkets' },
    { range: '2,000+ kg (Metric Ton)', discount: '20% Direct Farm Gate Price', suitableFor: 'Food Processors & Exporters' }
  ];

  const contractLabels: Record<ContractItem['status'], string> = {
    ACTIVE: te ? 'సక్రియం' : 'Active',
    NEGOTIATING: te ? 'చర్చలో' : 'Negotiating',
    ON_HOLD: te ? 'నిలిపివేశారు' : 'On hold',
    FULFILLED: te ? 'పూర్తయింది' : 'Fulfilled'
  };
  const contractAction = 'min-h-10 whitespace-nowrap rounded-xl border border-rythu-200 px-3 text-xs font-semibold text-rythu-800 hover:bg-rythu-50';
  const contractColumns: TableColumn<ContractItem>[] = [
    { key: 'crop', heading: te ? 'ఒప్పందం' : 'Contract', render: (contract) => <div className="min-w-40"><strong>{contract.commodity}</strong><p className="text-xs text-slate-600">{contract.id}</p></div> },
    { key: 'supplier', heading: te ? 'సరఫరాదారు' : 'Supplier', render: (contract) => <span className="block min-w-32">{contract.farmerGroup}</span> },
    { key: 'destination', heading: te ? 'గమ్యస్థానం' : 'Destination', render: (contract) => <span className="block min-w-36">{contract.destination}</span> },
    { key: 'quantity', heading: te ? 'పరిమాణం' : 'Quantity', render: (contract) => <span className="whitespace-nowrap">{contract.quantityKg} kg · {contract.cadence}</span> },
    { key: 'value', heading: te ? 'ఒప్పంద విలువ' : 'Contract value', render: (contract) => <strong>₹{(contract.pricePerKg * contract.quantityKg).toLocaleString('en-IN')}</strong> },
    { key: 'status', heading: te ? 'స్థితి' : 'Status', render: (contract) => contractLabels[contract.status] },
    { key: 'actions', heading: te ? 'చర్యలు' : 'Actions', render: (contract) => (
      <div className="flex gap-2">
        <button type="button" onClick={() => handleOpenEditContract(contract)} className={contractAction}>{te ? 'మార్చండి' : 'Edit'}</button>
        <button type="button" onClick={() => handleOpenEditContract(contract, true)} className={contractAction}>{te ? 'నకలు' : 'Duplicate'}</button>
        {(contract.status === 'ACTIVE' || contract.status === 'ON_HOLD') && (
          <button type="button" onClick={() => handleToggleHoldContract(contract.id)} className={contractAction}>{contract.status === 'ON_HOLD' ? (te ? 'కొనసాగించండి' : 'Resume') : (te ? 'నిలిపివేయండి' : 'Pause')}</button>
        )}
      </div>
    ) }
  ];

  return (
    <div className="space-y-5">
      {/* Persona Header */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rythu-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-rythu-900/60 border border-rythu-700/60 px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-rythu-300">
              B2B Institutional Agri Supply
            </span>
            <span className="text-xs text-slate-400 font-medium">Bulk Minimum 500+ kg</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">{t.b2b.title}</h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">{t.b2b.subtitle}</p>
        </div>
        <button
          onClick={handleOpenAddContract}
          className="min-h-11 self-start sm:self-auto bg-rythu-600 hover:bg-rythu-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition active:scale-95 shadow-md flex items-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Institutional Contract</span>
        </button>
      </div>

      {/* Slabs Grid (Smooth Elevation Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {bulkSlabs.map((s, idx) => (
          <div
            key={idx}
            className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 space-y-2.5"
          >
            <span className="text-[10px] font-extrabold text-rythu-700 uppercase tracking-wider block">
              Tier {idx + 1}
            </span>
            <h3 className="font-extrabold text-slate-900 text-base">{s.range}</h3>
            <span className="text-xs font-bold text-rythu-800 bg-rythu-50 border border-rythu-200 px-2.5 py-1 rounded-md block w-max">
              {s.discount}
            </span>
            <p className="text-xs text-slate-600 font-medium">{s.suitableFor}</p>
          </div>
        ))}
      </div>

      {/* WHOLESALER PROCUREMENT & WAREHOUSE ANALYTICS PANEL */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <Building2 className="w-5 h-5 text-rythu-600" />
            <h3 className="font-extrabold text-base text-slate-900">
              B2B Procurement Analytics & Storage Utilization
            </h3>
          </div>
          <span className="text-xs font-bold bg-rythu-50 text-rythu-700 px-2.5 py-1 rounded-md border border-rythu-200">
            FPO Cluster Direct
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[10px] block uppercase font-bold">Cost Savings vs Mandi</span>
            <span className="text-lg font-extrabold text-rythu-700 mt-1 block">+18.4%</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">Saved vs AMC spot auction</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[10px] block uppercase font-bold">FPO Contract Fulfillment</span>
            <span className="text-lg font-extrabold text-slate-900 mt-1 block">98.2%</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">On-schedule delivery rate</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[10px] block uppercase font-bold">Cold Storage Utilization</span>
            <span className="text-lg font-extrabold text-slate-900 mt-1 block">78.0%</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">2,200 kg remaining space</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[10px] block uppercase font-bold">Avg Turnaround Time</span>
            <span className="text-lg font-extrabold text-slate-900 mt-1 block">2.4 Hours</span>
            <span className="text-xs text-slate-600 mt-1 block font-medium">From farm gate to dock bay</span>
          </div>
        </div>
      </div>

      <section aria-labelledby="contract-heading" className="space-y-3">
        <h2 id="contract-heading" className="text-xl">{te ? 'సంస్థాగత ఒప్పందాలు' : 'Institutional contracts'}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold">
            {te ? 'ఒప్పందాలను వెతకండి' : 'Search contracts'}
            <input type="search" value={contractSearch} onChange={(event) => setContractSearch(event.target.value)} className={tableInputClass} placeholder={te ? 'పంట, సరఫరాదారు లేదా స్థలం' : 'Crop, supplier, or destination'} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {te ? 'ఒప్పంద స్థితి' : 'Contract status'}
            <select value={contractStatus} onChange={(event) => setContractStatus(event.target.value)} className={tableInputClass}>
              <option value="">{te ? 'అన్ని స్థితులు' : 'All statuses'}</option>
              {Object.entries(contractLabels).map(([state, label]) => <option key={state} value={state}>{label}</option>)}
            </select>
          </label>
        </div>
        <DataTable
          label={te ? 'సంస్థాగత ఒప్పందాలు' : 'Institutional contracts'}
          rows={contracts.filter((contract) => (!contractStatus || contract.status === contractStatus) && [contract.id, contract.commodity, contract.destination, contract.farmerGroup].some((value) => value.toLowerCase().includes(contractSearch.trim().toLowerCase())))}
          columns={contractColumns}
          rowKey={(contract) => contract.id}
        />
      </section>

      {/* Contract Add / Edit Modal */}
      {isContractModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md max-h-[calc(100dvh-2rem)] rounded-2xl shadow-2xl border border-slate-200 overflow-y-auto">
            <div className="bg-gradient-to-r from-slate-950 to-rythu-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <h4 className="font-bold text-sm">
                {editingContractId ? 'Edit Trade Contract' : 'Add New Institutional Contract'}
              </h4>
              <button
                onClick={() => setIsContractModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Commodity</label>
                <input
                  type="text"
                  value={contractForm.commodity}
                  onChange={(e) => setContractForm({ ...contractForm, commodity: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Quantity (kg)</label>
                  <input
                    type="number"
                    min="100"
                    value={contractForm.quantityKg}
                    onChange={(e) =>
                      setContractForm({ ...contractForm, quantityKg: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Cadence</label>
                  <select
                    value={contractForm.cadence}
                    onChange={(e) => setContractForm({ ...contractForm, cadence: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="BI_WEEKLY">Bi-Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Price per kg (₹)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    value={contractForm.pricePerKg}
                    onChange={(e) =>
                      setContractForm({ ...contractForm, pricePerKg: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Farmer Group / FPO</label>
                  <input
                    type="text"
                    value={contractForm.farmerGroup}
                    onChange={(e) =>
                      setContractForm({ ...contractForm, farmerGroup: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Delivery Destination</label>
                <input
                  type="text"
                  value={contractForm.destination}
                  onChange={(e) => setContractForm({ ...contractForm, destination: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsContractModalOpen(false)}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 bg-rythu-600 hover:bg-rythu-500 text-white rounded-xl font-bold text-xs transition shadow-xs"
                >
                  Save Contract
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
