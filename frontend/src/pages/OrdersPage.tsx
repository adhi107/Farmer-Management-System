import React, { useState, useEffect } from 'react';
import { useAppStore, type OrderItem } from '../store/useAppStore';
import { getWorkspace } from '../workspace';
import { DataTable, tableInputClass, type TableColumn } from '../components/DataTable';
import {
  Package,
  Check,
  MapPin,
  Store,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  AlertCircle,
  HelpCircle,
  Edit2,
  X,
  MessageSquare,
  Truck,
  CheckCircle2,
  Phone,
  Search,
  Filter,
  Clock,
  ChevronRight,
  User,
  ShoppingBag
} from 'lucide-react';
import { apiClient } from '../api/client';
import { isAxiosError } from 'axios';
import { Link } from 'react-router-dom';

export const OrdersPage: React.FC<{ onOpenCart: () => void }> = ({ onOpenCart }) => {
  const {
    lang,
    t,
    user,
    showNotification,
    orders: allOrders,
    products,
    cart,
    addToCart,
    updateOrderStatus,
    updateOrderAddress,
    addOrderTicket,
    resolveTicket
  } = useAppStore();

  const workspace = getWorkspace(user);
  const buyer = workspace.tools.includes('checkout');
  const farmer = workspace.home === 'farm';
  const canResolve = workspace.tools.includes('orderOversight');
  const oldDemoPhone = user.phone === '+910000000104' ? '+919123456789' : '';
  const localOrders = canResolve ? allOrders : allOrders.filter((order) =>
    buyer
      ? order.buyer_phone === user.phone || Boolean(oldDemoPhone && order.buyer_phone === oldDemoPhone)
      : farmer && order.items.some((item) => item.farmer_name === user.fullName)
  );
  const [serverOrders, setServerOrders] = useState<OrderItem[]>([]);
  const [ordersRevision, setOrdersRevision] = useState(0);
  const [ordersError, setOrdersError] = useState(false);
  const orders = [...serverOrders, ...localOrders.filter((order) => /^ord_/.test(order.id) && !serverOrders.some((live) => live.id === order.id))];
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'ORDERS' | 'TICKETS'>('ORDERS');
  const [tickets, setTickets] = useState<any[]>([]);
  const [ticketStatus, setTicketStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal States
  const [holdModal, setHoldModal] = useState<{ isOpen: boolean; orderId: string; reason: string }>({
    isOpen: false,
    orderId: '',
    reason: 'Heavy rain in Tenali mandal - harvesting delayed by 24h'
  });

  const [ticketModal, setTicketModal] = useState<{
    isOpen: boolean;
    orderId: string;
    orderNumber: string;
    issueType: string;
    description: string;
    resolution: string;
  }>({
    isOpen: false,
    orderId: '',
    orderNumber: '',
    issueType: 'Quality Defect / Produce Freshness',
    description: '',
    resolution: 'Replacement of affected crates'
  });

  const [editAddressModal, setEditAddressModal] = useState<{
    isOpen: boolean;
    orderId: string;
    address: string;
    phone: string;
  }>({
    isOpen: false,
    orderId: '',
    address: '',
    phone: ''
  });

  const getPersonaMockOrders = () => [
    {
      id: 'ord_lk01',
      order_number: 'RC-20261102-LK01',
      buyer_name: 'Lakshmi Devi',
      buyer_phone: '+919123456789',
      gross_amount: 440,
      delivery_fee: 40,
      platform_fee: 8.8,
      net_payable_amount: 480,
      status: 'IN_TRANSIT',
      payment_status: 'PAID',
      payment_method: 'UPI',
      delivery_type: 'DELIVERY',
      delivery_address: 'Flat 302, Sri Rama Enclave, 4th Line, Brodipet, Guntur',
      delivery_contact_phone: '+919123456789',
      delivery_otp: '4192',
      hold_reason: null,
      created_at: new Date(Date.now() - 3600000).toISOString(),
      items: [
        {
          product_id: 'prod_tomato_1',
          name_en: 'Farm Fresh Tomatoes',
          name_te: 'తాజా నాటు టమాటాలు',
          quantity: 10,
          unit: 'kg',
          unit_price: 22,
          total_price: 220,
          farmer_name: 'Venkateswarlu',
          image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=200&auto=format&fit=crop&q=80'
        },
        {
          product_id: 'prod_brinjal_1',
          name_en: 'Gutti Vankaya Brinjal',
          name_te: 'తాజా గుత్తి వంకాయలు',
          quantity: 5,
          unit: 'kg',
          unit_price: 32,
          total_price: 160,
          farmer_name: 'Venkateswarlu',
          image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=200&auto=format&fit=crop&q=80'
        },
        {
          product_id: 'prod_gongura_1',
          name_en: 'Guntur Gongura Bunches',
          name_te: 'గుంటూరు ఎర్ర గోంగూర',
          quantity: 3,
          unit: 'bunch',
          unit_price: 20,
          total_price: 60,
          farmer_name: 'Venkateswarlu',
          image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&auto=format&fit=crop&q=80'
        }
      ]
    },
    {
      id: 'ord_fm02',
      order_number: 'RC-20261102-FM02',
      buyer_name: 'Vijay Supermarket Wholesale Bay',
      buyer_phone: '+919848012345',
      gross_amount: 14000,
      delivery_fee: 500,
      platform_fee: 280,
      net_payable_amount: 14500,
      status: 'READY_FOR_PICKUP',
      payment_status: 'PAID',
      payment_method: 'BANK_TRANSFER',
      delivery_type: 'DELIVERY',
      delivery_address: 'Gate 4, APMC Wholesale Terminal, Guntur',
      delivery_contact_phone: '+919848012345',
      delivery_otp: '7821',
      hold_reason: null,
      created_at: new Date(Date.now() - 7200000).toISOString(),
      items: [
        {
          product_id: 'prod_chilli_1',
          name_en: 'Guntur Teja Chilli Premium',
          name_te: 'గుంటూరు తేజ ఎండు మిర్చి',
          quantity: 100,
          unit: 'kg',
          unit_price: 140,
          total_price: 14000,
          farmer_name: 'Venkateswarlu',
          image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=200&auto=format&fit=crop&q=80'
        }
      ]
    },
    {
      id: 'ord_dl03',
      order_number: 'RC-20261102-DL03',
      buyer_name: 'Krishna Fresh Mart',
      buyer_phone: '+919988776655',
      gross_amount: 2600,
      delivery_fee: 120,
      platform_fee: 52,
      net_payable_amount: 2720,
      status: 'DELIVERED',
      payment_status: 'PAID',
      payment_method: 'UPI',
      delivery_type: 'DELIVERY',
      delivery_address: 'Bunder Road, Vijayawada',
      delivery_contact_phone: '+919988776655',
      delivery_otp: '9031',
      hold_reason: null,
      created_at: new Date(Date.now() - 86400000).toISOString(),
      items: [
        {
          product_id: 'prod_rice_1',
          name_en: 'Sona Masoori Rice (Aged)',
          name_te: 'సోనా మసూరి పాత బియ్యం',
          quantity: 50,
          unit: 'kg',
          unit_price: 52,
          total_price: 2600,
          farmer_name: 'Venkateswarlu',
          image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200&auto=format&fit=crop&q=80'
        }
      ]
    }
  ];

  useEffect(() => {
    setTickets(canResolve || oldDemoPhone ? [
      {
        ticket_id: 'TK-8402',
        order_id: 'ord_lk01',
        order_number: 'RC-20261102-LK01',
        raised_by_name: 'Lakshmi Devi (Customer)',
        issue_type: 'Produce Freshness Inconsistency',
        description: 'Need replacement for 2kg tomatoes damaged during loading crate stacking.',
        expected_resolution: 'Replacement crate delivery',
        status: 'OPEN',
        created_at: new Date(Date.now() - 1800000).toISOString()
      }
    ] : []);
  }, [canResolve, oldDemoPhone]);

  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    setLoading(true);
    async function loadOrders() {
      if (running || controller.signal.aborted) return;
      running = true;
      try {
        const { data } = await apiClient.get<OrderItem[]>('/orders/', { signal: controller.signal });
        if (!controller.signal.aborted) {
          setServerOrders(data);
          setOrdersError(false);
        }
      } catch {
        if (!controller.signal.aborted) setOrdersError(true);
      } finally {
        running = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadOrders();
    const timer = window.setInterval(() => { if (!document.hidden) void loadOrders(); }, 8000);
    window.addEventListener('focus', loadOrders);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', loadOrders);
    };
  }, [user.userId, ordersRevision]);

  const handleUpdateStatus = async (orderId: string, newStatus: OrderItem['status'], holdReason?: string) => {
    if (serverOrders.some((order) => order.id === orderId)) {
      try {
        await apiClient.patch(`/orders/${orderId}/status`, null, {
          params: { new_status: newStatus, hold_reason: holdReason || undefined }
        });
        setOrdersRevision((value) => value + 1);
      } catch (error) {
        const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
        showNotification(typeof detail === 'string' ? detail : 'Order status could not be saved.');
        return;
      }
    }
    updateOrderStatus(orderId, newStatus, holdReason || null);

    showNotification(
      lang === 'te'
        ? `ఆర్డర్ స్థితి నవీకరించబడింది: ${newStatus}`
        : `Order status updated to: ${newStatus.replace(/_/g, ' ')} in real-time!`
    );
  };

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketModal.description) {
      showNotification('Please enter a description for the grievance.');
      return;
    }

    const newTicket = {
      ticket_id: `TK-${Math.floor(1000 + Math.random() * 9000)}`,
      order_id: ticketModal.orderId,
      order_number: ticketModal.orderNumber,
      raised_by_name: user.fullName || 'User',
      issue_type: ticketModal.issueType,
      description: ticketModal.description,
      expected_resolution: ticketModal.resolution,
      status: 'OPEN',
      created_at: new Date().toISOString()
    };

    addOrderTicket(newTicket);
    setTickets((prev) => [newTicket, ...prev]);
    showNotification(lang === 'te' ? 'సహాయక టికెట్ విజయవంతంగా నమోదైంది!' : 'Support ticket submitted successfully!');
    setTicketModal({ ...ticketModal, isOpen: false, description: '' });
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    updateOrderAddress(editAddressModal.orderId, editAddressModal.address, editAddressModal.phone);
    apiClient.patch(`/orders/${editAddressModal.orderId}/address`, {
      delivery_address: editAddressModal.address,
      delivery_contact_phone: editAddressModal.phone
    }).catch(() => {});

    showNotification(lang === 'te' ? 'చిరునామా నవీకరించబడింది!' : 'Delivery address updated in real-time!');
    setEditAddressModal({ isOpen: false, orderId: '', address: '', phone: '' });
  };

  const handleResolveTicket = (ticketId: string) => {
    resolveTicket(ticketId);
    setTickets((prev) =>
      prev.map((t) => (t.ticket_id === ticketId ? { ...t, status: 'RESOLVED' } : t))
    );
    showNotification(lang === 'te' ? 'టికెట్ పరిష్కరించబడింది!' : 'Ticket resolved!');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ON_HOLD':
        return (
          <span className="bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-2xs">
            <PauseCircle className="w-3.5 h-3.5 text-red-600" />
            <span>{lang === 'te' ? 'నిలిపివేయబడింది (On Hold)' : 'On Hold'}</span>
          </span>
        );
      case 'IN_TRANSIT':
      case 'OUT_FOR_DELIVERY':
        return (
          <span className="bg-blue-600 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-xs">
            <Truck className="w-3.5 h-3.5 text-white" />
            <span>{lang === 'te' ? 'రవాణాలో ఉంది' : 'In Transit'}</span>
          </span>
        );
      case 'READY_FOR_PICKUP':
        return (
          <span className="bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-lg text-xs font-bold">
            {lang === 'te' ? 'ప్యాకింగ్ పూర్తయింది' : 'Packed & Ready'}
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className="bg-blue-50 text-blue-800 border border-blue-200 px-3 py-1 rounded-lg text-xs font-bold">
            {lang === 'te' ? 'రైతు అంగీకరించారు' : 'Accepted by Farmer'}
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="bg-slate-100 text-slate-800 border border-slate-300 px-3 py-1 rounded-lg text-xs font-bold">
            {lang === 'te' ? 'నమోదైంది' : 'Confirmed'}
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="bg-emerald-600 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-white" />
            <span>{lang === 'te' ? 'చేరింది' : 'Delivered'}</span>
          </span>
        );
      default:
        return (
          <span className="bg-slate-100 text-slate-800 border border-slate-200 px-3 py-1 rounded-lg text-xs font-semibold">
            {status}
          </span>
        );
    }
  };

  const openTicketsCount = tickets.filter((t) => t.status === 'OPEN').length;

  function reorder(order: OrderItem) {
    const quantities = new Map<string, number>();
    for (const item of order.items) {
      quantities.set(item.product_id, (quantities.get(item.product_id) ?? 0) + item.quantity);
    }

    let added = 0;
    let unavailable = 0;
    for (const [productId, quantity] of quantities) {
      const product = products.find((item) => item.id === productId);
      const inCart = cart.find((item) => item.productId === productId)?.quantity ?? 0;
      if (!product || inCart + quantity > product.available_quantity) {
        unavailable += 1;
        continue;
      }
      addToCart({
        productId, quantity, name_en: product.name_en, name_te: product.name_te,
        farmerName: product.farmer_name, pricePerUnit: product.price_per_unit, unit: product.unit, image: product.image
      });
      added += 1;
    }

    if (added) onOpenCart();
    if (unavailable) showNotification(lang === 'te' ? 'కొన్ని ఉత్పత్తులు సరిపడా నిల్వలో లేవు.' : 'Some items do not have enough stock and were skipped.');
  }

  const orderColumns: TableColumn<OrderItem>[] = [
    { key: 'number', heading: lang === 'te' ? 'ఆర్డర్' : 'Order', render: (order) => <strong className="whitespace-nowrap">{order.order_number}</strong> },
    { key: 'date', heading: lang === 'te' ? 'తేదీ' : 'Date', render: (order) => <time dateTime={order.created_at}>{new Date(order.created_at).toLocaleDateString(lang === 'te' ? 'te-IN' : 'en-IN')}</time> },
    { key: 'items', heading: lang === 'te' ? 'సరుకు' : 'Items', render: (order) => order.items.length },
    { key: 'status', heading: lang === 'te' ? 'స్థితి' : 'Status', render: (order) => getStatusBadge(order.status) },
    { key: 'total', heading: lang === 'te' ? 'మొత్తం' : 'Total', render: (order) => `₹${order.net_payable_amount.toLocaleString('en-IN')}` },
    { key: 'action', heading: lang === 'te' ? 'చర్యలు' : 'Actions', render: (order) => (
      <div className="flex items-center gap-2 whitespace-nowrap">
        <button type="button" className="min-h-10 rounded-xl border border-rythu-200 px-3 text-xs font-semibold text-rythu-800 hover:bg-rythu-50" onClick={() => setSelectedOrderId((previous) => previous === order.id ? null : order.id)}>{lang === 'te' ? 'వివరాలు' : 'Details'}</button>
        {buyer && <button type="button" className="min-h-10 rounded-xl bg-rythu-700 px-3 text-xs font-semibold text-white hover:bg-rythu-800" onClick={() => reorder(order)}>{lang === 'te' ? 'మళ్లీ కొనండి' : 'Buy again'}</button>}
      </div>
    ) }
  ];

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      searchQuery === '' ||
      o.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.buyer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.items?.some((i: any) =>
        (i.name_en || '').toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {/* Dark Blue Hero Header (Exact Inventory Design) */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-5 rounded-2xl border border-slate-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-blue-900/60 border border-blue-700/60 px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider text-blue-300">
              Orders & Dispatch Hub
            </span>
            <span className="text-xs text-slate-400 font-medium">Real-Time Transit Engine</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
            {lang === 'te' ? 'ఆర్డర్ నిర్వహణ & ట్రాకింగ్' : 'Orders & Shipment Control'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">
            {buyer ? 'Track purchases and reorder available produce.' : farmer ? 'Review sales, accept orders, and prepare stock for collection.' : 'Review order activity and resolve support requests.'}
          </p>
        </div>

        {/* Tab Switcher in Header */}
        <div className="flex items-center space-x-2 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('ORDERS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'ORDERS'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {lang === 'te' ? 'ఆర్డర్లు' : 'Orders'} ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('TICKETS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'TICKETS'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>{lang === 'te' ? 'సహాయక టికెట్లు' : 'Support Tickets'}</span>
            {openTicketsCount > 0 && (
              <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                {openTicketsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 4 Summary Metric Cards (Smooth Elevation) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Total Orders</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">{orders.length}</span>
            <span className="text-xs text-slate-600 font-medium block mt-1">Across all districts</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">In Transit</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-blue-700">
              {orders.filter((o) => o.status === 'IN_TRANSIT').length}
            </span>
            <span className="text-xs text-slate-600 font-medium block mt-1">Active on vehicle routes</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Delivered</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-emerald-700">
              {orders.filter((o) => o.status === 'DELIVERED').length}
            </span>
            <span className="text-xs text-slate-600 font-medium block mt-1">OTP verified handovers</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500">Open Grievances</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <HelpCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900">{openTicketsCount}</span>
            <span className="text-xs text-slate-600 font-medium block mt-1">SLA response &lt; 2 hrs</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-card space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by order ID, customer name, or crop..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-1">
            {['ALL', 'IN_TRANSIT', 'READY_FOR_PICKUP', 'DELIVERED', 'ON_HOLD'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {st.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {ordersError && <p role="alert" className="text-sm text-red-700">{lang === 'te' ? 'ఆర్డర్లు లోడ్ కాలేదు.' : 'Live orders could not be loaded.'}</p>}
      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/90 shadow-card text-center text-xs text-slate-500">
          Loading live orders and tickets...
        </div>
      ) : activeTab === 'TICKETS' ? (
        <section className="space-y-3">
          <label className="grid max-w-md gap-1 text-sm font-semibold">
            {lang === 'te' ? 'టికెట్ స్థితి' : 'Ticket status'}
            <select value={ticketStatus} onChange={(event) => setTicketStatus(event.target.value)} className={tableInputClass}>
              <option value="">{lang === 'te' ? 'అన్ని టికెట్లు' : 'All tickets'}</option>
              <option value="OPEN">{lang === 'te' ? 'తెరిచినవి' : 'Open'}</option>
              <option value="RESOLVED">{lang === 'te' ? 'పరిష్కరించినవి' : 'Resolved'}</option>
            </select>
          </label>
          <DataTable
            label={lang === 'te' ? 'సహాయ టికెట్లు' : 'Support tickets'}
            rows={tickets.filter((ticket) => !ticketStatus || ticket.status === ticketStatus)}
            rowKey={(ticket) => ticket.ticket_id}
            columns={[
              { key: 'ticket', heading: 'Ticket', render: (ticket) => <div className="min-w-28"><strong>{ticket.ticket_id}</strong><span className="block text-xs text-slate-600">{ticket.order_number}</span></div> },
              { key: 'issue', heading: 'Issue', render: (ticket) => <div className="min-w-48 max-w-sm break-words"><strong>{ticket.issue_type}</strong><p className="text-xs text-slate-600">{ticket.description}</p></div> },
              { key: 'request', heading: 'Requested resolution', render: (ticket) => <span className="block min-w-28">{ticket.expected_resolution || '—'}</span> },
              { key: 'status', heading: 'Status', render: (ticket) => ticket.status },
              { key: 'raised', heading: 'Raised', render: (ticket) => new Date(ticket.created_at).toLocaleDateString() },
              ...(canResolve ? [{ key: 'action', heading: 'Actions', render: (ticket: any) => ticket.status === 'OPEN' ? <button type="button" className="min-h-10 rounded-xl bg-rythu-700 px-3 text-xs font-semibold text-white" onClick={() => handleResolveTicket(ticket.ticket_id)}>{lang === 'te' ? 'పరిష్కరించండి' : 'Resolve'}</button> : '—' }] : [])
            ]}
          />
        </section>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/90 shadow-card text-center space-y-3">
          <Package className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">
            {lang === 'te' ? 'ప్రస్తుతం ఎటువంటి ఆర్డర్లు లేవు' : 'No matching orders found'}
          </p>
          <Link
            to="/"
            className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md"
          >
            <Store className="w-4 h-4" />
            <span>{lang === 'te' ? 'మార్కెట్ పరిశీలించండి' : 'Explore Market'}</span>
          </Link>
        </div>
      ) : (
        /* Orders List (Smooth Elevated Cards) */
        <div className="space-y-4">
          <DataTable label={lang === 'te' ? 'ఆర్డర్లు' : 'Orders'} rows={filteredOrders} columns={orderColumns} rowKey={(order) => order.id} />
          {filteredOrders.filter((order) => order.id === selectedOrderId).map((ord) => {
            const isDelivered = ord.status === 'DELIVERED';
            const isOnHold = ord.status === 'ON_HOLD';

            return (
              <div
                key={ord.id || ord.order_number}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-200 p-5 space-y-4"
              >
                {/* Top Row: Order Number, Date, Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-3.5">
                  <div>
                    <div className="flex items-center space-x-2.5">
                      <span className="text-sm font-extrabold text-slate-900">{ord.order_number}</span>
                      {ord.tickets && ord.tickets.length > 0 && (
                        <span className="text-xs bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded-md border border-amber-200">
                          {ord.tickets.length} Ticket(s)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {new Date(ord.created_at).toLocaleDateString()} •{' '}
                      {ord.delivery_type === 'DELIVERY' ? 'Doorstep Delivery' : 'Farm Pickup'} • Customer:{' '}
                      <strong className="text-slate-800">{ord.buyer_name}</strong>
                    </p>
                  </div>
                  <div>{getStatusBadge(ord.status)}</div>
                </div>

                {/* ON HOLD Alert Banner */}
                {isOnHold && (
                  <div className="bg-red-50/70 border border-red-200 p-3.5 rounded-xl text-xs space-y-1 text-red-900">
                    <div className="flex items-center justify-between font-bold">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                        <span>Shipment is On Hold</span>
                      </div>
                      {(farmer || canResolve) && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(ord.id || ord.order_number, 'READY_FOR_PICKUP')
                          }
                          className="bg-red-600 text-white hover:bg-red-700 px-3 py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 shadow-2xs"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>Resume Order</span>
                        </button>
                      )}
                    </div>
                    <p className="text-red-700 text-xs font-medium">
                      Reason: {ord.hold_reason || 'Harvesting delayed due to weather/crates'}
                    </p>
                  </div>
                )}

                {ord.delivery_vehicle && (
                  <p className="rounded-xl border border-rythu-200 bg-rythu-50 px-3 py-2 text-xs text-rythu-900">
                    {lang === 'te' ? 'డెలివరీ వాహనం' : 'Delivery vehicle'} <strong>{ord.delivery_vehicle.registration}</strong> · {ord.delivery_vehicle.model}
                  </p>
                )}

                {/* Delivery Handover OTP */}
                {buyer && ord.delivery_otp && !isDelivered && (
                  <div className="bg-blue-50/70 border border-blue-200 p-3 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2 text-blue-950">
                      <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                      <span className="font-bold text-xs sm:text-sm">
                        {lang === 'te' ? 'డెలివరీ OTP' : 'Delivery Handover OTP'}:
                      </span>
                    </div>
                    <span className="font-extrabold text-base bg-blue-600 text-white px-3 py-1 rounded-lg tracking-widest shadow-xs">
                      {ord.delivery_otp}
                    </span>
                  </div>
                )}

                {/* Delivery Address with Edit Option */}
                {ord.delivery_address && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex items-start justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">
                        Destination Address:
                      </span>
                      <p className="text-slate-900 font-semibold">{ord.delivery_address}</p>
                      {ord.delivery_contact_phone && (
                        <p className="text-xs text-slate-600 font-medium flex items-center space-x-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>{ord.delivery_contact_phone}</span>
                        </p>
                      )}
                    </div>

                    {buyer && ['CONFIRMED', 'ACCEPTED', 'READY_FOR_PICKUP'].includes(ord.status) && (
                      <button
                        onClick={() =>
                          setEditAddressModal({
                            isOpen: true,
                            orderId: ord.id || ord.order_number,
                            address: ord.delivery_address || '',
                            phone: ord.delivery_contact_phone || ord.buyer_phone || ''
                          })
                        }
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition shrink-0 ml-2"
                        title="Edit Delivery Address"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* Line Items with Images */}
                <div className="space-y-2 pt-1">
                  {ord.items?.map((item: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80"
                    >
                      <div className="flex items-center space-x-3">
                        {item.image && (
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-200 shrink-0 border border-slate-300">
                            <img src={item.image} alt={item.name_en} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div>
                          <span className="font-bold text-slate-900 text-xs sm:text-sm block">
                            {lang === 'te'
                              ? item.name_te || item.product_name_te
                              : item.name_en || item.product_name_en}
                          </span>
                          <span className="text-slate-600 font-semibold text-xs">
                            {item.quantity} {item.unit} × ₹{item.unit_price || item.price_per_unit}
                          </span>
                          {item.farmer_name && (
                            <span className="block text-[11px] text-blue-700 font-medium">
                              {lang === 'te' ? 'రైతు' : 'Farmer'}: {item.farmer_name}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-extrabold text-slate-900 text-sm">₹{item.total_price}</span>
                    </div>
                  ))}
                </div>

                {/* Financial Breakdown */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-700">
                  <div className="flex justify-between font-medium">
                    <span>{lang === 'te' ? 'ఉత్పత్తి విలువ' : 'Produce Subtotal'}:</span>
                    <span className="font-semibold text-slate-900">₹{ord.gross_amount}</span>
                  </div>
                  {ord.delivery_fee > 0 && (
                    <div className="flex justify-between font-medium">
                      <span>{lang === 'te' ? 'రవాణా రుసుము' : 'Delivery Charges'}:</span>
                      <span className="font-semibold text-slate-900">₹{ord.delivery_fee}</span>
                    </div>
                  )}
                  {user.role === 'FARMER' && (
                    <div className="flex justify-between text-blue-700 font-bold">
                      <span>{lang === 'te' ? 'రైతు నికర జమ' : 'Farmer Net Credit'}:</span>
                      <span>₹{ord.gross_amount - (ord.platform_fee || 0)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-extrabold text-sm text-slate-900">
                    <span>{lang === 'te' ? 'మొత్తం చెల్లింపు' : 'Total Amount'}:</span>
                    <span className="text-blue-700 text-base">₹{ord.net_payable_amount}</span>
                  </div>
                </div>

                {/* Action Controls for Different Personas */}
                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
                  {/* Farmer Actions */}
                  {user.role === 'FARMER' && ord.status === 'CONFIRMED' && (
                    <button
                      onClick={() => handleUpdateStatus(ord.id || ord.order_number, 'ACCEPTED')}
                      className="bg-blue-600 hover:bg-blue-500 text-white py-2 px-3.5 rounded-xl font-bold text-xs transition flex items-center space-x-1.5 shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{lang === 'te' ? 'ఆర్డర్ అంగీకరించు' : 'Accept Order'}</span>
                    </button>
                  )}

                  {user.role === 'FARMER' && ord.status === 'ACCEPTED' && (
                    <button
                      onClick={() => handleUpdateStatus(ord.id || ord.order_number, 'READY_FOR_PICKUP')}
                      className="bg-blue-600 hover:bg-blue-500 text-white py-2 px-3.5 rounded-xl font-bold text-xs transition flex items-center space-x-1.5 shadow-xs"
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>{lang === 'te' ? 'ప్యాకింగ్ పూర్తయింది' : 'Mark Packed & Ready'}</span>
                    </button>
                  )}

                  {/* Put On Hold Button */}
                  {farmer &&
                    !isDelivered &&
                    !isOnHold && (
                      <button
                        onClick={() =>
                          setHoldModal({
                            isOpen: true,
                            orderId: ord.id || ord.order_number,
                            reason:
                              user.role === 'FARMER'
                                ? 'Heavy rain in field - harvest delayed'
                                : 'Vehicle delay / road clearance issue'
                          })
                        }
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 py-2 px-3.5 rounded-xl font-bold text-xs transition flex items-center space-x-1.5"
                      >
                        <PauseCircle className="w-3.5 h-3.5 text-slate-700" />
                        <span>{lang === 'te' ? 'నిలిపివేయండి' : 'Put On Hold'}</span>
                      </button>
                    )}

                  {/* Support tickets from participants */}
                  {(buyer || farmer) && <button
                    onClick={() =>
                      setTicketModal({
                        isOpen: true,
                        orderId: ord.id || ord.order_number,
                        orderNumber: ord.order_number,
                        issueType: 'Quality Defect / Produce Freshness',
                        description: '',
                        resolution: 'Produce replacement'
                      })
                    }
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 py-2 px-3.5 rounded-xl font-bold text-xs transition flex items-center space-x-1.5 ml-auto"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
                    <span>{lang === 'te' ? 'ఫిర్యాదు / టికెట్' : 'Raise Support Ticket'}</span>
                  </button>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* On Hold Modal */}
      {holdModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <PauseCircle className="w-5 h-5 text-red-400" />
                <h4 className="font-bold text-sm">Put Order On Hold</h4>
              </div>
              <button
                onClick={() => setHoldModal({ ...holdModal, isOpen: false })}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <p className="text-slate-600 font-medium">
                Specify the operational constraint for temporarily pausing this shipment:
              </p>
              <div className="space-y-2">
                {[
                  'Heavy rain / wet fields - harvesting delayed by 24h',
                  'Produce quality reinspection required',
                  'Shortage of wooden crates / packaging material',
                  'Transport vehicle breakdown / route congestion'
                ].map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setHoldModal({ ...holdModal, reason: r })}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs font-semibold transition ${
                      holdModal.reason === r
                        ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Custom Notes</label>
                <input
                  type="text"
                  value={holdModal.reason}
                  onChange={(e) => setHoldModal({ ...holdModal, reason: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setHoldModal({ ...holdModal, isOpen: false })}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleUpdateStatus(holdModal.orderId, 'ON_HOLD', holdModal.reason);
                    setHoldModal({ ...holdModal, isOpen: false });
                  }}
                  className="py-2.5 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs transition shadow-xs"
                >
                  Confirm Hold
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Support Ticket Modal */}
      {ticketModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-blue-400" />
                <h4 className="font-bold text-sm">Raise Grievance Ticket</h4>
              </div>
              <button
                onClick={() => setTicketModal({ ...ticketModal, isOpen: false })}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTicket} className="p-5 space-y-3.5 text-xs">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase block">Order:</span>
                <p className="font-extrabold text-slate-900 text-sm mt-0.5">{ticketModal.orderNumber}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Issue Category</label>
                <select
                  value={ticketModal.issueType}
                  onChange={(e) => setTicketModal({ ...ticketModal, issueType: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Quality Defect / Produce Freshness">
                    Quality Defect / Produce Freshness
                  </option>
                  <option value="Quantity / Weight Discrepancy">Quantity / Weight Discrepancy</option>
                  <option value="Delivery Delay / Transit Stoppage">
                    Delivery Delay / Transit Stoppage
                  </option>
                  <option value="Farmer Payment Dispute">Farmer Payment Dispute</option>
                  <option value="Damaged Packaging / Crates">Damaged Packaging / Crates</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={ticketModal.description}
                  onChange={(e) => setTicketModal({ ...ticketModal, description: e.target.value })}
                  placeholder="Describe the issue clearly..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Expected Resolution
                </label>
                <input
                  type="text"
                  value={ticketModal.resolution}
                  onChange={(e) => setTicketModal({ ...ticketModal, resolution: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTicketModal({ ...ticketModal, isOpen: false })}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition shadow-xs"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Delivery Address Modal */}
      {editAddressModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <h4 className="font-bold text-sm">Update Delivery Address</h4>
              <button
                onClick={() => setEditAddressModal({ ...editAddressModal, isOpen: false })}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Destination Doorstep Address
                </label>
                <textarea
                  rows={3}
                  value={editAddressModal.address}
                  onChange={(e) =>
                    setEditAddressModal({ ...editAddressModal, address: e.target.value })
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  value={editAddressModal.phone}
                  onChange={(e) =>
                    setEditAddressModal({ ...editAddressModal, phone: e.target.value })
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditAddressModal({ ...editAddressModal, isOpen: false })}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition shadow-xs"
                >
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
