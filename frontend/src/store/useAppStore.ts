import { create } from 'zustand';
import { Language, translations } from '../i18n/translations';
import { getWorkspace } from '../workspace';

export interface CartItem {
  productId: string;
  name_en: string;
  name_te: string;
  farmerName: string;
  pricePerUnit: number;
  quantity: number;
  unit: string;
  image?: string;
}

export interface UserSession {
  userId: string;
  fullName: string;
  phone: string;
  role: 'FARMER' | 'CUSTOMER' | 'WHOLESALER' | 'DELIVERY_PARTNER' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  tenantId: string;
  district: string;
  token?: string;
  demoAccount?: boolean;
  isAuthenticated: boolean;
}

const guestSession: UserSession = {
  userId: 'guest',
  fullName: '',
  phone: '',
  role: 'CUSTOMER',
  tenantId: 'tenant_ap_root',
  district: 'Guntur',
  isAuthenticated: false
};

export interface ProductItem {
  id: string;
  farmer_id?: string;
  sku?: string;
  name_en: string;
  name_te: string;
  category_slug: string;
  farmer_name: string;
  farm_location_name: string;
  district: string;
  variety: string;
  price_per_unit: number;
  benchmark_price: number;
  unit: string;
  available_quantity: number;
  reserved_quantity?: number;
  shelf_life_days: number;
  harvest_date: string;
  storage_advice_en: string;
  storage_advice_te: string;
  organic_certified: boolean;
  quality_grade: string;
  is_clearance_deal: boolean;
  discount_percentage?: number;
  image: string;
  batch_no?: string;
}

export interface OrderItem {
  id: string;
  order_number: string;
  buyer_name: string;
  buyer_phone: string;
  gross_amount: number;
  delivery_fee: number;
  platform_fee: number;
  net_payable_amount: number;
  status: 'CONFIRMED' | 'ACCEPTED' | 'READY_FOR_PICKUP' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'ON_HOLD' | 'CANCELLED';
  payment_status: string;
  payment_method: string;
  delivery_type: 'DELIVERY' | 'PICKUP';
  delivery_address: string;
  delivery_contact_phone: string;
  delivery_otp: string | null;
  delivery_vehicle?: { registration: string; model: string } | null;
  status_before_hold?: OrderItem['status'] | null;
  hold_reason: string | null;
  created_at: string;
  items: {
    product_id: string;
    name_en: string;
    name_te: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
    farmer_name: string;
    farmer_phone?: string;
    farm_location_name?: string | null;
    image?: string;
  }[];
  tickets?: any[];
}

