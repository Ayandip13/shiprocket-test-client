interface StatusBadgeProps {
  status: string;
}

const STATUS_STYLES: Record<string, string> = {
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  RETURN_COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PICKED_UP: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  IN_TRANSIT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  OUT_FOR_DELIVERY: 'bg-blue-50 text-blue-700 border-blue-200',
  AWB_ASSIGNED: 'bg-sky-50 text-sky-700 border-sky-200',
  LABEL_GENERATED: 'bg-sky-50 text-sky-700 border-sky-200',
  PACKED: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  PICKUP_SCHEDULED: 'bg-teal-50 text-teal-700 border-teal-200',
  ORDER_PLACED: 'bg-amber-50 text-amber-700 border-amber-200',
  SELLER_CONFIRMED: 'bg-amber-50 text-amber-700 border-amber-200',
  SHIPMENT_CREATED: 'bg-amber-50 text-amber-700 border-amber-200',
  PICKUP_REQUESTED: 'bg-amber-50 text-amber-700 border-amber-200',
  PACKAGE_PREPARING: 'bg-amber-50 text-amber-700 border-amber-200',
  PACKAGE_READY: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  BOOKING_CREATED: 'bg-sky-50 text-sky-700 border-sky-200',
  DRIVER_ASSIGNED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  DRIVER_EN_ROUTE_TO_PICKUP: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  DRIVER_ARRIVED_AT_PICKUP: 'bg-blue-50 text-blue-700 border-blue-200',
  BOOKING_FAILED: 'bg-red-50 text-red-700 border-red-200',
  DRIVER_UNAVAILABLE: 'bg-orange-50 text-orange-700 border-orange-200',
  QUOTE_EXPIRED: 'bg-amber-50 text-amber-700 border-amber-200',
  DELIVERY_FAILED: 'bg-red-50 text-red-700 border-red-200',
  NDR: 'bg-red-50 text-red-700 border-red-200',
  RTO_INITIATED: 'bg-orange-50 text-orange-700 border-orange-200',
  RTO_DELIVERED: 'bg-orange-50 text-orange-700 border-orange-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  ACTION_REQUIRED: 'bg-red-50 text-red-700 border-red-200',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

