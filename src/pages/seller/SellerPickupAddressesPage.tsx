import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { PickupAddress } from '../../types';
import { addToast } from '../../store/uiSlice';

export function SellerPickupAddressesPage() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    pickupLocationName: '',
    contactName: '',
    phone: '',
    email: '',
    addressLine1: '',
    city: '',
    state: 'West Bengal',
    pincode: '',
  });

  const { data: addresses } = useQuery({
    queryKey: ['seller-pickups'],
    queryFn: async () => {
      const res = await apiClient.get('/seller/pickup-addresses');
      return res.data.data.pickupAddresses as PickupAddress[];
    },
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/seller/pickup-addresses', form);
      dispatch(addToast({ type: 'success', message: 'Pickup address added' }));
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ['seller-pickups'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const handleRegister = async (id: string) => {
    try {
      await apiClient.post(`/seller/pickup-addresses/${id}/register`, { writeAuthorized: true });
      dispatch(addToast({ type: 'success', message: 'Registered with logistics provider' }));
      queryClient.invalidateQueries({ queryKey: ['seller-pickups'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Pickup Addresses</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          <span>New Pickup Location</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <input required placeholder="Unique Location Name (e.g. BM_KOL_02)" value={form.pickupLocationName} onChange={(e) => setForm({ ...form, pickupLocationName: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="Contact Name" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="10-digit Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="Street Address" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} className="sm:col-span-2 px-3 py-2 border rounded-lg" />
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required maxLength={6} placeholder="6-digit PIN" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-lg font-medium">Save Pickup Location</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(addresses || []).map((addr) => (
          <div key={addr._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-600" />
                <span className="font-bold text-slate-900">{addr.pickupLocationName}</span>
              </div>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                addr.registrationStatus === 'registered'
                  ? 'bg-emerald-50 text-emerald-700'
                  : addr.registrationStatus === 'failed'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-amber-50 text-amber-700'
              }`}>
                {addr.registrationStatus === 'registered' ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                {addr.registrationStatus}
              </span>
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <p>{addr.contactName} • {addr.phone}</p>
              <p>{addr.addressLine1}, {addr.city}, {addr.state} - <strong>{addr.pincode}</strong></p>
              <p className="text-slate-400">Provider: {addr.providerName} {addr.externalPickupId ? `(${addr.externalPickupId})` : ''}</p>
            </div>
            {addr.registrationStatus !== 'registered' && (
              <button
                onClick={() => handleRegister(addr._id)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium"
              >
                Register with Provider
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

