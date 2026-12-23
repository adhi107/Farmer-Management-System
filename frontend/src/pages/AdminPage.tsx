import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  ShieldCheck,
  Users,
  ShoppingBag,
  DollarSign,
  Database,
  Activity,
  MapPin,
  PlusCircle,
  CheckCircle2,
  FileCheck,
  UserPlus,
  X,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Lock,
  Layers,
  Clock,
  Check
} from 'lucide-react';
import { apiClient } from '../api/client';
import { isAxiosError } from 'axios';
import { AddCustomCropModal } from '../components/AddCustomCropModal';
import { DataTable, tableInputClass, type TableColumn } from '../components/DataTable';
import { getWorkspace } from '../workspace';

interface FarmerRecord {
  id: string;
  full_name: string;
  phone: string;
  district: string;
  mandal: string | null;
  village: string | null;
  farm_size_acres: number | null;
  farming_category: string | null;
  main_crops: string[] | null;
  pattadar_passbook_number: string | null;
  verification_status: string | null;
}

interface AuditEntry {
  id: string;
  action: string;
  actor_role: string;
  tenant_id: string;
  resource_type?: string;
  resource_id?: string;
  created_at?: string;
  timestamp?: string;
}

export const AdminPage: React.FC = () => {
  const { lang, t, user, showNotification } = useAppStore();

  const isCollector = user.role === 'DISTRICT_ADMIN';
  const district = user.district || 'Guntur';
  const [metrics, setMetrics] = useState({
    total_farmers: 0,
    total_customers: 0,
    total_active_listings: 0,
    total_orders: 0,
    gross_merchandise_value_inr: 0,
    platform_commission_earned_inr: 0,
    active_districts: [] as string[]
  });
  const [registry, setRegistry] = useState({ items: [] as FarmerRecord[], total: 0 });
  const [registryPage, setRegistryPage] = useState(1);
  const [registrySize, setRegistrySize] = useState(10);
  const [registrySearch, setRegistrySearch] = useState('');
  const [registryDistrict, setRegistryDistrict] = useState('');
  const [registryStatus, setRegistryStatus] = useState('');
  const [registryRevision, setRegistryRevision] = useState(0);
  const [registryLoading, setRegistryLoading] = useState(true);
  const [registryError, setRegistryError] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const workspace = getWorkspace(user);
  const [loadError, setLoadError] = useState(false);

  // Modal states
  const [isRegisterFarmerOpen, setIsRegisterFarmerOpen] = useState(false);
  const [editingFarmerId, setEditingFarmerId] = useState<string | null>(null);
  const [farmerError, setFarmerError] = useState('');
  const [reviewingFarmerId, setReviewingFarmerId] = useState<string | null>(null);
  const [isAddCropOpen, setIsAddCropOpen] = useState(false);

  function emptyFarmer() {
    return { fullName: '', phone: '', district, mandal: '', village: '', farmSizeAcres: 0, farmingCategory: 'ORGANIC', mainCrops: '', pattadarPassbook: '' };
  }

  const [newFarmer, setNewFarmer] = useState(emptyFarmer);
  const [isSubmittingFarmer, setIsSubmittingFarmer] = useState(false);

  function openRegistration() {
    setEditingFarmerId(null);
    setFarmerError('');
    setNewFarmer(emptyFarmer());
    setIsRegisterFarmerOpen(true);
  }

  function openEdit(record: FarmerRecord) {
    setEditingFarmerId(record.id);
    setFarmerError('');
    setNewFarmer({
      fullName: record.full_name || '', phone: record.phone || '', district: record.district || district,
      mandal: record.mandal || '', village: record.village || '', farmSizeAcres: record.farm_size_acres || 0,
      farmingCategory: record.farming_category || 'ORGANIC', mainCrops: record.main_crops?.join(', ') || '',
      pattadarPassbook: record.pattadar_passbook_number || ''
    });
    setIsRegisterFarmerOpen(true);
  }

  useEffect(() => {
    const controller = new AbortController();
    const request = { signal: controller.signal };

    Promise.all([
      apiClient.get('/admin/metrics', request),
      isCollector ? Promise.resolve(null) : apiClient.get('/admin/audit-logs', request)
    ]).then(([metricsResponse, auditResponse]) => {
      setMetrics(metricsResponse.data);
      setAuditLogs(auditResponse?.data ?? []);
      setLoadError(false);
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError(true);
    });

    return () => controller.abort();
  }, [user.userId, isCollector, registryRevision]);

  useEffect(() => {
    const controller = new AbortController();
    setRegistryLoading(true);
    setRegistryError(false);
    const debounce = window.setTimeout(() => {
      apiClient.get<{ items: FarmerRecord[]; total: number }>('/farmers/registry', {
        signal: controller.signal,
        params: {
          page: registryPage, page_size: registrySize, search: registrySearch.trim(),
          district: registryDistrict || undefined, verification: registryStatus || undefined
        }
      }).then(({ data }) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(data.total / registrySize));
        if (registryPage > lastPage) setRegistryPage(lastPage);
        else setRegistry(data);
      }).catch(() => {
        if (!controller.signal.aborted) setRegistryError(true);
      }).finally(() => {
        if (!controller.signal.aborted) setRegistryLoading(false);
      });
    }, 200);

    return () => {
      window.clearTimeout(debounce);
      controller.abort();
    };
  }, [user.userId, registryPage, registrySize, registrySearch, registryDistrict, registryStatus, registryRevision]);

  const handleRegisterFarmer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmittingFarmer) return;
    setFarmerError('');
    setIsSubmittingFarmer(true);
    const phone = newFarmer.phone.trim();
    const payload = {
      full_name: newFarmer.fullName.trim(),
      phone: phone.startsWith('+') ? phone : `+91${phone}`,
      district: newFarmer.district,
      mandal: newFarmer.mandal.trim(),
      village: newFarmer.village.trim(),
      farm_size_acres: Number(newFarmer.farmSizeAcres),
      farming_category: newFarmer.farmingCategory,
      main_crops: newFarmer.mainCrops.split(',').map((crop) => crop.trim()).filter(Boolean),
      pattadar_passbook_number: newFarmer.pattadarPassbook.trim()
    };
    try {
      if (editingFarmerId) {
        await apiClient.patch(`/farmers/registry/${encodeURIComponent(editingFarmerId)}`, payload);
        showNotification(lang === 'te' ? 'రైతు వివరాలు సేవ్ అయ్యాయి.' : 'Farmer details saved.');
      } else {
        await apiClient.post('/farmers/register-assisted', payload);
        setRegistryPage(1);
        setRegistryStatus('');
        setRegistryDistrict('');
        setRegistrySearch(payload.full_name.slice(0, 100));
        showNotification(lang === 'te' ? 'రైతు నమోదు పూర్తయింది.' : 'Farmer registered.');
      }
      setRegistryRevision((value) => value + 1);
      setIsRegisterFarmerOpen(false);
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
      setFarmerError(typeof detail === 'string' ? detail : lang === 'te' ? 'వివరాలను సరిచూసి మళ్లీ ప్రయత్నించండి.' : 'Check the farmer details and try again.');
    } finally {
      setIsSubmittingFarmer(false);
    }
  };

  async function setVerification(row: FarmerRecord) {
    if (reviewingFarmerId) return;
    const status = row.verification_status === 'VERIFIED' ? 'PENDING' : 'VERIFIED';
    setReviewingFarmerId(row.id);
    try {
      await apiClient.patch(`/farmers/${encodeURIComponent(row.id)}/verification`, null, { params: { status } });
      setRegistryRevision((value) => value + 1);
      showNotification(status === 'VERIFIED'
        ? (lang === 'te' ? 'రైతు వివరాలు ధృవీకరించబడ్డాయి.' : 'Farmer verification approved.')
        : (lang === 'te' ? 'మళ్లీ సమీక్షకు పంపించారు.' : 'Farmer sent back for review.'));
    } catch {
      showNotification(lang === 'te' ? 'ధృవీకరణ స్థితి మారలేదు.' : 'Could not update verification.');
    } finally {
      setReviewingFarmerId(null);
    }
  }

  const farmerColumns: TableColumn<FarmerRecord>[] = [
    { key: 'farmer', heading: lang === 'te' ? 'రైతు' : 'Farmer', render: (row) => <div className="min-w-32"><strong className="break-words">{row.full_name}</strong><span className="block text-xs text-slate-600">{row.phone}</span><button type="button" onClick={() => openEdit(row)} className="mt-1 min-h-9 rounded-lg border border-rythu-200 px-2 text-xs font-semibold text-rythu-800 hover:bg-rythu-50">{lang === 'te' ? 'మార్చండి' : 'Edit details'}</button></div> },
    { key: 'location', heading: lang === 'te' ? 'ప్రాంతం' : 'Location', render: (row) => <span className="block min-w-28">{[row.village, row.mandal, row.district].filter(Boolean).join(', ')}</span> },
    { key: 'land', heading: lang === 'te' ? 'భూమి' : 'Land', render: (row) => row.farm_size_acres == null ? '—' : `${row.farm_size_acres} ac` },
    { key: 'farming', heading: lang === 'te' ? 'వ్యవసాయ విధానం' : 'Farming practice', render: (row) => row.farming_category || '—' },
    { key: 'passbook', heading: lang === 'te' ? 'పాస్‌బుక్' : 'Passbook', render: (row) => <span className="whitespace-nowrap">{row.pattadar_passbook_number || '—'}</span> },
    { key: 'status', heading: lang === 'te' ? 'ధృవీకరణ' : 'Verification', render: (row) => (
      <div className="grid min-w-32 justify-items-start gap-1">
        <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${row.verification_status === 'VERIFIED' ? 'bg-rythu-100 text-rythu-900' : 'bg-amber-100 text-amber-900'}`}>
          {row.verification_status === 'VERIFIED' ? (lang === 'te' ? 'ధృవీకరించారు' : 'Verified') : (lang === 'te' ? 'సమీక్షించాలి' : 'Pending review')}
        </span>
        <button type="button" disabled={reviewingFarmerId !== null} onClick={() => setVerification(row)} className="min-h-9 whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-rythu-800 hover:bg-rythu-50 disabled:opacity-50">
          {row.verification_status === 'VERIFIED' ? (lang === 'te' ? 'మళ్లీ సమీక్షించండి' : 'Send to review') : (lang === 'te' ? 'ధృవీకరించండి' : 'Approve KYC')}
        </button>
      </div>
    ) }
  ];

  return (
    <div className="space-y-5">
      {loadError && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{lang === 'te' ? 'డేటా లోడ్ కాలేదు.' : 'Dashboard data could not be loaded.'}</p>}
      {/* Dark Blue Hero Header (Exact Inventory Design) */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rythu-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-rythu-900/60 border border-rythu-700/60 px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-rythu-300">
              {isCollector ? (lang === 'te' ? 'జిల్లా కలెక్టర్' : 'District Collector') : (lang === 'te' ? 'రాష్ట్ర పరిపాలన' : 'State Administration')}
            </span>
            <span className="text-xs text-slate-400 font-medium">Multi-Tenant Governance</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">{isCollector ? (lang === 'te' ? district + ' జిల్లా డ్యాష్‌బోర్డ్' : district + ' District Dashboard') : t.admin.title}</h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">
            {isCollector ? (lang === 'te' ? 'మీ జిల్లాలో రైతుల నమోదు, ధృవీకరణ మరియు మార్కెట్ కార్యకలాపాలు' : 'Review farmer registration, verification, and market activity in your district.') : lang === 'te' ? 'రాష్ట్రవ్యాప్త జిల్లాల పర్యవేక్షణ, రైతు నమోదు, ధృవీకరణ మరియు పారదర్శక రికార్డులు'
              : 'Review Andhra Pradesh farm records and marketplace activity'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={openRegistration}
            className="bg-rythu-600 hover:bg-rythu-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 transition active:scale-95 shadow-md cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-white" />
            <span>{lang === 'te' ? '+ కొత్త రైతు నమోదు' : '+ Register Farmer'}</span>
          </button>

          {workspace.tools.includes('cropCatalog') && <button
            onClick={() => setIsAddCropOpen(true)}
            className="bg-slate-800 hover:bg-slate-700 text-white font-semibold border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 transition active:scale-95 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-rythu-400" />
            <span>{lang === 'te' ? '+ కొత్త పంట' : '+ Add Crop'}</span>
          </button>}
        </div>
      </div>

      {/* KPI Cards (Smooth Elevation) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">{t.admin.gmv}</span>
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">
              ₹{(metrics.gross_merchandise_value_inr / 100000).toFixed(2)} Lakhs
            </span>
            <span className="text-xs text-rythu-700 font-bold block mt-1">+18% MoM GMV velocity</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">{t.admin.commissionEarned}</span>
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">
              ₹{(metrics.platform_commission_earned_inr / 1000).toFixed(1)} K
            </span>
            <span className="text-xs text-slate-600 font-medium block mt-1">2% platform maintenance fee</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">{t.admin.farmersRegistered}</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {metrics.total_farmers.toLocaleString()}
            </span>
            <span className="text-xs text-slate-600 font-medium block mt-1">In the farmer registry</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Retail & B2B Orders</span>
            <div className="w-8 h-8 rounded-lg bg-rythu-50 flex items-center justify-center text-rythu-600">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {metrics.total_orders.toLocaleString()}
            </span>
            <span className="text-xs text-emerald-700 font-bold block mt-1">Across active channels</span>
          </div>
        </div>
      </div>

      <section aria-labelledby="registry-heading" className="space-y-3">
        <h2 id="registry-heading" className="text-xl">{lang === 'te' ? 'రైతు రిజిస్ట్రీ' : 'Farmer registry'}</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-semibold">
            {lang === 'te' ? 'రైతును వెతకండి' : 'Search farmers'}
            <input type="search" maxLength={100} value={registrySearch} onChange={(event) => { setRegistrySearch(event.target.value); setRegistryPage(1); }} placeholder={lang === 'te' ? 'పేరు, ఫోన్ లేదా గ్రామం' : 'Name, phone, village or passbook'} className={tableInputClass} />
          </label>
          {!isCollector && (
            <label className="grid gap-1 text-sm font-semibold">
              {lang === 'te' ? 'జిల్లా' : 'District'}
              <select value={registryDistrict} onChange={(event) => { setRegistryDistrict(event.target.value); setRegistryPage(1); }} className={tableInputClass}>
                <option value="">{lang === 'te' ? 'అన్ని జిల్లాలు' : 'All districts'}</option>
                {metrics.active_districts.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
          )}
          <label className="grid gap-1 text-sm font-semibold">
            {lang === 'te' ? 'ధృవీకరణ స్థితి' : 'Verification status'}
            <select value={registryStatus} onChange={(event) => { setRegistryStatus(event.target.value); setRegistryPage(1); }} className={tableInputClass}>
              <option value="">{lang === 'te' ? 'అన్ని స్థితులు' : 'All statuses'}</option>
              <option value="PENDING">{lang === 'te' ? 'పెండింగ్' : 'Pending review'}</option>
              <option value="VERIFIED">{lang === 'te' ? 'ధృవీకరించబడింది' : 'Verified'}</option>
            </select>
          </label>
        </div>
        {registryError && <p role="alert" className="text-sm text-red-700">{lang === 'te' ? 'రైతు రిజిస్ట్రీ లోడ్ కాలేదు.' : 'Farmer registry could not be loaded.'}</p>}
        <DataTable
          label={lang === 'te' ? 'రైతు రిజిస్ట్రీ' : 'Farmer registry'}
          rows={registry.items}
          rowKey={(row) => row.id}
          loading={registryLoading}
          columns={farmerColumns}
          pagination={{ page: registryPage, pageSize: registrySize, total: registry.total, onPage: setRegistryPage, onPageSize: (size) => { setRegistrySize(size); setRegistryPage(1); } }}
        />
      </section>

      {!isCollector && (
        <section aria-labelledby="audit-heading" className="space-y-3">
          <h2 id="audit-heading" className="text-xl">{lang === 'te' ? 'ఆడిట్ రికార్డులు' : 'Audit log'}</h2>
          <label className="grid max-w-md gap-1 text-sm font-semibold">
            {lang === 'te' ? 'ఆడిట్ రికార్డులను వెతకండి' : 'Filter audit entries'}
            <input type="search" className={tableInputClass} value={auditSearch} onChange={(event) => setAuditSearch(event.target.value)} placeholder={lang === 'te' ? 'చర్య, పాత్ర లేదా ప్రాంతం' : 'Action, role or tenant'} />
          </label>
          <DataTable
            label={lang === 'te' ? 'ఆడిట్ రికార్డులు' : 'Audit log'}
            rows={auditLogs.filter((log) => [log.action, log.actor_role, log.tenant_id, log.resource_id].some((value) => value?.toLowerCase().includes(auditSearch.trim().toLowerCase())))}
            rowKey={(log) => log.id}
            columns={[
              { key: 'action', heading: lang === 'te' ? 'చర్య' : 'Action', render: (log) => <strong className="block min-w-32 max-w-56 break-all">{log.action}</strong> },
              { key: 'role', heading: lang === 'te' ? 'పాత్ర' : 'Actor role', render: (log) => log.actor_role },
              { key: 'record', heading: lang === 'te' ? 'రికార్డు' : 'Record', render: (log) => <span className="block min-w-24 max-w-56 break-all">{[log.resource_type, log.resource_id].filter(Boolean).join(' ') || '—'}</span> },
              { key: 'tenant', heading: lang === 'te' ? 'ప్రాంతం' : 'Tenant', render: (log) => log.tenant_id },
              { key: 'time', heading: lang === 'te' ? 'సమయం' : 'Time', render: (log) => log.timestamp || log.created_at || '—' }
            ]}
          />
        </section>
      )}

      {/* Register Farmer Modal (Dark Blue & Smooth) */}
      {isRegisterFarmerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg max-h-[calc(100dvh-2rem)] rounded-2xl shadow-2xl border border-slate-200 overflow-y-auto">
            <div className="bg-gradient-to-r from-slate-950 to-rythu-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-rythu-400" />
                <h4 className="font-bold text-sm">{editingFarmerId ? (lang === 'te' ? 'రైతు వివరాలు మార్చండి' : 'Edit farmer details') : (lang === 'te' ? 'రైతు నమోదు' : 'Register farmer')}</h4>
              </div>
              <button
                onClick={() => setIsRegisterFarmerOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form aria-label={editingFarmerId ? 'Edit farmer details' : 'Register farmer'} onSubmit={handleRegisterFarmer} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Farmer Full Name (రైతు పేరు) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. రామయ్య (Ramayya)"
                  value={newFarmer.fullName}
                  onChange={(e) => setNewFarmer({ ...newFarmer, fullName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="9876543210"
                    value={newFarmer.phone}
                    onChange={(e) => setNewFarmer({ ...newFarmer, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">District</label>
                  <select
                    value={newFarmer.district}
                    disabled={isCollector}
                    onChange={(e) => setNewFarmer({ ...newFarmer, district: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600 cursor-pointer"
                  >
                    {[...new Set([newFarmer.district, district, ...metrics.active_districts])].map((entry) => <option key={entry}>{entry}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Mandal</label>
                  <input
                    type="text"
                    value={newFarmer.mandal}
                    onChange={(e) => setNewFarmer({ ...newFarmer, mandal: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Village / RBK</label>
                  <input
                    type="text"
                    value={newFarmer.village}
                    onChange={(e) => setNewFarmer({ ...newFarmer, village: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Farm Size (Acres)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={newFarmer.farmSizeAcres || ''}
                    onChange={(e) =>
                      setNewFarmer({ ...newFarmer, farmSizeAcres: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Farming Practice</label>
                  <select
                    value={newFarmer.farmingCategory}
                    onChange={(e) => setNewFarmer({ ...newFarmer, farmingCategory: e.target.value })}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  >
                    <option value="ORGANIC">Organic (సేంద్రీయ)</option>
                    <option value="NATURAL">Natural / ZBNF (ప్రకృతి)</option>
                    <option value="CONVENTIONAL">Conventional (సాంప్రదాయ)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Pattadar Passbook Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="AP-GNT-2026-XXXX"
                  value={newFarmer.pattadarPassbook}
                  onChange={(e) => setNewFarmer({ ...newFarmer, pattadarPassbook: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                />
              </div>

              <label className="grid gap-1 text-xs font-semibold">
                {lang === 'te' ? 'ప్రధాన పంటలు' : 'Main crops, separated by commas'}
                <input type="text" value={newFarmer.mainCrops} onChange={(event) => setNewFarmer({ ...newFarmer, mainCrops: event.target.value })} className={tableInputClass} />
              </label>
              {farmerError && <p role="alert" className="text-sm text-red-700">{farmerError}</p>}

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRegisterFarmerOpen(false)}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingFarmer}
                  className="py-2.5 px-3 bg-rythu-600 hover:bg-rythu-500 text-white rounded-xl font-bold text-xs transition shadow-xs cursor-pointer"
                >
                  {isSubmittingFarmer ? 'Saving…' : editingFarmerId ? 'Save changes' : 'Register farmer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Add Crop Modal */}
      {workspace.tools.includes('cropCatalog') && <AddCustomCropModal
        isOpen={isAddCropOpen}
        onClose={() => setIsAddCropOpen(false)}
        onAdded={() => {
          showNotification(lang === 'te' ? 'పంట కేటలాగ్‌లో చేర్చబడింది' : 'Crop added to catalog');
        }}
      />}
    </div>
  );
};
