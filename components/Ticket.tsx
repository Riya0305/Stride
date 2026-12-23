import { seatFor } from "@/lib/invite";

export function Ticket({ from, to, major }: { from: string; to?: string; major?: string }) {
  const date = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase();
  return (
    <div className="ticket">
      <div className="ticket-main">
        <div className="spread">
          <span className="label">Stride presents</span>
          <span className="label">No. {seatFor(from + (to ?? "")).padStart(4, "0")}</span>
        </div>
        <div>
          <div className="label" style={{ marginBottom: 8 }}>
            {to ? `For ${to}` : "Admit one"}
          </div>
          <h2>{from} wants you on the leaderboard.</h2>
          {major && (
            <div style={{ marginTop: 8, opacity: 0.7, fontSize: 14 }}>
              Starring {from}, {major} major
            </div>
          )}
        </div>
        <div className="ticket-meta">
          <div>
            <span>Date</span>
            <b>{date}</b>
          </div>
          <div>
            <span>Seat</span>
            <b>{seatFor(to ?? from)}</b>
          </div>
          <div>
            <span>Showing</span>
            <b>Daily</b>
          </div>
        </div>
      </div>
      <div className="ticket-stub">
        <div className="admit">ADMIT ONE</div>
        <div className="barcode" />
      </div>
    </div>
  );
}
