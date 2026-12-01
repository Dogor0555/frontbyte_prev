"use client";

import { useEffect, useState } from "react";
import {
  FaBalanceScale,
  FaBox,
  FaCheck,
  FaExchangeAlt,
  FaGasPump,
  FaHistory,
  FaMinus,
  FaPlus,
  FaSyncAlt,
  FaUndo,
  FaWallet,
} from "react-icons/fa";
import { API_BASE_URL } from "@/lib/api";
import { addToast } from "../../components/Toast";
import Footer from "../../components/footer";
import Navbar from "../../components/navbar";
import Sidebar from "../../components/sidebar";

const api = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}/gas/inventario${path}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "No se pudo completar la operación");
  return data;
};

const todayInElSalvador = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/El_Salvador",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const currency = (value) =>
  new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(Number(value || 0));
const presentation = (value) => (value === "35_LB" ? "35 lb" : "25 lb");

function StateBadge({ value }) {
  const style = {
    PENDIENTE_INICIO: "bg-blue-100 text-blue-800",
    ABIERTO: "bg-emerald-100 text-emerald-800",
    CERRADO: "bg-slate-200 text-slate-700",
    PENDIENTE: "bg-blue-100 text-blue-800",
    PARCIAL: "bg-blue-100 text-blue-800",
    DEVUELTO: "bg-emerald-100 text-emerald-800",
    COBRADO: "bg-violet-100 text-violet-800",
  }[value] || "bg-slate-100 text-slate-700";
  return <span className={`rounded-full px-3 py-1 text-xs font-black ${style}`}>{String(value).replaceAll("_", " ")}</span>;
}

function StockCard({ title, full, empty, warning = false }) {
  return (
    <div className={`rounded-3xl border p-5 ${warning ? "border-rose-300 bg-rose-50" : "border-blue-100 bg-white"}`}>
      <p className="text-sm font-black uppercase tracking-wider text-blue-950">{title}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-blue-950 p-4 text-white">
          <p className="text-xs uppercase text-blue-200">Llenos</p>
          <p className="text-3xl font-black tabular-nums">{full}</p>
        </div>
        <div className="rounded-2xl bg-gray-100 p-4 text-gray-800">
          <p className="text-xs uppercase text-gray-500">Vacíos</p>
          <p className="text-3xl font-black tabular-nums">{empty}</p>
        </div>
      </div>
    </div>
  );
}

function CountFields({ values, onChange, prefix }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {[
        ["llenos_35", "35 lb llenos"],
        ["vacios_35", "35 lb vacíos"],
        ["llenos_25", "25 lb llenos"],
        ["vacios_25", "25 lb vacíos"],
      ].map(([field, label]) => (
        <label key={field} className="text-xs font-bold text-slate-600">
          {label}
          <input
            type="number"
            min="0"
            step="1"
            value={values[`${prefix}_${field}`] ?? ""}
            onChange={(event) => onChange(`${prefix}_${field}`, event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 text-base text-slate-900 outline-none focus:border-blue-500"
          />
        </label>
      ))}
    </div>
  );
}

function OpeningPanel({ day, onSaved }) {
  const [values, setValues] = useState({
    inicio_llenos_35: day.inicio_llenos_35,
    inicio_vacios_35: day.inicio_vacios_35,
    inicio_llenos_25: day.inicio_llenos_25,
    inicio_vacios_25: day.inicio_vacios_25,
  });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      await api(`/dia/${day.id}/confirmar-inicio`, { method: "POST", body: JSON.stringify(values) });
      addToast("Inventario inicial confirmado", "success");
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-4 shadow-md sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 p-3 text-white shadow-md"><FaBox /></span>
        <div><h2 className="text-lg font-bold text-gray-800">Confirmar inventario inicial</h2><p className="text-sm text-gray-600">Las cantidades se heredaron del último cierre. Verifique el conteo físico antes de comenzar.</p></div>
      </div>
      <CountFields values={values} onChange={(field, value) => setValues((previous) => ({ ...previous, [field]: value }))} prefix="inicio" />
      <button disabled={saving} onClick={save} className="mt-4 w-full rounded-lg bg-blue-600 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 sm:w-auto">{saving ? "Confirmando..." : "Confirmar apertura"}</button>
    </section>
  );
}

