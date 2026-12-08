import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PackageCheck, Printer, Truck, CheckSquare, FileText, RefreshCw, Bike, XCircle } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { addToast } from '../../store/uiSlice';
import { useLogisticsConfig } from '../../hooks/useLogisticsConfig';

interface SellerFulfillment {
  _id: string;
  fulfillmentNumber: string;
  fulfillmentStatus: string;
  selectedLogisticsProvider?: 'shiprocket' | 'porter';
  packageReadyConfirmed: boolean;
  subtotal: number;
  parentOrderId: { orderNumber: string; paymentMethod: string };
  packageDetails: { weightKg: number; lengthCm: number; breadthCm: number; heightCm: number };
  selectedCourier: { courierName: string; shippingCharge: number };
  deliveryAddressSnapshot: { contactName: string; city: string; pincode: string };
  items: Array<{ title: string; quantity: number }>;
  shipmentId?: {
    _id: string;
    provider?: 'shiprocket' | 'porter';
    awbNumber?: string;
    providerBookingId?: string;
    driverInfo?: { name?: string; vehicleNumber?: string };
    shippingLabelUrl?: string;
    manifestUrl?: string;
    invoiceUrl?: string;
    pickupStatus: string;
    errorDetails?: { message: string; step: string };
  };
}

export function SellerOrdersPage() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { data: config } = useLogisticsConfig();

  const { data: fulfillments, isLoading } = useQuery({
    queryKey: ['seller-fulfillments'],
    queryFn: async () => {
      const res = await apiClient.get('/seller/fulfillments');
      return res.data.data.fulfillments as SellerFulfillment[];
    },
  });

  const runAction = async (url: string, body: Record<string, unknown>, successMsg: string) => {
    try {
      await apiClient.post(url, body);
      dispatch(addToast({ type: 'success', message: successMsg }));
      queryClient.invalidateQueries({ queryKey: ['seller-fulfillments'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  if (isLoading) return <div className="p-6 text-slate-500">Loading fulfillment orders...</div>;

  const apiBaseOrigin = (
    import.meta.env.VITE_API_BASE_URL || 'https://shiprocket-test-server.onrender.com/api/v1'
  ).replace('/api/v1', '');

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Incoming Fulfillment Orders</h1>

      {!fulfillments || fulfillments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          No orders assigned to your shop yet.
        </div>
      ) : (
        <div className="space-y-4">
          {fulfillments.map((f) => {
            const isPorter = f.selectedLogisticsProvider === 'porter';
            const writeAuthorized = isPorter
              ? config?.porterMode === 'live_write'
              : config?.shiprocketMode === 'live_write' || config?.mode === 'live_write';

            return (
              <div key={f._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        isPorter ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {isPorter ? <Bike className="w-3 h-3" /> : <Truck className="w-3 h-3" />}
                        {isPorter ? 'PORTER' : 'SHIPROCKET'}
                      </span>
                      <span className="font-bold text-slate-900">{f.fulfillmentNumber}</span>
                      <StatusBadge status={f.fulfillmentStatus} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Parent Order: {f.parentOrderId?.orderNumber} • To: {f.deliveryAddressSnapshot.contactName} ({f.deliveryAddressSnapshot.city} {f.deliveryAddressSnapshot.pincode})
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <span className="font-semibold text-slate-800 block">{f.selectedCourier.courierName}</span>
                    <span className="text-slate-500">
                      Parcel: {f.packageDetails.weightKg} kg •{' '}
                      {isPorter
                        ? `Booking: ${f.shipmentId?.providerBookingId || 'Not Dispatched'}`
                        : `AWB: ${f.shipmentId?.awbNumber || 'Pending'}`}
                    </span>
                  </div>
                </div>

                <div className="text-sm text-slate-700">
                  {f.items.map((i) => `${i.title} × ${i.quantity}`).join(', ')}
                </div>

                {isPorter && f.shipmentId?.driverInfo?.name && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    Rider: <strong>{f.shipmentId.driverInfo.name}</strong> ({f.shipmentId.driverInfo.vehicleNumber})
                  </div>
                )}

                {f.shipmentId?.errorDetails && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-2">
                    <span>
                      Step {f.shipmentId.errorDetails.step} failed: {f.shipmentId.errorDetails.message}
                    </span>
                    <button
                      onClick={() =>
                        runAction(`/seller/fulfillments/${f._id}/resume`, { writeAuthorized }, 'Step resumed')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white font-medium"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Resume
                    </button>
                  </div>
                )}

                {/* Capability-driven actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {isPorter ? (
                    <>
                      {f.fulfillmentStatus === 'ORDER_PLACED' && (
                        <>
                          <button
                            onClick={() => runAction(`/seller/fulfillments/${f._id}/accept`, {}, 'Porter order accepted')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span>Accept Order</span>
                          </button>
                          <button
                            onClick={() => runAction(`/seller/fulfillments/${f._id}/reject`, { reason: 'Out of stock / Store closed' }, 'Order rejected')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}
                      {f.fulfillmentStatus === 'SELLER_CONFIRMED' && (
                        <button
                          onClick={() => runAction(`/seller/fulfillments/${f._id}/preparing`, {}, 'Started preparing package')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Start Preparing</span>
                        </button>
                      )}
                      {(f.fulfillmentStatus === 'SELLER_CONFIRMED' || f.fulfillmentStatus === 'PACKAGE_PREPARING') && (
                        <button
                          onClick={() => runAction(`/seller/fulfillments/${f._id}/ready`, {}, 'Package marked ready for Porter')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Mark Package Ready</span>
                        </button>
                      )}
                      {f.fulfillmentStatus === 'PACKAGE_READY' && (
                        <button
                          onClick={() => runAction(`/seller/fulfillments/${f._id}/dispatch`, { writeAuthorized }, 'Porter booking created')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <Bike className="w-3.5 h-3.5" />
                          <span>Dispatch Porter Rider</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {f.fulfillmentStatus === 'ORDER_PLACED' && (
                        <button
                          onClick={() =>
                            runAction(
                              `/seller/fulfillments/${f._id}/confirm`,
                              { writeAuthorized },
                              'Order confirmed, AWB & Label generated'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>Confirm &amp; Generate AWB/Label</span>
                        </button>
                      )}
                      {!f.packageReadyConfirmed &&
                        ['AWB_ASSIGNED', 'LABEL_GENERATED', 'SHIPMENT_CREATED'].includes(f.fulfillmentStatus) &&
                        Boolean(f.shipmentId?.awbNumber) && (
                          <button
                            onClick={() =>
                              runAction(`/seller/fulfillments/${f._id}/ready`, {}, 'Package marked ready for pickup')
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>Mark Package Ready</span>
                          </button>
                        )}
                      {f.packageReadyConfirmed && f.fulfillmentStatus === 'PACKED' && (
                        <button
                          onClick={() =>
                            runAction(
                              `/seller/fulfillments/${f._id}/pickup`,
                              { writeAuthorized },
                              'Pickup scheduled & Manifest generated'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Schedule Pickup &amp; Manifest</span>
                        </button>
                      )}
                      {f.shipmentId?.shippingLabelUrl && (
                        <a
                          href={
                            f.shipmentId.shippingLabelUrl.startsWith('http')
                              ? f.shipmentId.shippingLabelUrl
                              : `${apiBaseOrigin}${f.shipmentId.shippingLabelUrl}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Label</span>
                        </a>
                      )}
                      {f.shipmentId?.manifestUrl && (
                        <a
                          href={
                            f.shipmentId.manifestUrl.startsWith('http')
                              ? f.shipmentId.manifestUrl
                              : `${apiBaseOrigin}${f.shipmentId.manifestUrl}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Manifest</span>
                        </a>
                      )}
                      {f.shipmentId?.invoiceUrl && (
                        <a
                          href={
                            f.shipmentId.invoiceUrl.startsWith('http')
                              ? f.shipmentId.invoiceUrl
                              : `${apiBaseOrigin}${f.shipmentId.invoiceUrl}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Invoice</span>
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
