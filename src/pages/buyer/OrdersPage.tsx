import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Package, Truck, RotateCcw, XCircle, ChevronRight } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { addToast } from '../../store/uiSlice';

interface FulfillmentSummary {
  _id: string;
  fulfillmentNumber: string;
  fulfillmentStatus: string;
  sellerId: { _id: string; shopName: string };
  selectedCourier: {
    courierName: string;
    shippingCharge: number;
    estimatedDeliveryDate: string;
  };
  shipmentId?: {
    _id: string;
    awbNumber?: string;
    normalizedStatus: string;
  };
  items: Array<{ title: string; quantity: number; unitPrice: number }>;
}

interface OrderRecord {
  _id: string;
  orderNumber: string;
  grandTotal: number;
  subtotal: number;
  shippingCharges: number;
  paymentMethod: string;
  paymentStatus: string;
  overallStatus: string;
  createdAt: string;
  fulfillmentOrderIds: FulfillmentSummary[];
}

export function OrdersPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: async () => {
      const res = await apiClient.get('/orders');
      return res.data.data.orders as OrderRecord[];
    },
  });

  const handleCancelFulfillment = async (orderId: string, fulfillmentOrderId: string) => {
    try {
      await apiClient.post(`/orders/${orderId}/cancel`, {
        fulfillmentOrderId,
        reason: 'Buyer requested cancellation',
      });
      dispatch(addToast({ type: 'success', message: 'Shipment cancelled successfully' }));
      queryClient.invalidateQueries({ queryKey: ['buyer-orders'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const handleRequestReturn = async (orderId: string, fulfillmentOrderId: string) => {
    try {
      await apiClient.post(`/orders/${orderId}/return`, {
        fulfillmentOrderId,
        reason: 'Buyer requested return',
      });
      dispatch(addToast({ type: 'success', message: 'Return pickup requested' }));
      queryClient.invalidateQueries({ queryKey: ['buyer-orders'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  if (isLoading) {
    return <div className="max-w-5xl mx-auto p-8 text-slate-500">Loading your orders...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">My Orders &amp; Shipments</h1>

      {!orders || orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 mb-4">You haven&apos;t placed any orders yet.</p>
          <Link to="/" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
            Browse Books
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Order Number</span>
                    <span className="font-bold text-slate-900">{order.orderNumber}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Placed On</span>
                    <span className="font-medium text-slate-700">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Grand Total</span>
                    <span className="font-bold text-slate-900">₹{order.grandTotal}</span>
                  </div>
                </div>
                <StatusBadge status={order.overallStatus} />
              </div>

              <div className="divide-y divide-slate-100">
                {order.fulfillmentOrderIds.map((f) => {
                  const canCancel = ['ORDER_PLACED', 'SELLER_CONFIRMED', 'SHIPMENT_CREATED', 'AWB_ASSIGNED', 'LABEL_GENERATED', 'PACKED', 'PICKUP_SCHEDULED'].includes(
                    f.fulfillmentStatus
                  );
                  const canReturn = f.fulfillmentStatus === 'DELIVERED';

                  return (
                    <div key={f._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-indigo-700">
                            {f.fulfillmentNumber}
                          </span>
                          <span className="text-xs text-slate-500">• Seller: {f.sellerId?.shopName}</span>
                          <StatusBadge status={f.fulfillmentStatus} />
                        </div>
                        <div className="text-sm text-slate-800 font-medium">
                          {f.items.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                          <Truck className="w-3.5 h-3.5 text-slate-400" />
                          <span>{f.selectedCourier.courierName}</span>
                          <span>• Shipping: ₹{f.selectedCourier.shippingCharge}</span>
                          {f.shipmentId?.awbNumber && (
                            <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                              AWB: {f.shipmentId.awbNumber}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {f.shipmentId?._id && (
                          <Link
                            to={`/tracking/${f.shipmentId._id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold"
                          >
                            <span>Track Shipment</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                        {canCancel && (
                          <button
                            onClick={() => handleCancelFulfillment(order._id, f._id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                        {canReturn && (
                          <button
                            onClick={() => handleRequestReturn(order._id, f._id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Return</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

