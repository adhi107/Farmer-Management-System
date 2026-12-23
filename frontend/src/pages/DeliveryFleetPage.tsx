import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable, tableInputClass, type TableColumn } from '../components/DataTable';
import { useAppStore, type OrderItem } from '../store/useAppStore';
import { isAxiosError } from 'axios';
import { apiClient } from '../api/client';
import {
  Truck,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  Key,
  Phone,
  Plus,
  Edit2,
  X,
  PauseCircle,
  PlayCircle,
  AlertTriangle,
  HelpCircle,
  ChevronRight,
  TrendingUp,
  Clock,
  Check
} from 'lucide-react';

interface VehicleItem {
  id: string;
  regNumber: string;
  model: string;
  payloadCapacityKg: number;
  driverName: string;
  driverPhone: string;
  fuelType: string;
  isDefault: boolean;
}

type DispatchStage = 'pending' | 'transit' | 'delivered';

interface DispatchPage {
  items: OrderItem[];
  total: number;
  counts: Record<DispatchStage, number>;
}

const emptyQueue: DispatchPage = { items: [], total: 0, counts: { pending: 0, transit: 0, delivered: 0 } };

function loadRecords<T>(key: string, examples: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    const rows = raw ? JSON.parse(raw) : null;
    if (Array.isArray(rows)) return rows;
  } catch {}
  return examples;
}

