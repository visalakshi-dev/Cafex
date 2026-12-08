"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  PlugZap,
  Users,
} from "lucide-react";
import type { CafeTable } from "@/lib/catalog";

const CafeDioramaScene = dynamic(
  () => import("@/components/three/CafeDioramaScene"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[410px] w-full sm:h-[470px] rounded-3xl border border-warm-border bg-surface-alt/55 animate-pulse" />
    ),
  }
);

interface CafeDioramaSectionProps {
  hasDioramaModel: boolean;
  tables: CafeTable[];
  refreshTrigger?: number;
  supabaseConfigured?: boolean;
}

const TIME_SLOTS = ["11:00", "13:00", "15:30", "17:00", "19:00", "20:30"];

const SAMPLE_BOOKED_BY_SLOT: Record<string, number[]> = {
  "11:00": [2],
  "13:00": [3, 5],
  "15:30": [1],
  "17:00": [2, 4],
  "19:00": [1, 3, 6],
  "20:30": [4],
};

function getTodayISTDateString(): string {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  return ist.toISOString().slice(0, 10);
}

export default function CafeDioramaSection({
  hasDioramaModel,
  tables,
  refreshTrigger = 0,
  supabaseConfigured = false,
}: CafeDioramaSectionProps) {
  const [date, setDate] = useState<string>(getTodayISTDateString);
  const [timeSlot, setTimeSlot] = useState("17:00");
  const [selectedTable, setSelectedTable] = useState<CafeTable | null>(
    tables[0] ?? null
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [guests, setGuests] = useState(2);

  const [liveBookedNumbers, setLiveBookedNumbers] = useState<number[] | null>(
    null
  );
  const [localPreviewBooked, setLocalPreviewBooked] = useState<
    Record<string, number[]>
  >(SAMPLE_BOOKED_BY_SLOT);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAvailability() {
      if (!supabaseConfigured) {
        setLiveBookedNumbers(null);
        return;
      }

      try {
        const res = await fetch(
          `/api/reservations?date=${encodeURIComponent(date)}&timeSlot=${encodeURIComponent(timeSlot)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          configured?: boolean;
          bookedTableNumbers?: number[];
        };
        if (active && json.configured) {
          setLiveBookedNumbers(json.bookedTableNumbers ?? []);
        }
      } catch {
        // Keep current view if transient network error occurs
      }
    }

    void loadAvailability();
    return () => {
      active = false;
    };
  }, [date, timeSlot, refreshTrigger, supabaseConfigured]);

  const bookedTableNumbers = useMemo(() => {
    if (supabaseConfigured && liveBookedNumbers !== null) {
      return liveBookedNumbers;
    }
    return localPreviewBooked[timeSlot] ?? [];
  }, [liveBookedNumbers, localPreviewBooked, supabaseConfigured, timeSlot]);

  const handleSelectTable = (table: CafeTable) => {
    setSelectedTable(table);
    setGuests((prev) => Math.min(prev, table.capacity));
    setConfirmationMsg(null);
    setErrorMsg(null);
  };

  const handleReserveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable || bookedTableNumbers.includes(selectedTable.tableNumber)) {
      return;
    }

    setErrorMsg(null);
    setConfirmationMsg(null);

    if (!supabaseConfigured) {
      setLocalPreviewBooked((prev) => ({
        ...prev,
        [timeSlot]: [...(prev[timeSlot] ?? []), selectedTable.tableNumber],
      }));
      setConfirmationMsg(
        `Preview hold: Table #${selectedTable.tableNumber} (${selectedTable.zoneLabel}) at ${timeSlot} on ${date}. Connect Supabase in .env.local for live DB persistence.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId: selectedTable.id,
          tableNumber: selectedTable.tableNumber,
          reservationDate: date,
          timeSlot,
          guests,
          customerName,
          customerPhone,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        table?: { tableNumber: number; zoneLabel: string };
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to complete reservation.");
        return;
      }

      setLiveBookedNumbers((prev) => [
        ...(prev ?? []),
        selectedTable.tableNumber,
      ]);
      setConfirmationMsg(
        `Confirmed: Table #${selectedTable.tableNumber} (${selectedTable.zoneLabel}) reserved for ${guests} guest${guests > 1 ? "s" : ""} at ${timeSlot} on ${date}.`
      );
      setCustomerName("");
      setCustomerPhone("");
    } catch {
      setErrorMsg("Network error while booking your table. Please retry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="cafe-diorama"
      className="border-b border-warm-border/70 bg-oat-cream py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="mb-10 max-w-2xl space-y-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brass-dark">
            Interactive Floorplan Diorama
          </span>
          <h2 className="font-editorial text-4xl sm:text-5xl text-espresso">
            Pick Your Sunlit Corner
          </h2>
          <p className="text-base text-muted-ink">
            Choose a date and time slot, then tap any available 3D seating pod—
            Window Bar, Oak Booth, or Garden Patio.
          </p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Left 3D Diorama */}
          <div className="lg:col-span-7 space-y-3">
            <CafeDioramaScene
              hasModel={hasDioramaModel}
              tables={tables}
              bookedTableNumbers={bookedTableNumbers}
              selectedTableNumber={selectedTable?.tableNumber ?? null}
              onSelectTable={handleSelectTable}
            />
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-ink px-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brass" /> Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-terracotta" /> Patio / Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#9B9189]" /> Occupied (Dimmed)
              </span>
            </div>
          </div>

          {/* Right Slot & Pod Booking Panel */}
          <form
            onSubmit={handleReserveSubmit}
            className="lg:col-span-5 rounded-3xl border border-warm-border bg-surface p-6 sm:p-7 shadow-sm space-y-5"
          >
            {/* Date & Time */}
            <div className="space-y-3">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-ink">
                <Calendar className="h-3.5 w-3.5 text-brass-dark" />
                <span>Date &amp; Time Slot (IST)</span>
              </label>
              <input
                type="date"
                value={date}
                min={getTodayISTDateString()}
                onChange={(e) => {
                  setDate(e.target.value);
                  setConfirmationMsg(null);
                  setErrorMsg(null);
                }}
                className="w-full rounded-xl border border-warm-border bg-oat-cream/60 px-3.5 py-2.5 text-sm font-medium text-espresso font-tabular"
              />
              <div className="grid grid-cols-3 gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      setTimeSlot(slot);
                      setConfirmationMsg(null);
                      setErrorMsg(null);
                    }}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-all font-tabular ${
                      timeSlot === slot
                        ? "border-espresso bg-espresso text-oat-cream"
                        : "border-warm-border bg-oat-cream/50 text-espresso hover:border-brass"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Table Card */}
            {selectedTable && (
              <div className="rounded-2xl border border-brass/40 bg-surface-alt/65 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-brass-dark">
                      {selectedTable.zoneLabel}
                    </p>
                    <p className="text-lg font-editorial text-espresso">
                      Table #{selectedTable.tableNumber}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-ink font-tabular">
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 border border-warm-border">
                      <Users className="h-3 w-3" /> {selectedTable.capacity}
                    </span>
                    {selectedTable.hasPowerOutlet && (
                      <span
                        title="Power Outlet Available"
                        className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 border border-warm-border text-brass-dark"
                      >
                        <PlugZap className="h-3 w-3" /> Plug
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Guest Details */}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-warm-border bg-oat-cream/40 px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted-ink/70"
                />
              </div>
              <input
                type="tel"
                required
                placeholder="Phone (+91)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="rounded-xl border border-warm-border bg-oat-cream/40 px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted-ink/70 font-tabular"
              />
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="rounded-xl border border-warm-border bg-oat-cream/40 px-3.5 py-2.5 text-sm text-espresso font-tabular"
              >
                {Array.from(
                  { length: selectedTable?.capacity ?? 4 },
                  (_, i) => i + 1
                ).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "Guest" : "Guests"}
                  </option>
                ))}
              </select>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-terracotta/40 bg-terracotta/10 p-3 text-xs font-medium text-terracotta">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {confirmationMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-sage/40 bg-sage/10 p-3 text-xs font-medium text-sage">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{confirmationMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={
                isSubmitting ||
                !selectedTable ||
                bookedTableNumbers.includes(selectedTable.tableNumber)
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3.5 text-sm font-semibold text-oat-cream transition-all hover:bg-brass-dark disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {selectedTable &&
                bookedTableNumbers.includes(selectedTable.tableNumber)
                  ? `Table #${selectedTable.tableNumber} Booked at ${timeSlot}`
                  : `Reserve Table #${selectedTable?.tableNumber ?? 1}`}
              </span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