const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'prod_tomato_guntur',
    sku: 'SKU-GUN-TOM-01',
    name_en: 'Fresh Country Tomatoes',
    name_te: 'తాజా నాటు టమాటాలు',
    category_slug: 'vegetables',
    farmer_name: 'Venkateswarlu',
    farm_location_name: 'Tenali Mandi, Guntur',
    district: 'Guntur',
    variety: 'Native Country Variety (నాటు రకం)',
    price_per_unit: 22,
    benchmark_price: 28,
    unit: 'kg',
    available_quantity: 450,
    reserved_quantity: 30,
    shelf_life_days: 5,
    harvest_date: 'Today (06:00 AM)',
    storage_advice_en: 'Store at 12-15°C in cool ventilated shade',
    storage_advice_te: 'చల్లని గాలి ఆడే ప్రదేశంలో ఉంచండి',
    organic_certified: true,
    quality_grade: 'Grade A Premium',
    is_clearance_deal: false,
    batch_no: 'BTH-2026-1102A',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'prod_chilli_guntur',
    sku: 'SKU-GUN-CHI-02',
    name_en: 'Guntur Teja Dry Red Chilli',
    name_te: 'గుంటూరు తేజ ఎండు మిర్చి',
    category_slug: 'spices',
    farmer_name: 'Venkateswarlu',
    farm_location_name: 'Mirchi Yard, Guntur',
    district: 'Guntur',
    variety: 'Teja S17 Export Quality',
    price_per_unit: 165,
    benchmark_price: 190,
    unit: 'kg',
    available_quantity: 320,
    reserved_quantity: 20,
    shelf_life_days: 180,
    harvest_date: 'Sun-dried 2 days ago',
    storage_advice_en: 'Keep in airtight dry container away from moisture',
    storage_advice_te: 'పొడి సంచులలో నిల్వ చేయండి',
    organic_certified: true,
    quality_grade: 'Grade A Export',
    is_clearance_deal: false,
    batch_no: 'BTH-2026-1030C',
    image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'prod_onion_kurnool',
    sku: 'SKU-KNL-ONI-03',
    name_en: 'Kurnool Red Onions',
    name_te: 'కర్నూలు ఎర్ర ఉల్లిపాయలు',
    category_slug: 'vegetables',
    farmer_name: 'Subba Rao',
    farm_location_name: 'Nandyal Mandi, Kurnool',
    district: 'Kurnool',
    variety: 'Medium Pungent Red Globe',
    price_per_unit: 28,
    benchmark_price: 36,
    unit: 'kg',
    available_quantity: 280,
    reserved_quantity: 15,
    shelf_life_days: 35,
    harvest_date: 'Cured harvest (3 days ago)',
    storage_advice_en: 'Store in well-ventilated dry mesh sacks',
    storage_advice_te: 'గాలి ఆడే సంచులలో ఉంచండి',
    organic_certified: false,
    quality_grade: 'Grade A Standard',
    is_clearance_deal: false,
    batch_no: 'BTH-2026-1028K',
    image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'prod_mango_banganapalli',
    sku: 'SKU-KNL-MNG-04',
    name_en: 'Banganapalli GI Mangoes',
    name_te: 'బంగినపల్లి మామిడి పండ్లు',
    category_slug: 'fruits',
    farmer_name: 'Raghavendra',
    farm_location_name: 'Banganapalle Orchards',
    district: 'Kurnool',
    variety: 'Geographical Indication (GI) Certified',
    price_per_unit: 75,
    benchmark_price: 95,
    unit: 'kg',
    available_quantity: 600,
    reserved_quantity: 40,
    shelf_life_days: 8,
    harvest_date: 'Tree-ripened yesterday',
    storage_advice_en: 'Room temperature; refrigerate once ripe',
    storage_advice_te: 'గది ఉష్ణోగ్రత వద్ద ఉంచండి',
    organic_certified: true,
    quality_grade: 'Grade A Export',
    is_clearance_deal: false,
    batch_no: 'BTH-2026-1031M',
    image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'prod_paddy_sona_masoori',
    sku: 'SKU-KRI-RIC-05',
    name_en: 'Sona Masoori Raw Paddy Rice',
    name_te: 'సోనా మసూరి వరి బియ్యం',
    category_slug: 'grains',
    farmer_name: 'Subba Rao',
    farm_location_name: 'Tenali Krishna Canal Basin',
    district: 'Guntur',
    variety: 'BPT 5204 Aged Grain',
    price_per_unit: 48,
    benchmark_price: 58,
    unit: 'kg',
    available_quantity: 1200,
    reserved_quantity: 50,
    shelf_life_days: 365,
    harvest_date: 'Aged 12 months in dry godown',
    storage_advice_en: 'Store in cool dry sealed bins',
    storage_advice_te: 'పొడి డ్రమ్ములలో నిల్వ చేయండి',
    organic_certified: false,
    quality_grade: 'Grade A Aged',
    is_clearance_deal: false,
    batch_no: 'BTH-2025-0815R',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'prod_gongura_tenali',
    sku: 'SKU-GUN-GON-06',
    name_en: 'Fresh Country Red Gongura',
    name_te: 'గుంటూరు నాటు ఎర్ర గోంగూర',
    category_slug: 'vegetables',
    farmer_name: 'Venkateswarlu',
    farm_location_name: 'Kollipara, Guntur',
    district: 'Guntur',
    variety: 'Traditional Sour Red Stem (ఎర్ర పుల్ల)',
    price_per_unit: 18,
    benchmark_price: 25,
    unit: 'bunch',
    available_quantity: 180,
    reserved_quantity: 10,
    shelf_life_days: 2,
    harvest_date: 'Harvested at dawn (5:30 AM)',
    storage_advice_en: 'Keep stems moist or consume within 48h',
    storage_advice_te: '2 రోజులలోపు వాడండి',
    organic_certified: true,
    quality_grade: 'Grade A Fresh Leaf',
    is_clearance_deal: true,
    discount_percentage: 20,
    batch_no: 'BTH-2026-1102G',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'prod_papaya_red_lady',
    sku: 'SKU-KNL-PAP-07',
    name_en: 'Red Lady Sweet Papaya',
    name_te: 'తీపి బొప్పాయి పండ్లు',
    category_slug: 'fruits',
    farmer_name: 'Raghavendra',
    farm_location_name: 'Panyam Fruit Orchards',
    district: 'Kurnool',
    variety: 'Taiwan 786 Red Lady',
    price_per_unit: 25,
    benchmark_price: 34,
    unit: 'kg',
    available_quantity: 300,
    reserved_quantity: 25,
    shelf_life_days: 4,
    harvest_date: 'Harvested yesterday',
    storage_advice_en: 'Keep in ventilated fruit crate',
    storage_advice_te: 'చల్లని ప్రదేశంలో ఉంచండి',
    organic_certified: false,
    quality_grade: 'Grade A Sweet',
    is_clearance_deal: true,
    discount_percentage: 25,
    batch_no: 'BTH-2026-1101P',
    image: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=500&auto=format&fit=crop&q=80'
  },
  {
    id: 'prod_turmeric_duggirala',
    sku: 'SKU-GUN-TUR-08',
    name_en: 'Duggirala Pure Turmeric Fingers',
    name_te: 'దుగ్గిరాల పసుపు కొమ్ములు',
    category_slug: 'spices',
    farmer_name: 'Venkateswarlu',
    farm_location_name: 'Duggirala Farm Gate, Guntur',
    district: 'Guntur',
    variety: 'High Curcumin (5.2%) GI Variety',
    price_per_unit: 130,
    benchmark_price: 155,
    unit: 'kg',
    available_quantity: 250,
    reserved_quantity: 20,
    shelf_life_days: 365,
    harvest_date: 'Cured and naturally polished',
    storage_advice_en: 'Store in dry burlap or sealed jar',
    storage_advice_te: 'పొడి సంచులలో ఉంచండి',
    organic_certified: true,
    quality_grade: 'Grade A High Curcumin',
    is_clearance_deal: false,
    batch_no: 'BTH-2026-0915T',
    image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=500&auto=format&fit=crop&q=80'
  }
];

