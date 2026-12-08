import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { PickupAddress, Product } from '../../types';
import { addToast } from '../../store/uiSlice';

export function SellerProductsPage() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    title: '',
    author: '',
    description: '',
    isbn: '',
    category: 'Fiction',
    coverImage: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=500&q=80',
    price: 350,
    stock: 10,
    condition: 'New',
    sku: `SKU-${Date.now().toString().slice(-5)}`,
    productWeightGrams: 300,
    packedWeightGrams: 350,
    packageLengthCm: 21,
    packageBreadthCm: 14,
    packageHeightCm: 2.5,
    pickupAddressId: '',
  });

  const { data: products } = useQuery({
    queryKey: ['seller-products'],
    queryFn: async () => {
      const res = await apiClient.get('/seller/products');
      return res.data.data.products as Product[];
    },
  });

  const { data: pickups } = useQuery({
    queryKey: ['seller-pickups'],
    queryFn: async () => {
      const res = await apiClient.get('/seller/pickup-addresses');
      const list = res.data.data.pickupAddresses as PickupAddress[];
      if (list.length > 0 && !form.pickupAddressId) {
        setForm((prev) => ({ ...prev, pickupAddressId: list[0]._id }));
      }
      return list;
    },
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/seller/products', {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        productWeightGrams: Number(form.productWeightGrams),
        packedWeightGrams: Number(form.packedWeightGrams),
        packageLengthCm: Number(form.packageLengthCm),
        packageBreadthCm: Number(form.packageBreadthCm),
        packageHeightCm: Number(form.packageHeightCm),
      });
      dispatch(addToast({ type: 'success', message: 'Book listing created' }));
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ['seller-products'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const handleDisable = async (id: string) => {
    try {
      await apiClient.delete(`/seller/products/${id}`);
      dispatch(addToast({ type: 'info', message: 'Listing disabled' }));
      queryClient.invalidateQueries({ queryKey: ['seller-products'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Book Listings</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          <span>Add Book</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="Author" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="ISBN" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required placeholder="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input required type="number" placeholder="Price (₹)" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="px-3 py-2 border rounded-lg" />
          <input required type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} className="px-3 py-2 border rounded-lg" />
          <input required type="number" placeholder="Product Weight (g)" value={form.productWeightGrams} onChange={(e) => setForm({ ...form, productWeightGrams: Number(e.target.value) })} className="px-3 py-2 border rounded-lg" />
          <input required type="number" placeholder="Packed Weight (g)" value={form.packedWeightGrams} onChange={(e) => setForm({ ...form, packedWeightGrams: Number(e.target.value) })} className="px-3 py-2 border rounded-lg" />
          <select value={form.pickupAddressId} onChange={(e) => setForm({ ...form, pickupAddressId: e.target.value })} className="sm:col-span-2 px-3 py-2 border rounded-lg">
            {(pickups || []).map((p) => (
              <option key={p._id} value={p._id}>
                {p.pickupLocationName} — {p.city} ({p.pincode})
              </option>
            ))}
          </select>
          <textarea required rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 px-3 py-2 border rounded-lg" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-lg font-medium">Create Listing</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Book</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Packed Wt</th>
              <th className="px-4 py-3">Pickup</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(products || []).map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-medium text-slate-900">{p.title}</td>
                <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                <td className="px-4 py-3">₹{p.price}</td>
                <td className="px-4 py-3">{p.stock}</td>
                <td className="px-4 py-3">{p.packedWeightGrams}g</td>
                <td className="px-4 py-3 text-xs">{p.pickupAddressId?.city} ({p.pickupAddressId?.pincode})</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {p.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {p.isActive && (
                    <button onClick={() => handleDisable(p._id)} className="text-slate-400 hover:text-red-600" title="Disable">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