export const DeliveryFleetPage: React.FC = () => {
  const { lang, t, user, orders, showNotification } = useAppStore();
  const te = lang === 'te';
  const sampleAccount = user.demoAccount && user.phone === '+910000000106';
  const vehicleKey = 'rc_vehicles_' + user.userId;
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [jobSearch, setJobSearch] = useState('');
  const [stage, setStage] = useState<DispatchStage>('pending');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [queue, setQueue] = useState<DispatchPage>(emptyQueue);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [vehicleDraft, setVehicleDraft] = useState<{ orderId: string; vehicleId: string } | null>(null);
  const [handover, setHandover] = useState<{ orderId: string; otp: string } | null>(null);
  const [holdModal, setHoldModal] = useState<{ orderId: string; reason: string } | null>(null);

  // Fleet Vehicles with Add & Edit
  const [vehicles, setVehicles] = useState<VehicleItem[]>(() => loadRecords(vehicleKey, sampleAccount ? [
    {
      id: 'veh_1',
      regNumber: 'AP-07-TJ-1142',
      model: 'Tata Ace Gold (Mini Truck)',
      payloadCapacityKg: 1000,
      driverName: 'Siva Kumar',
      driverPhone: '+919848012345',
      fuelType: 'Diesel',
      isDefault: true
    },
    {
      id: 'veh_2',
      regNumber: 'AP-07-BX-8821',
      model: 'Mahindra Bolero Maxi Truck',
      payloadCapacityKg: 2500,
      driverName: 'Ramesh Reddy',
      driverPhone: '+919876543210',
      fuelType: 'Diesel',
      isDefault: false
    }
  ] : []));

  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);

  const [vehForm, setVehForm] = useState({
    regNumber: '',
    model: 'Tata Ace Gold (Mini Truck)',
    payloadCapacityKg: 1000,
    driverName: 'Siva Kumar',
    driverPhone: '+919848012345',
    fuelType: 'Diesel'
  });

  useEffect(() => { localStorage.setItem(vehicleKey, JSON.stringify(vehicles)); }, [vehicleKey, vehicles]);

  useEffect(() => {
    const controller = new AbortController();
    apiClient.post('/orders/dispatch/sync', null, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted && data.assigned) setRevision((value) => value + 1);
    }).catch(() => {});
    return () => controller.abort();
  }, [user.userId]);

  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    setLoading(true);

    async function loadQueue() {
      if (running || controller.signal.aborted) return;
      running = true;
      try {
        const { data } = await apiClient.get<DispatchPage>('/orders/dispatch', {
          params: { stage, page, page_size: pageSize, search: jobSearch.trim() },
          signal: controller.signal
        });
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(data.total / pageSize));
        setLoadError(false);
        if (page > lastPage) setPage(lastPage);
        else setQueue(data);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally {
        running = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    const initial = window.setTimeout(loadQueue, 180);
    const timer = window.setInterval(() => { if (!document.hidden) void loadQueue(); }, 8000);
    window.addEventListener('focus', loadQueue);
    return () => {
      controller.abort();
      window.clearTimeout(initial);
      window.clearInterval(timer);
      window.removeEventListener('focus', loadQueue);
    };
  }, [stage, page, pageSize, jobSearch, revision, user.userId]);

  const previousDemoOrders = sampleAccount ? orders.filter((order) =>
    /^ord_\d+$/.test(order.id) && order.delivery_type === 'DELIVERY' &&
    ['+910000000104', '+910000000102'].includes(order.buyer_phone)
  ) : [];

  async function changeOrder(orderId: string, request: () => Promise<unknown>, success?: () => void) {
    if (busyOrder) return;
    setBusyOrder(orderId);
    try {
      await request();
      success?.();
      setRevision((value) => value + 1);
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
      showNotification(typeof detail === 'string' ? detail : te ? 'మార్పు సేవ్ కాలేదు.' : 'Could not update this delivery. Try again.');
    } finally {
      setBusyOrder(null);
    }
  }

  function setOrderStatus(order: OrderItem, status: OrderItem['status'], reason?: string) {
    return apiClient.patch(`/orders/${order.id}/status`, null, {
      params: { new_status: status, hold_reason: reason }
    });
  }

  const handleOpenAddVehicle = () => {
    setEditingVehicleId(null);
    setVehForm({
      regNumber: '',
      model: 'Tata Ace Gold (Mini Truck)',
      payloadCapacityKg: 1000,
      driverName: 'Siva Kumar',
      driverPhone: '+919848012345',
      fuelType: 'Diesel'
    });
    setIsVehicleModalOpen(true);
  };

  const handleOpenEditVehicle = (v: VehicleItem) => {
    setEditingVehicleId(v.id);
    setVehForm({
      regNumber: v.regNumber,
      model: v.model,
      payloadCapacityKg: v.payloadCapacityKg,
      driverName: v.driverName,
      driverPhone: v.driverPhone,
      fuelType: v.fuelType
    });
    setIsVehicleModalOpen(true);
  };

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    const registration = vehForm.regNumber.trim().toUpperCase();
    if (!registration) {
      showNotification('Please enter vehicle registration number');
      return;
    }
    if (vehicles.some((vehicle) => vehicle.id !== editingVehicleId && vehicle.regNumber.toUpperCase() === registration)) {
      showNotification(te ? 'ఈ వాహనం ఇప్పటికే ఉంది.' : 'That vehicle is already registered.');
      return;
    }

    if (editingVehicleId) {
      setVehicles((prev) =>
        prev.map((v) => (v.id === editingVehicleId ? { ...v, ...vehForm, regNumber: registration } : v))
      );
      showNotification(lang === 'te' ? 'వాహనం వివరాలు నవీకరించబడ్డాయి!' : 'Vehicle details updated!');
    } else {
      const newVeh: VehicleItem = {
        id: `veh_${Date.now()}`,
        ...vehForm,
        regNumber: registration,
        isDefault: false
      };
      setVehicles((prev) => [...prev, newVeh]);
      showNotification(lang === 'te' ? 'కొత్త వాహనం చేర్చబడింది!' : 'Vehicle added to dispatch fleet!');
    }
    setIsVehicleModalOpen(false);
  };

  const stages: { key: DispatchStage; label: string; icon: typeof Clock }[] = [
    { key: 'pending', label: te ? 'పెండింగ్' : 'Pending', icon: Clock },
    { key: 'transit', label: te ? 'రవాణాలో' : 'In transit', icon: Truck },
    { key: 'delivered', label: te ? 'అందించారు' : 'Delivered', icon: CheckCircle2 }
  ];
  const dispatchLabels: Record<string, string> = {
    CONFIRMED: te ? 'ప్యాకింగ్ కోసం వేచి ఉంది' : 'Awaiting packing',
    ACCEPTED: te ? 'ప్యాక్ చేస్తున్నారు' : 'Packing',
    READY_FOR_PICKUP: te ? 'తీసుకోవడానికి సిద్ధం' : 'Ready for pickup',
    IN_TRANSIT: te ? 'రవాణాలో' : 'In transit',
    OUT_FOR_DELIVERY: te ? 'డెలివరీకి బయలుదేరింది' : 'Out for delivery',
    ON_HOLD: te ? 'నిలిపివేశారు' : 'On hold',
    DELIVERED: te ? 'అందించారు' : 'Delivered'
  };
  const actionClass = 'min-h-10 whitespace-nowrap rounded-xl border border-rythu-200 px-3 text-xs font-semibold text-rythu-800 hover:bg-rythu-50';
  const vehicleColumns: TableColumn<VehicleItem>[] = [
    { key: 'vehicle', heading: te ? 'వాహనం' : 'Vehicle', render: (vehicle) => <div className="min-w-32"><strong>{vehicle.regNumber}</strong><span className="block text-xs text-slate-600">{vehicle.model}</span></div> },
    { key: 'payload', heading: te ? 'సామర్థ్యం' : 'Capacity', render: (vehicle) => `${vehicle.payloadCapacityKg} kg` },
    { key: 'driver', heading: te ? 'డ్రైవర్' : 'Driver', render: (vehicle) => <div className="min-w-24">{vehicle.driverName}<span className="block text-xs text-slate-600">{vehicle.driverPhone}</span></div> },
    { key: 'fuel', heading: te ? 'ఇంధనం' : 'Fuel', render: (vehicle) => vehicle.fuelType },
    { key: 'actions', heading: te ? 'చర్యలు' : 'Actions', render: (vehicle) => (
      <div className="flex gap-2">
        <button type="button" className={actionClass} onClick={() => handleOpenEditVehicle(vehicle)}>{te ? 'మార్చండి' : 'Edit'}</button>
      </div>
    ) }
  ];
  const jobColumns: TableColumn<OrderItem>[] = [
    { key: 'order', heading: te ? 'ఆర్డర్' : 'Order', render: (order) => (
      <div className="min-w-36">
        <strong className="whitespace-nowrap text-rythu-950">{order.order_number}</strong>
        <span className="block text-xs text-slate-600">{order.items.map((item) => `${te ? item.name_te : item.name_en} (${item.quantity} ${item.unit})`).join(', ')}</span>
      </div>
    ) },
    { key: 'pickup', heading: te ? 'ప్రారంభ స్థానం' : 'Pickup', render: (order) => (
      <ul className="min-w-36 space-y-1">
        {[...new Set(order.items.map((item) => item.farm_location_name || item.farmer_name).filter(Boolean))].map((pickup) => <li key={pickup}>{pickup}</li>)}
      </ul>
    ) },
    { key: 'dropoff', heading: te ? 'గమ్య స్థానం' : 'Drop-off', render: (order) => <div className="min-w-36">{order.delivery_address}<span className="block text-xs text-slate-600">{order.buyer_name} · {order.delivery_contact_phone}</span></div> },
    { key: 'vehicle', heading: te ? 'వాహనం' : 'Vehicle', render: (order) => order.delivery_vehicle
      ? <div className="min-w-28"><strong className="whitespace-nowrap">{order.delivery_vehicle.registration}</strong><span className="block text-xs text-slate-600">{order.delivery_vehicle.model}</span></div>
      : <span className="text-xs text-slate-500">{te ? 'కేటాయించలేదు' : 'Unassigned'}</span>
    },
    { key: 'status', heading: te ? 'స్థితి' : 'Status', render: (order) => (
      <div className="min-w-24"><strong>{dispatchLabels[order.status] ?? order.status}</strong>{order.hold_reason && order.status === 'ON_HOLD' && <span className="block break-words text-xs text-slate-600">{order.hold_reason}</span>}</div>
    ) },
    { key: 'actions', heading: te ? 'చర్యలు' : 'Actions', render: (order) => {
      const pending = ['CONFIRMED', 'ACCEPTED', 'READY_FOR_PICKUP'].includes(order.status);
      const moving = order.status === 'IN_TRANSIT' || order.status === 'OUT_FOR_DELIVERY';
      if (order.status === 'DELIVERED') return <span className="text-xs text-slate-500">—</span>;
      return (
        <div className="flex min-w-32 flex-wrap gap-2">
          {pending && (
            <button type="button" className={actionClass} onClick={() => setVehicleDraft({ orderId: order.id, vehicleId: vehicles.find((vehicle) => vehicle.regNumber === order.delivery_vehicle?.registration)?.id || vehicles.find((vehicle) => vehicle.isDefault)?.id || vehicles[0]?.id || '' })}>
              {order.delivery_vehicle ? (te ? 'వాహనం మార్చండి' : 'Change vehicle') : (te ? 'వాహనం కేటాయించండి' : 'Assign vehicle')}
            </button>
          )}
          {order.status === 'READY_FOR_PICKUP' && order.delivery_vehicle && (
            <button type="button" disabled={busyOrder !== null} className={actionClass} onClick={() => void changeOrder(order.id, () => setOrderStatus(order, 'IN_TRANSIT'), () => { setStage('transit'); setPage(1); })}>
              {te ? 'రవాణా ప్రారంభించండి' : 'Start transit'}
            </button>
          )}
          {moving && (
            <button type="button" className={actionClass} onClick={() => setHandover({ orderId: order.id, otp: '' })}>{te ? 'OTP ధృవీకరణ' : 'Confirm handover'}</button>
          )}
          {(moving || order.status === 'READY_FOR_PICKUP') && (
            <button type="button" className={actionClass} onClick={() => setHoldModal({ orderId: order.id, reason: '' })}>{te ? 'నిలిపివేయి' : 'Put on hold'}</button>
          )}
          {order.status === 'ON_HOLD' && (
            <button type="button" disabled={busyOrder !== null} className={actionClass} onClick={() => void changeOrder(order.id, () => setOrderStatus(order, order.status_before_hold || 'READY_FOR_PICKUP'))}>
              {te ? 'కొనసాగించు' : 'Resume'}
            </button>
          )}
        </div>
      );
    } }
  ];

  return (
    <div className="space-y-5">
      {/* Persona Header */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rythu-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-medium">{user.district || user.tenantId}</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">{t.delivery.title}</h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">{t.delivery.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/prices" className="inline-flex min-h-11 items-center rounded-xl border border-rythu-600 px-4 text-sm font-semibold text-white hover:bg-rythu-800">{te ? 'రవాణా రేట్లు' : 'Freight rates'}</Link>
        <button
          onClick={handleOpenAddVehicle}
          className="min-h-11 self-start sm:self-auto bg-rythu-600 hover:bg-rythu-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition active:scale-95 shadow-md flex items-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'te' ? 'వాహనం చేర్చండి' : 'Add vehicle'}</span>
        </button>
        </div>
      </div>

      <section aria-labelledby="dispatch-heading" className="space-y-3">
        <div className="grid grid-cols-3 gap-2 sm:gap-3" role="group" aria-label={te ? 'డెలివరీ స్థితి' : 'Dispatch stages'}>
          {stages.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={stage === key}
              onClick={() => { setStage(key); setPage(1); }}
              className={`flex min-w-0 items-start justify-between gap-2 rounded-2xl border p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rythu-600 sm:p-4 ${stage === key ? 'border-rythu-700 bg-rythu-900 text-white' : 'border-slate-200 bg-white text-rythu-950 hover:bg-rythu-50'}`}
            >
              <span>
                <span className={`block text-xs font-semibold sm:text-sm ${stage === key ? 'text-rythu-100' : 'text-slate-600'}`}>{label}</span>
                <span className="mt-1 block text-2xl font-bold tabular-nums">{queue.counts[key]}</span>
              </span>
              <Icon size={17} aria-hidden="true" className="hidden shrink-0 sm:block" />
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="dispatch-heading" className="text-xl">{te ? 'డెలివరీ పనులు' : 'Dispatch jobs'}</h2>
          <button type="button" className={actionClass} onClick={() => setRevision((value) => value + 1)}>{te ? 'తాజా సమాచారం' : 'Refresh jobs'}</button>
        </div>
        <label className="grid max-w-xl gap-1 text-sm font-semibold">
          {te ? 'డెలివరీ పనులను వెతకండి' : 'Search dispatch jobs'}
          <input type="search" value={jobSearch} maxLength={100} onChange={(event) => { setJobSearch(event.target.value); setPage(1); }} className={tableInputClass} placeholder={te ? 'ఆర్డర్, పంట, వాహనం లేదా స్థలం' : 'Order, crop, vehicle, or destination'} />
        </label>
        {loadError && <p role="alert" className="text-sm text-red-700">{te ? 'డెలివరీ పనులు లోడ్ కాలేదు.' : 'Dispatch jobs could not be loaded. Use Refresh jobs to retry.'}</p>}
        <DataTable
          label={te ? 'డెలివరీ పనులు' : 'Dispatch jobs'}
          rows={queue.items}
          columns={jobColumns}
          rowKey={(order) => order.id}
          loading={loading}
          empty={te ? 'ఈ స్థితిలో డెలివరీ పనులు లేవు.' : 'No delivery jobs match this stage.'}
          pagination={{ page, pageSize, total: queue.total, onPage: setPage, onPageSize: (size) => { setPageSize(size); setPage(1); } }}
        />
        {previousDemoOrders.length > 0 && (
          <details className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
            <summary className="cursor-pointer font-semibold text-slate-700">{te ? 'ఈ బ్రౌజర్‌లో పాత డెమో ఆర్డర్లు' : 'Earlier demo orders on this browser'} ({previousDemoOrders.length})</summary>
            <ul className="mt-2 space-y-2 text-xs text-slate-600">
              {previousDemoOrders.map((order) => <li key={order.id} className="break-words">{order.order_number} · {order.delivery_address}</li>)}
            </ul>
          </details>
        )}
      </section>

      <section aria-labelledby="vehicles-heading" className="space-y-3">
        <h2 id="vehicles-heading" className="text-xl">{te ? 'వాహనాలు' : 'Assigned vehicles'}</h2>
        <label className="grid max-w-md gap-1 text-sm font-semibold">
          {te ? 'వాహనాలను వెతకండి' : 'Search vehicles'}
          <input type="search" value={vehicleSearch} onChange={(event) => setVehicleSearch(event.target.value)} className={tableInputClass} placeholder={te ? 'రిజిస్ట్రేషన్, మోడల్ లేదా డ్రైవర్' : 'Registration, model, or driver'} />
        </label>
        <DataTable
          label={te ? 'వాహనాలు' : 'Assigned vehicles'}
          rows={vehicles.filter((vehicle) => [vehicle.regNumber, vehicle.model, vehicle.driverName].some((value) => value.toLowerCase().includes(vehicleSearch.trim().toLowerCase())))}
          columns={vehicleColumns}
          rowKey={(vehicle) => vehicle.id}
        />
      </section>

      {/* Vehicle Add / Edit Modal */}
      {isVehicleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md max-h-[calc(100dvh-2rem)] rounded-2xl shadow-2xl border border-slate-200 overflow-y-auto">
            <div className="bg-gradient-to-r from-slate-950 to-rythu-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <h4 className="font-bold text-sm">
                {editingVehicleId ? 'Edit Vehicle Details' : 'Register Transport Vehicle'}
              </h4>
              <button
                onClick={() => setIsVehicleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Registration Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. AP-07-TJ-1142"
                  value={vehForm.regNumber}
                  onChange={(e) => setVehForm({ ...vehForm, regNumber: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-rythu-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Vehicle Model</label>
                  <input
                    type="text"
                    value={vehForm.model}
                    onChange={(e) => setVehForm({ ...vehForm, model: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Payload Capacity (kg)</label>
                  <input
                    type="number"
                    min="100"
                    value={vehForm.payloadCapacityKg}
                    onChange={(e) =>
                      setVehForm({ ...vehForm, payloadCapacityKg: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Driver Name</label>
                  <input
                    type="text"
                    value={vehForm.driverName}
                    onChange={(e) => setVehForm({ ...vehForm, driverName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Driver Phone</label>
                  <input
                    type="tel"
                    value={vehForm.driverPhone}
                    onChange={(e) => setVehForm({ ...vehForm, driverPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rythu-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsVehicleModalOpen(false)}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 bg-rythu-600 hover:bg-rythu-500 text-white rounded-xl font-bold text-xs transition shadow-xs"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {vehicleDraft && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-rythu-950/60 p-4">
          <form aria-label={te ? 'వాహనం కేటాయింపు' : 'Assign vehicle'} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-xl" onSubmit={(event) => {
            event.preventDefault();
            const vehicle = vehicles.find((item) => item.id === vehicleDraft.vehicleId);
            if (!vehicle) return;
            void changeOrder(vehicleDraft.orderId, () => apiClient.put(`/orders/${vehicleDraft.orderId}/vehicle`, { registration: vehicle.regNumber, model: vehicle.model }), () => setVehicleDraft(null));
          }}>
            <h2 className="text-lg">{te ? 'ఈ డెలివరీకి వాహనం' : 'Vehicle for this delivery'}</h2>
            {vehicles.length > 0 ? (
              <label className="grid gap-1 text-sm font-semibold">
                {te ? 'వాహనం' : 'Vehicle'}
                <select required value={vehicleDraft.vehicleId} onChange={(event) => setVehicleDraft({ ...vehicleDraft, vehicleId: event.target.value })} className={tableInputClass}>
                  {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.regNumber} · {vehicle.model}</option>)}
                </select>
              </label>
            ) : <p className="text-sm text-slate-600">{te ? 'ముందుగా వాహనం చేర్చండి.' : 'Add a vehicle to your fleet first.'}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className={actionClass} onClick={() => setVehicleDraft(null)}>{te ? 'రద్దు' : 'Cancel'}</button>
              {vehicles.length > 0
                ? <button type="submit" disabled={busyOrder !== null} className="min-h-11 rounded-xl bg-rythu-700 px-4 text-sm font-bold text-white disabled:opacity-50">{te ? 'కేటాయించండి' : 'Save assignment'}</button>
                : <button type="button" className="min-h-11 rounded-xl bg-rythu-700 px-4 text-sm font-bold text-white" onClick={() => { setVehicleDraft(null); handleOpenAddVehicle(); }}>{te ? 'వాహనం చేర్చండి' : 'Add vehicle'}</button>}
            </div>
          </form>
        </div>
      )}

      {handover && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-rythu-950/60 p-4">
          <form aria-label={te ? 'డెలివరీ ధృవీకరణ' : 'Confirm handover'} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-5 shadow-xl" onSubmit={(event) => {
            event.preventDefault();
            void changeOrder(handover.orderId, () => apiClient.post(`/orders/${handover.orderId}/handover`, { otp: handover.otp }), () => { setHandover(null); setStage('delivered'); setPage(1); });
          }}>
            <h2 className="text-lg">{te ? 'డెలివరీ ధృవీకరణ' : 'Confirm handover'}</h2>
            <label className="grid gap-1 text-sm font-semibold">
              {te ? 'కొనుగోలుదారు ఇచ్చిన కోడ్' : 'Delivery code from the buyer'}
              <input type="text" inputMode="numeric" autoComplete="one-time-code" required minLength={4} maxLength={6} pattern="[0-9]{4,6}" value={handover.otp} onChange={(event) => setHandover({ ...handover, otp: event.target.value })} className={tableInputClass} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className={actionClass} onClick={() => setHandover(null)}>{te ? 'రద్దు' : 'Cancel'}</button>
              <button type="submit" disabled={busyOrder !== null} className="min-h-11 rounded-xl bg-rythu-700 px-4 text-sm font-bold text-white disabled:opacity-50">{te ? 'ధృవీకరించండి' : 'Confirm delivery'}</button>
            </div>
          </form>
        </div>
      )}

      {holdModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-rythu-950/60 p-4">
          <form aria-label={te ? 'డెలివరీ నిలిపివేయండి' : 'Put delivery on hold'} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-5 shadow-xl" onSubmit={(event) => {
            event.preventDefault();
            const order = queue.items.find((item) => item.id === holdModal.orderId);
            if (order) void changeOrder(order.id, () => setOrderStatus(order, 'ON_HOLD', holdModal.reason.trim()), () => { setHoldModal(null); setStage('pending'); setPage(1); });
          }}>
            <h2 className="text-lg">{te ? 'డెలివరీ నిలిపివేయండి' : 'Put delivery on hold'}</h2>
            <label className="grid gap-1 text-sm font-semibold">
              {te ? 'కారణం' : 'Reason'}
              <textarea rows={3} required maxLength={200} value={holdModal.reason} onChange={(event) => setHoldModal({ ...holdModal, reason: event.target.value })} className={`${tableInputClass} py-2`} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className={actionClass} onClick={() => setHoldModal(null)}>{te ? 'రద్దు' : 'Cancel'}</button>
              <button type="submit" disabled={busyOrder !== null || !holdModal.reason.trim()} className="min-h-11 rounded-xl bg-rythu-700 px-4 text-sm font-bold text-white disabled:opacity-50">{te ? 'సేవ్ చేయండి' : 'Save hold'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