const INITIAL_ORDERS: OrderItem[] = [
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
        product_id: 'prod_tomato_guntur',
        name_en: 'Fresh Country Tomatoes',
        name_te: 'తాజా నాటు టమాటాలు',
        quantity: 10,
        unit: 'kg',
        unit_price: 22,
        total_price: 220,
        farmer_name: 'Venkateswarlu',
        image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=200&auto=format&fit=crop&q=80'
      },
      {
        product_id: 'prod_gongura_tenali',
        name_en: 'Fresh Country Red Gongura',
        name_te: 'గుంటూరు నాటు ఎర్ర గోంగూర',
        quantity: 5,
        unit: 'bunch',
        unit_price: 18,
        total_price: 90,
        farmer_name: 'Venkateswarlu',
        image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&auto=format&fit=crop&q=80'
      }
    ],
    tickets: []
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
        product_id: 'prod_chilli_guntur',
        name_en: 'Guntur Teja Dry Red Chilli',
        name_te: 'గుంటూరు తేజ ఎండు మిర్చి',
        quantity: 100,
        unit: 'kg',
        unit_price: 140,
        total_price: 14000,
        farmer_name: 'Venkateswarlu',
        image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=200&auto=format&fit=crop&q=80'
      }
    ],
    tickets: []
  }
];

