import React, { useState } from 'react';
import { useAppStore, type OrderItem } from '../store/useAppStore';
import { isAxiosError } from 'axios';
import { X, Trash2, ShoppingBag, CheckCircle2, Truck, Store, MapPin, Plus, Edit2, Check, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { getWorkspace } from '../workspace';

interface SavedAddress {
  id: string;
  label: string;
  doorNo: string;
  street: string;
  area: string;
  district: string;
  pincode: string;
  phone: string;
}

export const CartModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { cart, removeFromCart, clearCart, lang, t, showNotification, user, placeOrder } = useAppStore();
  const navigate = useNavigate();

  const [deliveryType, setDeliveryType] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'COD'>('UPI');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);

  // Address Management
  const [addresses, setAddresses] = useState<SavedAddress[]>([
    {
      id: 'addr_1',
      label: 'Home (ఇల్లు)',
      doorNo: 'Flat 302, Sri Rama Enclave',
      street: '4th Line, Brodipet',
      area: 'Brodipet',
      district: 'Guntur',
      pincode: '522002',
      phone: user.phone || '+919123456789'
    },
    {
      id: 'addr_2',
      label: 'Store / Shop (దుకాణం)',
      doorNo: 'Shop #14, Market Road',
      street: 'Kothapeta Main Bazaar',
      area: 'Tenali',
      district: 'Guntur',
      pincode: '522201',
      phone: user.phone || '+919123456789'
    }
  ]);

  const [selectedAddressId, setSelectedAddressId] = useState<string>('addr_1');
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  // Address Form State
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    doorNo: '',
    street: '',
    area: '',
    district: 'Guntur',
    pincode: '',
    phone: user.phone || '+919123456789'
  });

  if (!isOpen || !getWorkspace(user).tools.includes('checkout')) return null;

  const grossTotal = cart.reduce((acc, item) => acc + item.pricePerUnit * item.quantity, 0);
  const platformFee = Math.round((grossTotal * 0.02) * 100) / 100;
  const deliveryFee = deliveryType === 'DELIVERY' ? 40 : 0;
  const netTotal = grossTotal + deliveryFee;

  const activeAddress = addresses.find(a => a.id === selectedAddressId) || addresses[0];
  const fullAddressString = activeAddress
    ? `${activeAddress.doorNo}, ${activeAddress.street}, ${activeAddress.area}, ${activeAddress.district} - ${activeAddress.pincode}`
    : 'Brodipet, Guntur, AP';

  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddrForm({
      label: 'Home',
      doorNo: '',
      street: '',
      area: '',
      district: 'Guntur',
      pincode: '',
      phone: user.phone || '+919123456789'
    });
    setIsAddressModalOpen(true);
  };

  const handleOpenEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddrForm({
      label: addr.label,
      doorNo: addr.doorNo,
      street: addr.street,
      area: addr.area,
      district: addr.district,
      pincode: addr.pincode,
      phone: addr.phone
    });
    setIsAddressModalOpen(true);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrForm.doorNo || !addrForm.street) {
      showNotification('Please fill all required address fields');
      return;
    }

    if (editingAddressId) {
      setAddresses(prev =>
        prev.map(a =>
          a.id === editingAddressId
            ? { ...a, ...addrForm }
            : a
        )
      );
      showNotification(lang === 'te' ? 'చిరునామా నవీకరించబడింది!' : 'Address updated successfully!');
    } else {
      const newAddr: SavedAddress = {
        id: `addr_${Date.now()}`,
        ...addrForm
      };
      setAddresses(prev => [...prev, newAddr]);
      setSelectedAddressId(newAddr.id);
      showNotification(lang === 'te' ? 'కొత్త చిరునామా జోడించబడింది!' : 'New address saved!');
    }
    setIsAddressModalOpen(false);
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const order = {
        buyer_name: user.fullName,
        buyer_phone: user.phone,
        delivery_type: deliveryType,
        payment_method: paymentMethod,
        delivery_address: fullAddressString,
        delivery_contact_phone: activeAddress?.phone || user.phone,
        items: cart
      };
      const { data } = await apiClient.post<OrderItem>('/orders/checkout', {
        ...order,
        items: cart.map((item) => ({ product_id: item.productId, quantity: item.quantity }))
      });
      placeOrder(data, cart);
      setOrderSuccess(data);
      showNotification(t.market.orderSuccess);
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
      showNotification(typeof detail === 'string' ? detail : lang === 'te' ? 'ఆర్డర్ నమోదులో సమస్య ఏర్పడింది' : 'Failed to place order');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        {/* Dark Blue Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-900/60 border border-blue-700/60 flex items-center justify-center text-blue-300">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base tracking-tight text-white">{t.market.checkoutTitle}</h3>
              <p className="text-[11px] text-slate-300">Direct Farm-to-Kitchen Settlement</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close cart"
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {orderSuccess ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs border border-emerald-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-slate-900">{t.market.orderSuccess}</h4>
                <p className="text-xs text-slate-600 font-medium mt-1">
                  Your harvest order has been dispatched directly to the farmer.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl text-left text-xs space-y-2 border border-slate-200">
                <div className="flex justify-between text-slate-600 font-semibold">
                  <span>{lang === 'te' ? 'ఆర్డర్ నంబర్' : 'Order Reference'}:</span>
                  <span className="font-extrabold text-blue-700">{orderSuccess.order_number}</span>
                </div>
                {orderSuccess.delivery_otp && (
                  <div className="flex justify-between text-slate-600 font-semibold bg-blue-50/80 -mx-4 px-4 py-2 border-y border-blue-200">
                    <span className="text-blue-900 font-bold">{lang === 'te' ? 'డెలివరీ ధృవీకరణ OTP' : 'Delivery Security OTP'}:</span>
                    <span className="font-extrabold text-blue-700 tracking-wider text-sm">{orderSuccess.delivery_otp}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 font-semibold">
                  <span>{lang === 'te' ? 'మొత్తం చెల్లింపు' : 'Total Amount'}:</span>
                  <span className="font-extrabold text-slate-900 text-sm">₹{orderSuccess.net_payable_amount}</span>
                </div>
                <div className="flex justify-between text-slate-600 font-semibold">
                  <span>{lang === 'te' ? 'చెల్లింపు విధానం' : 'Payment Method'}:</span>
                  <span className="font-bold text-slate-800">{orderSuccess.payment_method}</span>
                </div>
                {orderSuccess.delivery_address && (
                  <div className="pt-2 border-t border-slate-200 text-slate-600 font-medium">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Delivering To:</span>
                    <span className="text-xs text-slate-900 font-semibold block mt-0.5">{orderSuccess.delivery_address}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <button
                  onClick={() => {
                    setOrderSuccess(null);
                    onClose();
                    navigate('/orders');
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center space-x-2 shadow-md cursor-pointer"
                >
                  <span>{lang === 'te' ? 'ఆర్డర్ లైవ్ ట్రాకింగ్ & స్థితి చూడండి' : 'Track Live Order & View Status'}</span>
                  <ChevronRight className="w-4 h-4 text-blue-400" />
                </button>
                <button
                  onClick={() => {
                    setOrderSuccess(null);
                    onClose();
                  }}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 py-2.5 rounded-xl font-semibold text-xs transition cursor-pointer"
                >
                  {lang === 'te' ? 'మార్కెట్‌కు తిరిగి వెళ్లండి' : 'Continue Shopping'}
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="text-center py-12 space-y-2.5">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-slate-600 font-bold text-sm">
                {lang === 'te' ? 'మీ బుట్ట ఖాళీగా ఉంది' : 'Your cart is empty'}
              </p>
              <p className="text-xs text-slate-400">Explore farm fresh vegetables, fruits, and grains.</p>
            </div>
          ) : (
            <>
              {/* Item List */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  {lang === 'te' ? 'ఎంచుకున్న ఉత్పత్తులు' : 'Selected Farm Produce'} ({cart.length})
                </span>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs"
                    >
                      <div className="overflow-hidden">
                        <h4 className="font-extrabold text-slate-900 truncate text-xs sm:text-sm">
                          {lang === 'te' ? item.name_te : item.name_en}
                        </h4>
                        <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                          Farmer: <span className="text-slate-800 font-semibold">{item.farmerName}</span> • ₹{item.pricePerUnit}/{item.unit}
                        </p>
                      </div>
                      <div className="flex items-center space-x-3 shrink-0">
                        <span className="text-xs font-extrabold bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-800">
                          {item.quantity} {item.unit}
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-blue-700">
                          ₹{item.pricePerUnit * item.quantity}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          className="text-slate-400 hover:text-red-600 p-1 transition"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery Address Management Section */}
              {deliveryType === 'DELIVERY' && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-blue-600" />
                      {lang === 'te' ? 'డెలివరీ చిరునామా' : 'Delivery Address'}
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenAddAddress}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'te' ? '+ కొత్త చిరునామా' : '+ Add Address'}</span>
                    </button>
                  </div>

                  {/* Saved Address Cards */}
                  <div className="space-y-2">
                    {addresses.map((addr) => {
                      const isSelected = addr.id === selectedAddressId;
                      return (
                        <div
                          key={addr.id}
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={`p-3 rounded-xl border text-xs cursor-pointer transition-all duration-200 flex items-start justify-between ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600 shadow-2xs'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-extrabold text-slate-900 text-xs sm:text-sm">{addr.label}</span>
                              {isSelected && (
                                <span className="text-[10px] bg-blue-600 text-white px-2 py-0.2 rounded font-bold">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-slate-700 text-xs font-medium">
                              {addr.doorNo}, {addr.street}, {addr.area}
                            </p>
                            <p className="text-[11px] text-slate-500 font-semibold">
                              {addr.district} - {addr.pincode} • Phone: {addr.phone}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditAddress(addr);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                            title="Edit Address"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Delivery Option Toggle */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  {lang === 'te' ? 'రవాణా ఎంపిక' : 'Fulfillment Method'}
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('DELIVERY')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                      deliveryType === 'DELIVERY'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Truck className="w-4 h-4" />
                    <span>{lang === 'te' ? 'డోర్‌స్టెప్ డెలివరీ (+₹40)' : 'Door Delivery (+₹40)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('PICKUP')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                      deliveryType === 'PICKUP'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    <span>{lang === 'te' ? 'తోట వద్ద పికప్ (ఉచితం)' : 'Farm Pickup (Free)'}</span>
                  </button>
                </div>
              </div>

              {/* Payment Option */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  {lang === 'te' ? 'చెల్లింపు విధానం' : 'Payment Method'}
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                      paymentMethod === 'UPI'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{t.market.paymentUpi}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                      paymentMethod === 'COD'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{t.market.cashOnDelivery}</span>
                  </button>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs text-slate-700">
                <div className="flex justify-between font-semibold">
                  <span>{lang === 'te' ? 'ఉత్పత్తుల మొత్తం' : 'Items Subtotal'}:</span>
                  <span className="font-extrabold text-slate-900">₹{grossTotal}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>{lang === 'te' ? 'రవాణా రుసుము' : 'Delivery Charges'}:</span>
                  <span className="font-extrabold text-slate-900">₹{deliveryFee}</span>
                </div>
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>Platform Fee (Only 2%):</span>
                  <span>₹{platformFee}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold text-slate-900">
                  <span>{lang === 'te' ? 'చెల్లించాల్సిన మొత్తం' : 'Total Payable'}:</span>
                  <span className="text-blue-700 text-base">₹{netTotal}</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                onClick={handleCheckout}
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 text-white py-3.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition active:scale-98 cursor-pointer"
              >
                {isSubmitting ? t.common.loading : `${t.market.placeOrder} (₹${netTotal})`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Add / Edit Address Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 to-blue-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <h4 className="font-bold text-sm">
                {editingAddressId
                  ? (lang === 'te' ? 'చిరునామా మార్చండి' : 'Edit Delivery Address')
                  : (lang === 'te' ? 'కొత్త చిరునామా చేర్చండి' : 'Add New Delivery Address')}
              </h4>
              <button
                onClick={() => setIsAddressModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Address Type / Label
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Home', 'Office', 'Store'].map((lbl) => (
                    <button
                      type="button"
                      key={lbl}
                      onClick={() => setAddrForm(prev => ({ ...prev, label: lbl }))}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition ${
                        addrForm.label === lbl
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Flat / House / Door Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Flat 302, Sri Rama Enclave"
                  value={addrForm.doorNo}
                  onChange={(e) => setAddrForm(prev => ({ ...prev, doorNo: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Street / Colony / Landmark *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 4th Line, Opp. Municipal Park"
                  value={addrForm.street}
                  onChange={(e) => setAddrForm(prev => ({ ...prev, street: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Area / Mandal
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Brodipet"
                    value={addrForm.area}
                    onChange={(e) => setAddrForm(prev => ({ ...prev, area: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    District
                  </label>
                  <select
                    value={addrForm.district}
                    onChange={(e) => setAddrForm(prev => ({ ...prev, district: e.target.value }))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Guntur">Guntur</option>
                    <option value="Krishna">Krishna</option>
                    <option value="Kurnool">Kurnool</option>
                    <option value="East Godavari">East Godavari</option>
                    <option value="Visakhapatnam">Visakhapatnam</option>
                    <option value="Chittoor">Chittoor</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 522002"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm(prev => ({ ...prev, pincode: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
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