function MovementForms({ day, onSaved }) {
  const [filling, setFilling] = useState({ presentacion: "35_LB", cantidad: "", costo: "", observacion: "" });
  const [adjustment, setAdjustment] = useState({ presentacion: "35_LB", llenos_delta: "0", vacios_delta: "0", observacion: "" });
  const saveFilling = async (event) => {
    event.preventDefault();
    try {
      await api(`/dia/${day.id}/llenados`, { method: "POST", body: JSON.stringify(filling) });
      addToast("Llenado registrado", "success");
      setFilling({ presentacion: "35_LB", cantidad: "", costo: "", observacion: "" });
      await onSaved();
    } catch (error) { addToast(error.message, "error"); }
  };
  const saveAdjustment = async (event) => {
    event.preventDefault();
    try {
      await api(`/dia/${day.id}/ajustes`, { method: "POST", body: JSON.stringify(adjustment) });
      addToast("Ajuste registrado", "success");
      setAdjustment({ presentacion: "35_LB", llenos_delta: "0", vacios_delta: "0", observacion: "" });
      await onSaved();
    } catch (error) { addToast(error.message, "error"); }
  };
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form onSubmit={saveFilling} className="rounded-3xl border bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-black text-slate-900"><FaGasPump className="text-blue-700" /> Llenado en planta</h2>
        <p className="mt-1 text-sm text-slate-500">Convierte cilindros vacíos en llenos y registra su costo.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <select value={filling.presentacion} onChange={(event) => setFilling((previous) => ({ ...previous, presentacion: event.target.value }))} className="rounded-xl border px-3 py-3"><option value="35_LB">35 lb</option><option value="25_LB">25 lb</option></select>
          <input type="number" min="1" step="1" value={filling.cantidad} onChange={(event) => setFilling((previous) => ({ ...previous, cantidad: event.target.value }))} placeholder="Cantidad" className="rounded-xl border px-3 py-3" />
          <input type="number" min="0" step="0.01" value={filling.costo} onChange={(event) => setFilling((previous) => ({ ...previous, costo: event.target.value }))} placeholder="Costo total" className="rounded-xl border px-3 py-3" />
          <input value={filling.observacion} onChange={(event) => setFilling((previous) => ({ ...previous, observacion: event.target.value }))} placeholder="Observación" className="rounded-xl border px-3 py-3" />
        </div>
        <button className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition-colors hover:bg-blue-700">Registrar llenado</button>
      </form>
      <form onSubmit={saveAdjustment} className="rounded-3xl border bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-black text-slate-900"><FaBalanceScale className="text-blue-600" /> Ajuste autorizado</h2>
        <p className="mt-1 text-sm text-slate-500">Use valores positivos para entradas y negativos para salidas.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <select value={adjustment.presentacion} onChange={(event) => setAdjustment((previous) => ({ ...previous, presentacion: event.target.value }))} className="rounded-xl border px-3 py-3"><option value="35_LB">35 lb</option><option value="25_LB">25 lb</option></select>
          <input type="number" step="1" value={adjustment.llenos_delta} onChange={(event) => setAdjustment((previous) => ({ ...previous, llenos_delta: event.target.value }))} placeholder="Cambio llenos" className="rounded-xl border px-3 py-3" />
          <input type="number" step="1" value={adjustment.vacios_delta} onChange={(event) => setAdjustment((previous) => ({ ...previous, vacios_delta: event.target.value }))} placeholder="Cambio vacíos" className="rounded-xl border px-3 py-3" />
          <input required value={adjustment.observacion} onChange={(event) => setAdjustment((previous) => ({ ...previous, observacion: event.target.value }))} placeholder="Justificación obligatoria" className="rounded-xl border px-3 py-3" />
        </div>
        <button className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition-colors hover:bg-blue-700">Registrar ajuste</button>
      </form>
    </div>
  );
}

function ClosePanel({ day, onSaved }) {
  const [values, setValues] = useState({
    fin_llenos_35: day.esperado.llenos_35,
    fin_vacios_35: day.esperado.vacios_35,
    fin_llenos_25: day.esperado.llenos_25,
    fin_vacios_25: day.esperado.vacios_25,
    nota_cierre: "",
  });
  const close = async () => {
    if (!window.confirm("El cierre quedará bloqueado y alimentará el inventario del día siguiente.")) return;
    try {
      await api(`/dia/${day.id}/cerrar`, { method: "POST", body: JSON.stringify(values) });
      addToast("Inventario cerrado", "success");
      await onSaved();
    } catch (error) { addToast(error.message, "error"); }
  };
  return (
    <section className="rounded-2xl bg-blue-600 p-4 text-white shadow-md sm:p-5">
      <div className="flex min-w-0 items-start gap-3"><span className="rounded-lg bg-white/15 p-3 text-white"><FaCheck /></span><div className="min-w-0"><h2 className="text-xl font-bold">Conteo físico final</h2><p className="text-sm text-blue-100">Cierre disponible cuando todos los vendedores tengan su corte cerrado.</p></div></div>
      <div className="mt-5"><CountFields values={values} onChange={(field, value) => setValues((previous) => ({ ...previous, [field]: value }))} prefix="fin" /></div>
      <textarea value={values.nota_cierre} onChange={(event) => setValues((previous) => ({ ...previous, nota_cierre: event.target.value }))} placeholder="Justificación si existe alguna diferencia" rows="2" className="mt-3 w-full rounded-xl border-0 px-3 py-3 text-slate-900" />
      <button onClick={close} className="mt-3 w-full rounded-lg bg-white px-5 py-3 font-bold text-blue-700 transition-colors hover:bg-blue-50">Conciliar y cerrar inventario</button>
    </section>
  );
}

