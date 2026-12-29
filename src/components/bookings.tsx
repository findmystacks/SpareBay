import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { bookingAction, dashboard } from "@/lib/sparebay.functions";
import { canCancel, money } from "@/lib/sparebay";
import { Badge, ErrorText } from "./shared";
type Booking = Awaited<ReturnType<typeof dashboard>>["bookings"][number];
export function BookingCard({ booking: b, owner = false }: { booking: Booking; owner?: boolean }) {
  const [reason, setReason] = useState("");
  const qc = useQueryClient();
  const call = useServerFn(bookingAction);
  const mutation = useMutation({
    mutationFn: call,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sparebay"] }),
  });
  function act(
    action: "approve" | "reject" | "cancel" | "collect" | "paid" | "unpaid" | "refunded",
  ) {
    mutation.mutate({ data: { id: b.id, action, reason } });
  }
  return (
    <div className="panel booking-card">
      <div className="row">
        <div>
          <h3>{b.listings?.store_name ?? "Storage space"}</h3>
          <p className="muted">
            {b.listings?.neighbourhood} · Ref {b.id.slice(0, 8)}
          </p>
        </div>
        <Badge>{b.status}</Badge>
      </div>
      <p className="booking-details">
        {b.units} units · {b.start_date} → {b.end_date}
        <br />
        <b>{money(b.total_price)}</b> total · Payment: {b.payment_status}
        {b.is_demo ? " · Demo booking" : ""}
        {b.notes && (
          <>
            <br />
            Notes: {b.notes}
          </>
        )}
        {b.rejection_reason && (
          <>
            <br />
            Reason: {b.rejection_reason}
          </>
        )}
        {b.collected_at && (
          <>
            <br />
            Goods collected
          </>
        )}
      </p>
      <div className="booking-actions">
        {owner ? (
          <>
            {b.status === "requested" && (
              <>
                <button
                  className="btn"
                  disabled={mutation.isPending}
                  onClick={() => act("approve")}
                >
                  Approve
                </button>
                <input
                  aria-label={`Rejection reason for ${b.id.slice(0, 8)}`}
                  maxLength={500}
                  minLength={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for rejection"
                />
                <button
                  className="btn outline"
                  disabled={mutation.isPending || reason.trim().length < 3}
                  onClick={() => act("reject")}
                >
                  Reject
                </button>
              </>
            )}
            {["active", "completed"].includes(b.status) && !b.collected_at && (
              <button className="btn" disabled={mutation.isPending} onClick={() => act("collect")}>
                Mark goods collected
              </button>
            )}
            <label style={{ margin: 0 }}>
              Payment status
              <select
                value={b.payment_status}
                disabled={mutation.isPending}
                onChange={(e) => act(e.target.value as "paid" | "unpaid" | "refunded")}
              >
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
            </label>
          </>
        ) : (
          canCancel(b.status, b.start_date) && (
            <button
              className="btn outline"
              disabled={mutation.isPending}
              onClick={() => act("cancel")}
            >
              Cancel booking
            </button>
          )
        )}
      </div>
      <ErrorText error={mutation.error} />
    </div>
  );
}
