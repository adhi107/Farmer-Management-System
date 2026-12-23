export const destinations = {
  market: { path: '/', en: 'Marketplace', te: 'మార్కెట్' },
  deals: { path: '/expiry-deals', en: 'Deals', te: 'ఆఫర్లు' },
  farm: { path: '/farmer', en: 'Farmer hub', te: 'రైతు హబ్' },
  addCrop: { path: '/farmer/add-product', en: 'Add produce', te: 'పంట నమోదు' },
  inventory: { path: '/inventory', en: 'Stock management', te: 'స్టాక్ నిర్వహణ' },
  prices: { path: '/prices', en: 'Market prices', te: 'మార్కెట్ ధరలు' },
  land: { path: '/farmer/onboard', en: 'Land records', te: 'భూమి వివరాలు' },
  wholesale: { path: '/b2b', en: 'Wholesale hub', te: 'హోల్‌సేల్ హబ్' },
  delivery: { path: '/delivery', en: 'Delivery fleet', te: 'డెలివరీ ఫ్లీట్' },
  admin: { path: '/admin', en: 'Administration', te: 'పరిపాలన' },
  orders: { path: '/orders', en: 'Orders', te: 'ఆర్డర్లు' },
  account: { path: '/account', en: 'Account', te: 'ఖాతా' },
  login: { path: '/login', en: 'Sign in', te: 'లాగిన్' }
} as const;

export type Destination = keyof typeof destinations;
type WorkspaceTool = 'checkout' | 'voice' | 'scan' | 'forecast' | 'cropCatalog' | 'orderOversight';

interface Workspace {
  title: { en: string; te: string };
  initials: string;
  home: Destination;
  links: Destination[];
  mobile: Destination[];
  tools: WorkspaceTool[];
}

const guest: Workspace = {
  title: { en: 'Marketplace', te: 'మార్కెట్' }, initials: 'RC', home: 'market',
  links: ['market', 'deals', 'login'], mobile: ['market', 'deals', 'login'], tools: []
};
const accountOnly: Workspace = {
  title: { en: 'Account', te: 'ఖాతా' }, initials: 'RC', home: 'account',
  links: ['account'], mobile: ['account'], tools: []
};

const workspaces: Readonly<Record<string, Workspace>> = {
  FARMER: {
    title: { en: 'Farmer hub', te: 'రైతు హబ్' }, initials: 'FM', home: 'farm',
    links: ['farm', 'addCrop', 'inventory', 'orders', 'prices', 'land', 'account'],
    mobile: ['farm', 'addCrop', 'inventory', 'orders'], tools: ['voice', 'scan', 'forecast', 'cropCatalog']
  },
  WHOLESALER: {
    title: { en: 'Wholesale hub', te: 'హోల్‌సేల్ హబ్' }, initials: 'WS', home: 'wholesale',
    links: ['wholesale', 'market', 'deals', 'inventory', 'orders', 'prices', 'account'],
    mobile: ['wholesale', 'market', 'inventory', 'orders', 'account'], tools: ['checkout', 'scan', 'forecast']
  },
  CUSTOMER: {
    title: { en: 'Customer', te: 'కొనుగోలుదారు' }, initials: 'CU', home: 'market',
    links: ['market', 'deals', 'orders', 'prices', 'account'],
    mobile: ['market', 'deals', 'orders', 'account'], tools: ['checkout']
  },
  DELIVERY_PARTNER: {
    title: { en: 'Delivery agent', te: 'డెలివరీ భాగస్వామి' }, initials: 'DA', home: 'delivery',
    links: ['delivery', 'prices', 'account'], mobile: ['delivery', 'prices', 'account'], tools: []
  },
  DISTRICT_ADMIN: {
    title: { en: 'District collector', te: 'జిల్లా కలెక్టర్' }, initials: 'DC', home: 'admin',
    links: ['admin', 'account'], mobile: ['admin', 'account'], tools: []
  },
  SUPER_ADMIN: {
    title: { en: 'Super admin', te: 'రాష్ట్ర అడ్మిన్' }, initials: 'SA', home: 'admin',
    links: ['admin', 'orders', 'account'], mobile: ['admin', 'orders', 'account'],
    tools: ['cropCatalog', 'orderOversight']
  }
};

export function getWorkspace(user: { role: string; isAuthenticated: boolean }): Workspace {
  if (!user.isAuthenticated) return guest;

  switch (user.role) {
    case 'RETAILER':
    case 'BUSINESS_BUYER':
      return workspaces.WHOLESALER;
    case 'FPO_ADMIN':
    case 'FPO_MEMBER':
      return workspaces.FARMER;
    case 'STATE_ADMIN':
      return workspaces.SUPER_ADMIN;
    default:
      return Object.prototype.hasOwnProperty.call(workspaces, user.role) ? workspaces[user.role] : accountOnly;
  }
}

export function destinationLabel(destination: Destination, workspace: Workspace, lang: 'en' | 'te') {
  if (destination === 'prices' && workspace.home === 'delivery') {
    return lang === 'te' ? 'రవాణా రేట్లు' : 'Freight rates';
  }
  return destinations[destination][lang];
}