function LoansPanel({ loans, onSaved }) {
  const returnLoan = async (loan) => {
    const quantity = window.prompt(`Cantidad devuelta (pendientes: ${loan.cantidad_pendiente}):`, loan.cantidad_pendiente);
    if (!quantity) return;
    try { await api(`/prestamos/${loan.id}/devolver`, { method: "POST", body: JSON.stringify({ cantidad: Number(quantity) }) }); addToast("Devolución registrada", "success"); await onSaved(); }
    catch (error) { addToast(error.message, "error"); }
  };
  const chargeLoan = async (loan) => {
    const quantity = window.prompt(`Cantidad a cobrar (pendientes: ${loan.cantidad_pendiente}):`, loan.cantidad_pendiente);
    if (!quantity) return;
    const amount = window.prompt("Monto total cobrado:", "0");
    if (amount == null) return;
    try { await api(`/prestamos/${loan.id}/cobrar`, { method: "POST", body: JSON.stringify({ cantidad: Number(quantity), monto: Number(amount) }) }); addToast("Cobro registrado", "success"); await onSaved(); }
    catch (error) { addToast(error.message, "error"); }
  };
  return (
    <section className="rounded-3xl border bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3"><span className="rounded-xl bg-violet-100 p-3 text-violet-700"><FaUndo /></span><div><h2 className="text-lg font-black">Cilindros prestados</h2><p className="text-sm text-slate-500">Seguimiento hasta devolución o cobro.</p></div></div>
      <div className="grid gap-3 md:grid-cols-2">
        {loans.map((loan) => <div key={loan.id} className="rounded-2xl border p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-black">{loan.cliente_nombre}</p><p className="text-xs text-slate-500">{loan.cliente_telefono || "Sin teléfono"} · {presentation(loan.presentacion)}</p></div><StateBadge value={loan.estado} /></div><p className="mt-3 text-2xl font-black text-blue-950">{loan.cantidad_pendiente} <span className="text-sm font-semibold text-slate-500">pendientes</span></p><p className="mt-1 text-sm font-semibold text-slate-600">Abonado: {currency(loan.monto_abonado)} · Saldo: {currency(loan.saldo)}</p><div className="mt-3 flex gap-2"><button onClick={() => returnLoan(loan)} className="flex-1 rounded-xl bg-emerald-100 px-3 py-2 text-sm font-black text-emerald-800">Devolver</button><button onClick={() => chargeLoan(loan)} className="flex-1 rounded-xl bg-violet-100 px-3 py-2 text-sm font-black text-violet-800">Cobrar</button></div></div>)}
        {!loans.length && <p className="text-sm text-slate-500">No hay cilindros pendientes.</p>}
      </div>
    </section>
  );
}