const loadInitialProducts = (): ProductItem[] => {
  try {
    const saved = localStorage.getItem('rc_products_store');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return INITIAL_PRODUCTS;
};

const loadInitialOrders = (): OrderItem[] => {
  try {
    const saved = localStorage.getItem('rc_orders_store');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return INITIAL_ORDERS;
};

interface AppState {
  lang: Language;
  t: typeof translations['te'];
  setLanguage: (lang: Language) => void;

  user: UserSession;
  loginUser: (session: Partial<UserSession>) => void;
  setUserRole: (role: UserSession['role']) => void;
  setUserDistrict: (district: string) => void;
  logout: () => void;

  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  // Real-Time Product & Inventory State
  products: ProductItem[];
  updateProductPrice: (productId: string, newPrice: number) => void;
  updateProductStock: (productId: string, newQuantity: number) => void;
  quickRestockProduct: (productId: string, addQuantity: number) => void;
  updateProductDetails: (productId: string, updates: Partial<ProductItem>) => void;
  addProduct: (product: Omit<ProductItem, 'id'> & { id?: string }) => ProductItem;

  // Real-Time Orders State
  orders: OrderItem[];
  placeOrder: (order: OrderItem, purchasedItems: CartItem[]) => void;
  updateOrderStatus: (orderId: string, status: OrderItem['status'], holdReason?: string | null) => void;
  updateOrderAddress: (orderId: string, address: string, phone: string) => void;
  addOrderTicket: (ticket: any) => void;
  resolveTicket: (ticketId: string) => void;

  isVoiceOpen: boolean;
  setVoiceOpen: (open: boolean) => void;

  isSidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;

  notification: string | null;
  showNotification: (msg: string) => void;
  clearNotification: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  lang: 'te',
  t: translations.te,
  setLanguage: (lang: Language) => set({ lang, t: translations[lang] }),

  isSidebarOpen: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  setSidebarOpen: (open: boolean) => set({ isSidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),

  user: guestSession,
  loginUser: (session) =>
    set((state) => ({
      cart: session.userId && session.userId !== state.user.userId ? [] : state.cart,
      user: {
        ...state.user,
        ...session,
        isAuthenticated: true
      }
    })),
  setUserRole: (role) =>
    set((state) => {
      const roleNames: Record<string, string> = {
        FARMER: 'వెంకటేశ్వర్లు (Farmer)',
        CUSTOMER: 'లక్ష్మి దేవి (Consumer)',
        WHOLESALER: 'విజయ్ సూపర్ మార్కెట్ (Supermarket)',
        DELIVERY_PARTNER: 'శివ కుమార్ (Delivery Fleet)',
        DISTRICT_ADMIN: 'గుంటూరు జిల్లా అధికారి (District Admin)',
        SUPER_ADMIN: 'రైతు కనెక్ట్ అడ్మిన్ (Super Admin)'
      };
      return {
        user: {
          ...state.user,
          role,
          fullName: roleNames[role] || 'User'
        }
      };
    }),
  setUserDistrict: (district) =>
    set((state) => ({
      user: { ...state.user, district }
    })),
  logout: () => {
    localStorage.removeItem('rc_token');
    set({ user: guestSession, cart: [] });
  },

  cart: [],
  addToCart: (item) =>
    set((state) => {
      if (!getWorkspace(state.user).tools.includes('checkout')) return state;
      const existing = state.cart.find((i) => i.productId === item.productId);
      if (existing) {
        return {
          cart: state.cart.map((i) =>
            i.productId === item.productId
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          )
        };
      }
      return { cart: [...state.cart, item] };
    }),
  removeFromCart: (productId) =>
    set((state) => ({
      cart: state.cart.filter((i) => i.productId !== productId)
    })),
  clearCart: () => set({ cart: [] }),

  // Real-Time Products Store Implementation
  products: loadInitialProducts(),

  updateProductPrice: (productId, newPrice) =>
    set((state) => {
      const updated = state.products.map((p) =>
        p.id === productId || p.name_en.toLowerCase() === productId.toLowerCase()
          ? { ...p, price_per_unit: Number(newPrice) }
          : p
      );
      try {
        localStorage.setItem('rc_products_store', JSON.stringify(updated));
      } catch {}
      return { products: updated };
    }),

  updateProductStock: (productId, newQuantity) =>
    set((state) => {
      const updated = state.products.map((p) =>
        p.id === productId || p.name_en.toLowerCase() === productId.toLowerCase()
          ? { ...p, available_quantity: Math.max(0, Number(newQuantity)) }
          : p
      );
      try {
        localStorage.setItem('rc_products_store', JSON.stringify(updated));
      } catch {}
      return { products: updated };
    }),

  quickRestockProduct: (productId, addQuantity) =>
    set((state) => {
      const updated = state.products.map((p) =>
        p.id === productId || p.name_en.toLowerCase() === productId.toLowerCase()
          ? { ...p, available_quantity: Math.max(0, p.available_quantity + Number(addQuantity)) }
          : p
      );
      try {
        localStorage.setItem('rc_products_store', JSON.stringify(updated));
      } catch {}
      return { products: updated };
    }),

  updateProductDetails: (productId, updates) =>
    set((state) => {
      const updated = state.products.map((p) =>
        p.id === productId ? { ...p, ...updates } : p
      );
      try {
        localStorage.setItem('rc_products_store', JSON.stringify(updated));
      } catch {}
      return { products: updated };
    }),

  addProduct: (productData) => {
    const newProduct: ProductItem = {
      ...productData,
      id: productData.id ?? `prod_${Date.now()}`
    };
    set((state) => {
      const updated = [newProduct, ...state.products.filter((product) => product.id !== newProduct.id)];
      try {
        localStorage.setItem('rc_products_store', JSON.stringify(updated));
      } catch {}
      return { products: updated };
    });
    return newProduct;
  },

  // Real-Time Orders Store Implementation with Automatic Atomic Stock Decrement
  orders: loadInitialOrders(),

  placeOrder: (order, purchasedItems) => {
    const state = get();
    const updatedProducts = state.products.map((product) => {
      const purchased = purchasedItems.find((item) => item.productId === product.id);
      return purchased
        ? { ...product, available_quantity: Math.max(0, product.available_quantity - purchased.quantity) }
        : product;
    });
    const updatedOrders = [order, ...state.orders.filter((existing) => existing.id !== order.id)];

    try {
      localStorage.setItem('rc_products_store', JSON.stringify(updatedProducts));
      localStorage.setItem('rc_orders_store', JSON.stringify(updatedOrders));
    } catch {}

    set({ products: updatedProducts, orders: updatedOrders, cart: [] });
  },

  updateOrderStatus: (orderId, newStatus, holdReason = null) =>
    set((state) => {
      const updated = state.orders.map((o) =>
        o.id === orderId || o.order_number === orderId
          ? { ...o, status: newStatus, hold_reason: holdReason }
          : o
      );
      try {
        localStorage.setItem('rc_orders_store', JSON.stringify(updated));
      } catch {}
      return { orders: updated };
    }),

  updateOrderAddress: (orderId, address, phone) =>
    set((state) => {
      const updated = state.orders.map((o) =>
        o.id === orderId || o.order_number === orderId
          ? { ...o, delivery_address: address, delivery_contact_phone: phone }
          : o
      );
      try {
        localStorage.setItem('rc_orders_store', JSON.stringify(updated));
      } catch {}
      return { orders: updated };
    }),

  addOrderTicket: (ticket) =>
    set((state) => {
      const updated = state.orders.map((o) =>
        o.id === ticket.order_id || o.order_number === ticket.order_number
          ? { ...o, tickets: [...(o.tickets || []), ticket] }
          : o
      );
      try {
        localStorage.setItem('rc_orders_store', JSON.stringify(updated));
      } catch {}
      return { orders: updated };
    }),

  resolveTicket: (ticketId) =>
    set((state) => {
      const updated = state.orders.map((o) => ({
        ...o,
        tickets: (o.tickets || []).map((t: any) =>
          t.ticket_id === ticketId ? { ...t, status: 'RESOLVED' } : t
        )
      }));
      try {
        localStorage.setItem('rc_orders_store', JSON.stringify(updated));
      } catch {}
      return { orders: updated };
    }),

  isVoiceOpen: false,
  setVoiceOpen: (open) => set({ isVoiceOpen: open }),

  notification: null,
  showNotification: (msg) => {
    set({ notification: msg });
    setTimeout(() => {
      if (get().notification === msg) set({ notification: null });
    }, 4000);
  },
  clearNotification: () => set({ notification: null })
}));
