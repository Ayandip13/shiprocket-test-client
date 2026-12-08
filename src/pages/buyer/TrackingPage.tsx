import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw, CheckCircle2, Circle, Truck, MapPin, Bike, UserCheck } from 'lucide-react';
import { apiClient } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

const SHIPROCKET_MILESTONES = [
  { key: 'ORDER_PLACED', label: 'Order Placed' },
  { key: 'SELLER_CONFIRMED', label: 'Seller Confirmed' },
  { key: 'SHIPMENT_CREATED', label: 'Shipment Created' },
  { key: 'AWB_ASSIGNED', label: 'AWB Assigned' },
  { key: 'PICKUP_SCHEDULED', label: 'Pickup Scheduled' },
  { key: 'PICKED_UP', label: 'Picked Up' },
  { key: 'IN_TRANSIT', label: 'In Transit' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

const PORTER_MILESTONES = [
  { key: 'ORDER_PLACED', label: 'Order Placed' },
  { key: 'SELLER_CONFIRMED', label: 'Seller Accepted' },
  { key: 'PACKAGE_PREPARING', label: 'Preparing Book' },
  { key: 'PACKAGE_READY', label: 'Package Ready' },
  { key: 'BOOKING_CREATED', label: 'Porter Booking Created' },
  { key: 'DRIVER_ASSIGNED', label: 'Driver Assigned' },
  { key: 'DRIVER_ARRIVED_AT_PICKUP', label: 'Driver at Seller Store' },
  { key: 'PICKED_UP', label: 'Picked Up' },
  { key: 'IN_TRANSIT', label: 'On the Way' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export function TrackingPage() {
  const { shipmentId } = useParams<{ shipmentId: string }>();

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['tracking', shipmentId],
    queryFn: async () => {
      const res = await apiClient.get(`/logistics/shipments/${shipmentId}/tracking`);
      return res.data.data as {
        shipment: {
          _id: string;
          provider?: 'shiprocket' | 'porter';
          logisticsProvider: string;
          externalOrderReference: string;
          providerBookingId?: string;
          vehicleType?: string;
          driverAssignmentStatus?: string;
          driverInfo?: { name?: string; phone?: string; vehicleNumber?: string };
          courierName?: string;
          expectedCourierName?: string;
          awbNumber?: string;
          normalizedStatus: string;
          estimatedDeliveryDate?: string;
          estimatedDeliveryAt?: string;
          lastSyncedAt?: string;
          isSimulated: boolean;
          sellerId?: { shopName: string };
        };
        events: Array<{
          _id: string;
          eventStatus: string;
          eventDescription: string;
          location: string;
          eventTimestamp: string;
          eventSource: string;
        }>;
      };
    },
  });

  const handleRefresh = async () => {
    await apiClient.get(`/logistics/shipments/${shipmentId}/tracking?refresh=true`);
    refetch();
  };

  if (isLoading) {
    return <div className="max-w-4xl mx-auto p-8 text-slate-500">Loading tracking details...</div>;
  }

  if (!data?.shipment) {
    return <div className="max-w-4xl mx-auto p-8 text-slate-600">Shipment not found.</div>;
  }

  const { shipment, events } = data;
  const isPorter = shipment.provider === 'porter' || shipment.logisticsProvider === 'porter';
  const milestones = isPorter ? PORTER_MILESTONES : SHIPROCKET_MILESTONES;
  const eventMap = new Map(events.map((e) => [e.eventStatus, e]));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-6">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to My Orders</span>
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isPorter ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'
              }`}>
                {isPorter ? <Bike className="w-3.5 h-3.5" /> : <Truck className="w-3.5 h-3.5" />}
                {isPorter ? 'PORTER HYPERLOCAL' : 'SHIPROCKET COURIER'}
              </span>
              <h1 className="text-xl font-bold text-slate-900">{shipment.externalOrderReference}</h1>
              <StatusBadge status={shipment.normalizedStatus} />
              {shipment.isSimulated && (
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-semibold">
                  SIMULATED
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Seller: {shipment.sellerId?.shopName || 'Bookmart Seller'} •{' '}
              {isPorter
                ? `Vehicle: ${shipment.vehicleType || 'TWO_WHEELER'}`
                : `Courier: ${shipment.courierName || shipment.expectedCourierName || 'Standard'}`}
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh Tracking</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 text-xs">
          <div>
            <span className="text-slate-500 block">{isPorter ? 'Porter Booking ID' : 'AWB Number'}</span>
            <span className="font-mono font-semibold text-sm text-slate-900">
              {isPorter ? shipment.providerBookingId || 'Pending' : shipment.awbNumber || 'Pending AWB'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Estimated Delivery</span>
            <span className="font-semibold text-sm text-slate-900">
              {isPorter && shipment.estimatedDeliveryAt
                ? new Date(shipment.estimatedDeliveryAt).toLocaleString()
                : shipment.estimatedDeliveryDate || 'Unavailable'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Last Updated</span>
            <span className="font-semibold text-sm text-slate-900">
              {shipment.lastSyncedAt ? new Date(shipment.lastSyncedAt).toLocaleString() : '—'}
            </span>
          </div>
        </div>

        {isPorter && shipment.driverInfo?.name && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center gap-3">
            <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <div>
              <span className="font-semibold text-emerald-900">Driver Assigned: {shipment.driverInfo.name}</span>
              {shipment.driverInfo.vehicleNumber && (
                <span className="text-emerald-700 ml-2">({shipment.driverInfo.vehicleNumber})</span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
            {isPorter ? <Bike className="w-4 h-4 text-emerald-600" /> : <Truck className="w-4 h-4 text-indigo-600" />}
            <span>Delivery Milestones</span>
          </h2>
          <div className="space-y-4">
            {milestones.map((m) => {
              const ev = eventMap.get(m.key);
              const reached = Boolean(ev) || shipment.normalizedStatus === m.key;
              return (
                <div key={m.key} className="flex items-start gap-3">
                  {reached ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${reached ? 'text-slate-900' : 'text-slate-400'}`}>
                      {m.label}
                    </p>
                    {ev && (
                      <p className="text-xs text-slate-500">
                        {new Date(ev.eventTimestamp).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-600" />
            <span>Provider Event Log</span>
          </h2>
          {events.length === 0 ? (
            <p className="text-xs text-slate-500">No tracking events recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {[...events].reverse().map((ev) => (
                <div key={ev._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <StatusBadge status={ev.eventStatus} />
                    <span className="text-slate-400">
                      {new Date(ev.eventTimestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-800 font-medium">{ev.eventDescription}</p>
                  {ev.location && <p className="text-slate-500 mt-0.5">Location: {ev.location}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