function MovementsPanel({ movements }) {
  const icons = { VENTA: <FaMinus />, ANULACION_VENTA: <FaUndo />, LLENADO: <FaGasPump />, AJUSTE: <FaBalanceScale />, DEVOLUCION_PRESTAMO: <FaExchangeAlt /> };
  return (
    <section className="rounded-3xl border bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-black"><FaHistory className="text-blue-700" /> Movimientos del día</h2>
      <div className="max-h-[32rem] space-y-2 overflow-auto">
        {movements.map((movement) => <div key={movement.id} className="flex items-center gap-3 rounded-2xl border p-3"><span className="rounded-xl bg-slate-100 p-3 text-blue-800">{icons[movement.tipo] || <FaExchangeAlt />}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-black">{movement.tipo.replaceAll("_", " ")}</p><span className="text-xs font-bold text-slate-500">{presentation(movement.presentacion)}</span></div><p className="truncate text-xs text-slate-500">{movement.observacion}</p></div><div className="text-right text-xs font-bold"><p className={Number(movement.llenos_delta) >= 0 ? "text-emerald-700" : "text-rose-600"}>L {Number(movement.llenos_delta) > 0 ? "+" : ""}{movement.llenos_delta}</p><p className={Number(movement.vacios_delta) >= 0 ? "text-emerald-700" : "text-rose-600"}>V {Number(movement.vacios_delta) > 0 ? "+" : ""}{movement.vacios_delta}</p>{Number(movement.costo) > 0 && <p className="text-slate-500">{currency(movement.costo)}</p>}</div></div>)}
        {!movements.length && <p className="text-sm text-slate-500">Todavía no existen movimientos.</p>}
      </div>
    </section>
  );
}

export default function InventoryControl({ user, hasHaciendaToken, haciendaStatus }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [date, setDate] = useState(todayInElSalvador());
  const [day, setDay] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    setLoading(true);
    try {
      const [dayData, loanData] = await Promise.all([api(`/dia?fecha=${date}`), api("/prestamos")]);
      setDay(dayData);
      setLoans(loanData);
    } catch (error) { addToast(error.message, "error"); }
    finally { setLoading(false); }
  };
  // Reload inventory whenever its selected business date changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [date]);
  const hasNegativeExpected = day && Object.values(day.esperado || {}).some((value) => Number(value) < 0);
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 text-gray-800">
      <Sidebar sidebarOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur"><Navbar user={user} hasHaciendaToken={hasHaciendaToken} haciendaStatus={haciendaStatus} onToggleSidebar={() => setSidebarOpen((open) => !open)} sidebarOpen={sidebarOpen} /></div>
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl space-y-5 p-4 md:p-6">
            <section className="rounded-2xl bg-blue-600 p-4 text-white shadow-md sm:p-6 md:flex md:items-end md:justify-between"><div className="min-w-0"><p className="font-semibold text-blue-100">Inventario general por sucursal</p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">Control de cilindros</h1><div className="mt-3">{day && <StateBadge value={day.estado} />}</div></div><div className="mt-4 flex min-w-0 items-end gap-2 md:mt-0"><label className="min-w-0 flex-1 text-sm font-semibold sm:flex-none">Fecha<input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 block w-full max-w-full rounded-lg border-0 px-3 py-3 text-gray-900 sm:w-auto" /></label><button onClick={load} aria-label="Actualizar inventario" className="shrink-0 rounded-lg bg-white/15 p-3 text-white hover:bg-white/25"><FaSyncAlt /></button></div></section>
            {loading || !day ? <div className="p-12 text-center text-slate-500">Cargando inventario...</div> : <>
              {day.estado === "PENDIENTE_INICIO" && <OpeningPanel key={day.id} day={day} onSaved={load} />}
              <div className="grid gap-4 md:grid-cols-2"><StockCard title="Existencia esperada 35 lb" full={day.esperado.llenos_35} empty={day.esperado.vacios_35} warning={day.esperado.llenos_35 < 0 || day.esperado.vacios_35 < 0} /><StockCard title="Existencia esperada 25 lb" full={day.esperado.llenos_25} empty={day.esperado.vacios_25} warning={day.esperado.llenos_25 < 0 || day.esperado.vacios_25 < 0} /></div>
              {hasNegativeExpected && <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 font-bold text-rose-800">El inventario esperado contiene cantidades negativas. Revise el inventario inicial o registre el movimiento faltante.</div>}
              {day.estado === "ABIERTO" && <MovementForms day={day} onSaved={load} />}
              <div className="grid gap-5 xl:grid-cols-[1fr_1.1fr]"><MovementsPanel movements={day.movimientos || []} />{day.estado === "ABIERTO" ? <ClosePanel key={`close-${day.id}-${day.updated_at}`} day={day} onSaved={load} /> : <section className="rounded-3xl border bg-white p-5"><h2 className="text-lg font-black">Resultado del cierre</h2><div className="mt-4 grid grid-cols-2 gap-3 text-sm"><p>35 lb llenos: <b>{day.diferencia_llenos_35 > 0 ? "+" : ""}{day.diferencia_llenos_35}</b></p><p>35 lb vacíos: <b>{day.diferencia_vacios_35 > 0 ? "+" : ""}{day.diferencia_vacios_35}</b></p><p>25 lb llenos: <b>{day.diferencia_llenos_25 > 0 ? "+" : ""}{day.diferencia_llenos_25}</b></p><p>25 lb vacíos: <b>{day.diferencia_vacios_25 > 0 ? "+" : ""}{day.diferencia_vacios_25}</b></p></div>{day.nota_cierre && <p className="mt-4 rounded-xl bg-slate-100 p-3 text-sm">{day.nota_cierre}</p>}</section>}</div>
              <LoansPanel loans={loans} onSaved={load} />
            </>}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}
