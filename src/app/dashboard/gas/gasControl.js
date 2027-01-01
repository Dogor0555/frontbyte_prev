"use client";

import { useEffect, useState } from "react";
import ExcelJS from "exceljs";
import {
  FaCheck,
  FaClipboardCheck,
  FaEdit,
  FaFileExcel,
  FaGasPump,
  FaHandHoldingUsd,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaPlus,
  FaReceipt,
  FaSyncAlt,
  FaTimes,
  FaTrash,
  FaUser,
} from "react-icons/fa";
import { API_BASE_URL } from "@/lib/api";
import { addToast } from "../components/Toast";
import Footer from "../components/footer";
import Navbar from "../components/navbar";
import Sidebar from "../components/sidebar";

const emptySale = {
  cliente_nombre: "",
  cliente_telefono: "",
  cliente_ubicacion: "",
  cliente_maps_url: "",
  cliente_latitud: "",
  cliente_longitud: "",
  idcliente: "",
  cliente_rapido_id: "",
  guardar_cliente: true,
  tipo_venta: "NORMAL",
  efectivo_recibido: "",
  monto_subsidio: "0",
  referencia_subsidio: "",
  monto_credito: "0",
  observacion: "",
  detalles: {},
};

const currency = (value) =>
  new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(Number(value || 0));

const formatPresentation = (value) => (value === "35_LB" ? "35 lb" : "25 lb");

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

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat("es-SV", { dateStyle: "medium" }).format(new Date(`${value}T12:00:00`)) : "";

const buildLocationLinks = ({ maps_url, latitud, longitud, direccion, nombre }) => {
  const latitude = String(latitud ?? "").trim();
  const longitude = String(longitud ?? "").trim();
  const hasCoordinates = latitude !== "" && longitude !== "";
  const address = String(direccion || "").trim();
  const label = address || String(nombre || "").trim();
  const google = maps_url
    || (hasCoordinates
      ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
      : label
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label)}`
        : "");
  const waze = hasCoordinates
    ? `https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes`
    : address
      ? `https://waze.com/ul?q=${encodeURIComponent(address)}`
      : "";
  return { google, waze };
};

const api = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}/gas${path}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "No se pudo completar la operación");
  return data;
};

const downloadJourneyExcel = async (journey) => {
  try {
    const response = await fetch(`${API_BASE_URL}/gas/reportes/jornadas/${journey.id}/excel`, {
      credentials: "include",
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || "No se pudo generar el Excel");
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `corte_${journey.fecha}_${journey.vendedor?.nombre || "vendedor"}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    addToast(error.message, "error");
  }
};

const downloadSalesReportExcel = async (report, filters) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Byte Fusion Facturador";
  workbook.created = new Date();
  const columns = [
    { header: "Fecha", key: "fecha", width: 16 },
    { header: "Cliente", key: "cliente", width: 34 },
    { header: "Teléfono", key: "telefono", width: 18 },
    { header: "Dirección / ubicación", key: "ubicacion", width: 42 },
    { header: "Productos vendidos", key: "productos", width: 54 },
    { header: "Tipo de venta", key: "tipo", width: 18 },
    { header: "Total", key: "total", width: 16 },
    { header: "Efectivo pagado", key: "efectivo", width: 18 },
    { header: "Subsidio", key: "subsidio", width: 16 },
    { header: "Crédito", key: "credito", width: 16 },
    { header: "Vendedor", key: "vendedor", width: 30 },
  ];

  const addReportSheet = (name, title, sales, summary) => {
    const sheet = workbook.addWorksheet(name);
    sheet.columns = columns;
    sheet.mergeCells("A1:K1");
    sheet.getCell("A1").value = title;
    sheet.getCell("A1").font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
    sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2563EB" } };
    sheet.getCell("A1").alignment = { vertical: "middle" };
    sheet.getRow(1).height = 28;
    sheet.mergeCells("A2:K2");
    sheet.getCell("A2").value = `Período: ${filters.fechaInicio} al ${filters.fechaFin}`;
    sheet.getCell("A2").font = { italic: true, color: { argb: "FF4B5563" } };
    sheet.getRow(4).values = columns.map((column) => column.header);
    sheet.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D4ED8" } };
    sheet.getRow(4).alignment = { vertical: "middle", wrapText: true };
    sales.forEach((sale) => sheet.addRow({
      fecha: sale.fecha,
      cliente: sale.cliente_nombre,
      telefono: sale.cliente_telefono || "",
      ubicacion: sale.cliente_ubicacion || "",
      productos: saleProducts(sale),
      tipo: sale.tipo_venta,
      total: Number(sale.total_venta || 0),
      efectivo: Number(sale.efectivo_recibido || 0),
      subsidio: Number(sale.monto_subsidio || 0),
      credito: Number(sale.monto_credito || 0),
      vendedor: sale.vendedor?.nombre || "",
    }));
    if (sales.length) {
      for (let row = 5; row < 5 + sales.length; row += 1) {
        for (const column of ["G", "H", "I", "J"]) sheet.getCell(`${column}${row}`).numFmt = '"$"#,##0.00';
        sheet.getRow(row).alignment = { vertical: "top", wrapText: true };
      }
    }
    const totalRow = Math.max(5, 5 + sales.length);
    sheet.getCell(`F${totalRow}`).value = "TOTALES";
    sheet.getCell(`F${totalRow}`).font = { bold: true };
    for (const [column, key] of [["G", "total"], ["H", "efectivo"], ["I", "subsidio"], ["J", "credito"]]) {
      sheet.getCell(`${column}${totalRow}`).value = Number(summary?.[key] || 0);
      sheet.getCell(`${column}${totalRow}`).numFmt = '"$"#,##0.00';
      sheet.getCell(`${column}${totalRow}`).font = { bold: true };
    }
    sheet.autoFilter = { from: "A4", to: `K${Math.max(4, 4 + sales.length)}` };
    sheet.views = [{ state: "frozen", ySplit: 4 }];
    return sheet;
  };

  addReportSheet("Ventas cobradas", "REPORTE DE VENTAS COBRADAS", report.ventas || [], report.resumen?.ventas);
  addReportSheet("Ventas al crédito", "REPORTE DE VENTAS AL CRÉDITO", report.creditos || [], report.resumen?.creditos);

  const addLoansSheet = () => {
    const sheet = workbook.addWorksheet("Tambos prestados");
    sheet.columns = [
      { header: "Fecha préstamo", key: "fecha", width: 16 },
      { header: "Cliente", key: "cliente_nombre", width: 34 },
      { header: "Teléfono", key: "cliente_telefono", width: 18 },
      { header: "Presentación", key: "presentacion", width: 14 },
      { header: "Prestados", key: "cantidad_original", width: 10 },
      { header: "Pendientes", key: "cantidad_pendiente", width: 12 },
      { header: "Precio tambo", key: "precio_unitario", width: 14 },
      { header: "Total pendiente", key: "monto_pendiente", width: 16 },
      { header: "Abonado", key: "monto_abonado", width: 14 },
      { header: "Saldo", key: "saldo", width: 14 },
      { header: "Estado", key: "estado", width: 14 },
      { header: "Vendedor", key: "vendedor", width: 30 },
    ];
    sheet.mergeCells("A1:L1");
    sheet.getCell("A1").value = "TAMBOS PRESTADOS";
    sheet.getCell("A1").font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
    sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF6D28D9" } };
    sheet.getRow(1).height = 28;
    sheet.mergeCells("A2:L2");
    sheet.getCell("A2").value = `Período: ${filters.fechaInicio} al ${filters.fechaFin}`;
    sheet.getCell("A2").font = { italic: true, color: { argb: "FF4B5563" } };
    sheet.getRow(4).values = sheet.columns.map((column) => column.header);
    sheet.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B21B6" } };
    sheet.getRow(4).alignment = { vertical: "middle", wrapText: true };
    (report.prestamos || []).forEach((loan) => sheet.addRow({
      fecha: loan.fecha ? String(loan.fecha).slice(0, 10) : "",
      cliente_nombre: loan.cliente_nombre,
      cliente_telefono: loan.cliente_telefono || "",
      presentacion: formatPresentation(loan.presentacion),
      cantidad_original: Number(loan.cantidad_original || 0),
      cantidad_pendiente: Number(loan.cantidad_pendiente || 0),
      precio_unitario: Number(loan.precio_unitario || 0),
      monto_pendiente: Number(loan.monto_pendiente || 0),
      monto_abonado: Number(loan.monto_abonado || 0),
      saldo: Number(loan.saldo || 0),
      estado: loan.estado,
      vendedor: loan.vendedor?.nombre || "",
    }));
    const rows = report.prestamos || [];
    rows.forEach((_, index) => {
      const sheetRow = sheet.getRow(5 + index);
      for (const column of ["G", "H", "I", "J"]) sheet.getCell(`${column}${5 + index}`).numFmt = '"$"#,##0.00';
      sheetRow.alignment = { vertical: "top", wrapText: true };
    });
    const totalRow = Math.max(5, 5 + rows.length);
    sheet.getCell(`E${totalRow}`).value = "TOTALES";
    sheet.getCell(`E${totalRow}`).font = { bold: true };
    sheet.getCell(`F${totalRow}`).value = rows.reduce((sum, loan) => sum + Number(loan.cantidad_pendiente || 0), 0);
    sheet.getCell(`H${totalRow}`).value = rows.reduce((sum, loan) => sum + Number(loan.monto_pendiente || 0), 0);
    sheet.getCell(`I${totalRow}`).value = rows.reduce((sum, loan) => sum + Number(loan.monto_abonado || 0), 0);
    sheet.getCell(`J${totalRow}`).value = Number(report.resumen?.tambos?.montoPendiente || 0);
    for (const column of ["H", "I", "J"]) {
      sheet.getCell(`${column}${totalRow}`).numFmt = '"$"#,##0.00';
      sheet.getCell(`${column}${totalRow}`).font = { bold: true };
    }
    sheet.autoFilter = { from: "A4", to: `L${Math.max(4, 4 + rows.length)}` };
    sheet.views = [{ state: "frozen", ySplit: 4 }];
  };

  const addPaymentsSheet = () => {
    const sheet = workbook.addWorksheet("Abonos de tambos");
    sheet.columns = [
      { header: "Fecha", key: "fecha", width: 16 },
      { header: "Cliente", key: "cliente_nombre", width: 34 },
      { header: "Teléfono", key: "cliente_telefono", width: 18 },
      { header: "Presentación", key: "presentacion", width: 14 },
      { header: "Monto abonado", key: "monto", width: 16 },
      { header: "Vendedor", key: "vendedor", width: 30 },
      { header: "Observación", key: "observacion", width: 44 },
    ];
    sheet.mergeCells("A1:G1");
    sheet.getCell("A1").value = "ABONOS DE TAMBOS";
    sheet.getCell("A1").font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
    sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF7C3AED" } };
    sheet.getRow(1).height = 28;
    sheet.mergeCells("A2:G2");
    sheet.getCell("A2").value = `Período: ${filters.fechaInicio} al ${filters.fechaFin}`;
    sheet.getCell("A2").font = { italic: true, color: { argb: "FF4B5563" } };
    sheet.getRow(4).values = sheet.columns.map((column) => column.header);
    sheet.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4C1D95" } };
    sheet.getRow(4).alignment = { vertical: "middle", wrapText: true };
    (report.abonos || []).forEach((payment) => sheet.addRow({
      fecha: payment.fecha ? String(payment.fecha).slice(0, 10) : "",
      cliente_nombre: payment.cliente_nombre,
      cliente_telefono: payment.cliente_telefono || "",
      presentacion: payment.presentacion ? formatPresentation(payment.presentacion) : "",
      monto: Number(payment.monto || 0),
      vendedor: payment.vendedor?.nombre || "",
      observacion: payment.observacion || "",
    }));
    (report.abonos || []).forEach((_, index) => {
      sheet.getCell(`E${5 + index}`).numFmt = '"$"#,##0.00';
      sheet.getRow(5 + index).alignment = { vertical: "top", wrapText: true };
    });
    const totalRow = Math.max(5, 5 + (report.abonos || []).length);
    sheet.getCell(`D${totalRow}`).value = "TOTAL";
    sheet.getCell(`D${totalRow}`).font = { bold: true };
    sheet.getCell(`E${totalRow}`).value = Number(report.resumen?.tambos?.totalAbonado || 0);
    sheet.getCell(`E${totalRow}`).numFmt = '"$"#,##0.00';
    sheet.getCell(`E${totalRow}`).font = { bold: true };
    sheet.autoFilter = { from: "A4", to: `G${Math.max(4, 4 + (report.abonos || []).length)}` };
    sheet.views = [{ state: "frozen", ySplit: 4 }];
  };

  const addCreditPaymentsSheet = () => {
    const rows = report.abonosCredito || [];
    const sheet = workbook.addWorksheet("Abonos de créditos");
    sheet.columns = [
      { header: "Fecha de abono", key: "fecha", width: 18 },
      { header: "Cliente", key: "cliente_nombre", width: 34 },
      { header: "Teléfono", key: "cliente_telefono", width: 18 },
      { header: "Venta", key: "venta_id", width: 12 },
      { header: "Monto abonado", key: "monto", width: 18 },
      { header: "Vendedor", key: "vendedor", width: 30 },
      { header: "Observación", key: "observacion", width: 44 },
    ];
    sheet.mergeCells("A1:G1");
    sheet.getCell("A1").value = "ABONOS A VENTAS AL CRÉDITO";
    sheet.getCell("A1").font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
    sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF047857" } };
    sheet.getRow(1).height = 28;
    sheet.mergeCells("A2:G2");
    sheet.getCell("A2").value = `Período: ${filters.fechaInicio} al ${filters.fechaFin}`;
    sheet.getCell("A2").font = { italic: true, color: { argb: "FF4B5563" } };
    sheet.getRow(4).values = sheet.columns.map((column) => column.header);
    sheet.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF047857" } };
    rows.forEach((payment) => sheet.addRow({
      fecha: payment.fecha ? String(payment.fecha).slice(0, 10) : "",
      cliente_nombre: payment.cliente_nombre,
      cliente_telefono: payment.cliente_telefono || "",
      venta_id: payment.venta_id,
      monto: Number(payment.monto || 0),
      vendedor: payment.vendedor?.nombre || "",
      observacion: payment.observacion || "",
    }));
    rows.forEach((_, index) => {
      sheet.getCell(`E${5 + index}`).numFmt = '"$"#,##0.00';
      sheet.getRow(5 + index).alignment = { vertical: "top", wrapText: true };
    });
    const totalRow = Math.max(5, 5 + rows.length);
    sheet.getCell(`D${totalRow}`).value = "TOTAL";
    sheet.getCell(`D${totalRow}`).font = { bold: true };
    sheet.getCell(`E${totalRow}`).value = Number(report.resumen?.creditosAbonos?.totalAbonado || 0);
    sheet.getCell(`E${totalRow}`).numFmt = '"$"#,##0.00';
    sheet.getCell(`E${totalRow}`).font = { bold: true };
    sheet.autoFilter = { from: "A4", to: `G${Math.max(4, 4 + rows.length)}` };
    sheet.views = [{ state: "frozen", ySplit: 4 }];
  };

  addLoansSheet();
  addPaymentsSheet();
  addCreditPaymentsSheet();
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `reporte_ventas_${filters.fechaInicio}_${filters.fechaFin}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

function Stat({ label, value, tone = "blue" }) {
  const tones = {
    blue: "border-blue-200 bg-blue-50 text-blue-950",
    amber: "border-blue-200 bg-blue-50 text-blue-950",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-950",
    rose: "border-rose-200 bg-rose-50 text-rose-950",
    violet: "border-violet-200 bg-violet-50 text-violet-950",
  };
  return (
    <div className={`min-w-0 rounded-xl border p-3 sm:p-4 ${tones[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-65">{label}</p>
      <p className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const colors = {
    ABIERTA: "bg-emerald-100 text-emerald-800",
    ENVIADA: "bg-blue-100 text-blue-800",
    CERRADA: "bg-slate-200 text-slate-700",
    PENDIENTE: "bg-blue-100 text-blue-800",
    PARCIAL: "bg-violet-100 text-violet-800",
    COBRADO: "bg-emerald-100 text-emerald-800",
    DEVUELTO: "bg-slate-200 text-slate-700",
    APROBADO: "bg-emerald-100 text-emerald-800",
    RECHAZADO: "bg-rose-100 text-rose-800",
  };
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${colors[status] || colors.CERRADA}`}>{status}</span>;
}

function ProductConfiguration({ context, onSaved }) {
  const current = Object.fromEntries(
    (context.configurations || []).map((item) => [item.presentacion, String(item.producto_id)])
  );
  const [mapping, setMapping] = useState({ "35_LB": current["35_LB"] || "", "25_LB": current["25_LB"] || "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const products = Object.entries(mapping)
      .filter(([, productId]) => productId)
      .map(([presentacion, producto_id]) => ({ presentacion, producto_id: Number(producto_id) }));
    if (!products.length) return addToast("Seleccione al menos un producto", "error");
    setSaving(true);
    try {
      await api("/configuracion/productos", { method: "PUT", body: JSON.stringify({ productos: products }) });
      addToast("Productos configurados", "success");
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-xl bg-blue-950 p-3 text-white"><FaGasPump /></span>
        <div>
          <h2 className="font-bold text-slate-900">Productos del módulo</h2>
          <p className="text-sm text-slate-500">Relacione los productos de esta sucursal con cada presentación.</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {["35_LB", "25_LB"].map((presentation) => (
          <label key={presentation} className="text-sm font-semibold text-slate-700">
            Cilindro de {formatPresentation(presentation)}
            <select
              value={mapping[presentation]}
              onChange={(event) => setMapping((previous) => ({ ...previous, [presentation]: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 outline-none focus:border-blue-500"
            >
              <option value="">Seleccione un producto</option>
              {(context.availableProducts || []).map((product) => (
                <option key={product.id} value={product.id}>{product.nombre} ({product.codigo})</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <button onClick={save} disabled={saving} className="mt-4 rounded-xl bg-blue-950 px-5 py-3 font-bold text-white disabled:opacity-50">
        {saving ? "Guardando..." : "Guardar configuración"}
      </button>
    </section>
  );
}

function OperationalConfiguration({ context, onSaved }) {
  const [subsidyAmount, setSubsidyAmount] = useState(String(context.settings?.monto_subsidio ?? 8.04));
  const [tamboTariffs, setTamboTariffs] = useState({
    "35_LB": String(context.settings?.precio_tambo_35 ?? 0),
    "25_LB": String(context.settings?.precio_tambo_25 ?? 0),
  });
  const [balances, setBalances] = useState(
    Object.fromEntries((context.sellerBalances || []).map((item) => [item.idempleado, String(item.saldo_inicial)]))
  );
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (
      Number(subsidyAmount) < 0
      || Object.values(tamboTariffs).some((value) => value === "" || Number(value) < 0)
      || Object.values(balances).some((value) => value === "" || Number(value) < 0)
    ) {
      return addToast("Ingrese montos válidos para subsidio, tambos y vendedores", "error");
    }
    setSaving(true);
    try {
      await api("/configuracion/operacion", {
        method: "PUT",
        body: JSON.stringify({
          monto_subsidio: Number(subsidyAmount),
          precio_tambo_35: Number(tamboTariffs["35_LB"]),
          precio_tambo_25: Number(tamboTariffs["25_LB"]),
          saldos_vendedores: (context.sellerBalances || []).map((seller) => ({
            idempleado: seller.idempleado,
            saldo_inicial: Number(balances[seller.idempleado] || 0),
          })),
        }),
      });
      addToast("Configuración diaria guardada", "success");
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-md md:p-5">
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 p-3 text-white shadow-md"><FaMoneyBillWave /></span>
        <div><h2 className="font-black text-slate-900">Montos fijos diarios</h2><p className="text-sm text-slate-500">Se aplican automáticamente al iniciar una nueva jornada.</p></div>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(190px,0.6fr)_minmax(210px,0.7fr)_1.3fr]">
        <label className="text-sm font-bold text-slate-700">Subsidio fijo por venta
          <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-white px-3"><span className="font-black text-slate-500">$</span><input type="number" min="0" step="0.01" value={subsidyAmount} onChange={(event) => setSubsidyAmount(event.target.value)} className="min-w-0 flex-1 border-0 px-2 py-3 outline-none" /></div>
          <span className="mt-1 block text-xs font-normal text-slate-500">Valor inicial recomendado: $8.04.</span>
        </label>
        <div>
          <p className="text-sm font-bold text-slate-700">Precio por tambo prestado</p>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {["35_LB", "25_LB"].map((presentation) => (
              <label key={presentation} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700">
                <span className="block">{presentation === "35_LB" ? "35 lb" : "25 lb"}</span>
                <div className="mt-2 flex items-center rounded-lg border bg-white px-2"><span className="font-black text-slate-400">$</span><input type="number" min="0" step="0.01" inputMode="decimal" value={tamboTariffs[presentation]} onChange={(event) => setTamboTariffs((previous) => ({ ...previous, [presentation]: event.target.value }))} className="min-w-0 flex-1 border-0 px-2 py-2 outline-none" /></div>
              </label>
            ))}
          </div>
          <span className="mt-1 block text-xs font-normal text-slate-500">Se usa para calcular el saldo de los tambos prestados.</span>
        </div>
        <div><p className="text-sm font-bold text-slate-700">Saldo inicial fijo por vendedor</p><div className="mt-1 grid gap-2 sm:grid-cols-2">{(context.sellerBalances || []).map((seller) => <label key={seller.idempleado} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700"><span className="block truncate">{seller.nombre}</span><div className="mt-2 flex items-center rounded-lg border bg-white px-2"><span className="font-black text-slate-400">$</span><input type="number" min="0" step="0.01" value={balances[seller.idempleado] ?? ""} onChange={(event) => setBalances((previous) => ({ ...previous, [seller.idempleado]: event.target.value }))} className="min-w-0 flex-1 border-0 px-2 py-2 outline-none" /></div></label>)}{!context.sellerBalances?.length && <p className="text-sm text-slate-500">No hay vendedores activos en esta sucursal.</p>}</div></div>
      </div>
      <button onClick={save} disabled={saving || !context.sellerBalances?.length} className="mt-5 w-full rounded-lg bg-blue-600 px-5 py-3 font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">{saving ? "Guardando..." : "Guardar montos fijos"}</button>
    </section>
  );
}

function SaleForm({ configurations, journeyId, subsidyAmount, bodegas = [], onSaved }) {
  const [form, setForm] = useState(emptySale);
  const [customers, setCustomers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (form.cliente_nombre.trim().length < 2 || form.idcliente || form.cliente_rapido_id) {
      setCustomers([]);
      return;
    }
    const timeout = setTimeout(async () => {
      setSearching(true);
      try {
        const result = await api(`/clientes?q=${encodeURIComponent(form.cliente_nombre)}`);
        setCustomers([
          ...(result.clientes || []).map((item) => ({ ...item, source: "formal" })),
          ...(result.clientesRapidos || []).map((item) => ({ ...item, source: "quick" })),
        ]);
      } catch {
        setCustomers([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [form.cliente_nombre, form.idcliente, form.cliente_rapido_id]);

  const updateDetail = (presentation, field, value) => {
    setForm((previous) => ({
      ...previous,
      detalles: {
        ...previous.detalles,
        [presentation]: {
          manejo_envase: "INTERCAMBIO",
          cantidad_envases: "0",
          precio_envase: "0",
          ...(previous.detalles[presentation] || {}),
          [field]: value,
          ...(field === "cantidad" && bodegas.length === 1
            ? { bodega_cantidades: { [bodegas[0].id]: Math.max(0, Number(value || 0)) } }
            : {}),
        },
      },
    }));
  };

  const updateWarehouseQuantity = (presentation, warehouseId, value) => {
    setForm((previous) => {
      const current = previous.detalles[presentation] || {};
      return {
        ...previous,
        detalles: {
          ...previous.detalles,
          [presentation]: {
            manejo_envase: "INTERCAMBIO",
            cantidad_envases: "0",
            precio_envase: "0",
            ...current,
            bodega_cantidades: { ...(current.bodega_cantidades || {}), [warehouseId]: Math.max(0, Number(value || 0)) },
          },
        },
      };
    });
  };

  const detailRows = (configurations || []).map((configuration) => ({
    ...configuration,
    values: form.detalles[configuration.presentacion] || {},
  }));
  const saleTotal = detailRows.reduce((sum, row) => {
    const quantity = Number(row.values.cantidad || 0);
    const price = Number(row.values.precio_unitario || 0);
    const containerTotal = row.values.manejo_envase === "VENTA_ENVASE"
      ? Number(row.values.cantidad_envases || 0) * Number(row.values.precio_envase || 0)
      : 0;
    return sum + quantity * price + containerTotal;
  }, 0);

  useEffect(() => {
    if (form.tipo_venta !== "SUBSIDIO") return;
    const fixedSubsidy = Number(subsidyAmount || 0);
    const cash = Math.max(0, saleTotal - fixedSubsidy).toFixed(2);
    setForm((previous) => previous.efectivo_recibido === cash && Number(previous.monto_subsidio) === fixedSubsidy
      ? previous
      : { ...previous, efectivo_recibido: cash, monto_subsidio: String(fixedSubsidy) });
  }, [form.tipo_venta, saleTotal, subsidyAmount]);

  const selectCustomer = (customer) => {
    setForm((previous) => ({
      ...previous,
      idcliente: customer.source === "formal" ? customer.idcliente : "",
      cliente_rapido_id: customer.source === "quick" ? customer.id : "",
      cliente_nombre: customer.nombre,
      cliente_telefono: customer.telefono || "",
      cliente_ubicacion: customer.direccion || customer.complemento || customer.ubicacion || "",
      cliente_maps_url: customer.maps_url || "",
      cliente_latitud: customer.latitud ?? "",
      cliente_longitud: customer.longitud ?? "",
      guardar_cliente: false,
    }));
    setCustomers([]);
  };

  const locationLinks = buildLocationLinks({
    maps_url: form.cliente_maps_url,
    latitud: form.cliente_latitud,
    longitud: form.cliente_longitud,
    direccion: form.cliente_ubicacion,
    nombre: form.cliente_nombre,
  });

  const save = async (event) => {
    event.preventDefault();
    const details = detailRows
      .filter((row) => Number(row.values.cantidad) > 0)
      .map((row) => {
        const allocations = row.values.bodega_cantidades || (bodegas.length ? { [bodegas[0].id]: Number(row.values.cantidad) } : {});
        return {
          producto_id: row.producto_id,
          cantidad: Number(row.values.cantidad),
          precio_unitario: Number(row.values.precio_unitario),
          manejo_envase: row.values.manejo_envase || "INTERCAMBIO",
          cantidad_envases: Number(row.values.cantidad_envases || 0),
          precio_envase: Number(row.values.precio_envase || 0),
          bodegas: bodegas.map((warehouse) => ({ bodega_id: Number(warehouse.id), cantidad: Number(allocations[warehouse.id] || 0) })).filter((item) => item.cantidad > 0),
        };
      });
    if (!form.cliente_nombre.trim() || !details.length) {
      return addToast("Indique el cliente y al menos un producto", "error");
    }
    if (details.some((detail) => detail.bodegas.reduce((sum, item) => sum + item.cantidad, 0) !== detail.cantidad)) {
      return addToast("Distribuya la cantidad de cada presentación entre sus bodegas autorizadas", "error");
    }

    setSaving(true);
    try {
      let quickCustomerId = form.cliente_rapido_id;
      if (!form.idcliente && !quickCustomerId && form.guardar_cliente) {
        const customer = await api("/clientes-rapidos", {
          method: "POST",
          body: JSON.stringify({
            nombre: form.cliente_nombre,
            telefono: form.cliente_telefono,
            ubicacion: form.cliente_ubicacion,
          }),
        });
        quickCustomerId = customer.id;
      }
      await api(`/jornadas/${journeyId}/ventas`, {
        method: "POST",
        body: JSON.stringify({
          ...form,
          cliente_rapido_id: quickCustomerId || null,
          idcliente: form.idcliente || null,
          detalles: details,
        }),
      });
      addToast("Venta registrada", "success");
      setForm(emptySale);
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="min-w-0 space-y-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-md sm:space-y-5 md:p-6">
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 p-3 text-white shadow-md"><FaPlus /></span>
        <div>
          <h2 className="text-lg font-black text-slate-900">Registrar venta</h2>
          <p className="text-sm text-slate-500">Los precios se ingresan manualmente.</p>
        </div>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 sm:p-4">
        <p className="mb-3 flex items-center gap-2 font-black text-blue-950"><FaUser /> ¿A qué cliente se le vendió?</p>
      <div className="relative grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <label className="md:col-span-1 text-sm font-semibold text-slate-700">
          Cliente obligatorio
          <input
            required
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="next"
            value={form.cliente_nombre}
            onChange={(event) => setForm((previous) => ({ ...previous, cliente_nombre: event.target.value, idcliente: "", cliente_rapido_id: "", cliente_maps_url: "", cliente_latitud: "", cliente_longitud: "" }))}
            placeholder="Nombre del cliente"
            className="mt-1 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          {(customers.length > 0 || searching) && (
            <div className="absolute z-20 mt-1 max-h-52 w-full max-w-md overflow-auto rounded-xl border bg-white p-1 shadow-xl">
              {searching && <p className="p-3 text-sm text-slate-500">Buscando...</p>}
              {customers.map((customer) => (
                <button key={`${customer.source}-${customer.idcliente || customer.id}`} type="button" onClick={() => selectCustomer(customer)} className="flex w-full items-start justify-between gap-2 rounded-lg p-3 text-left hover:bg-blue-50">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{customer.nombre}{customer.codigo ? ` · ${customer.codigo}` : ""}</span>
                    <span className="block truncate text-xs text-slate-500">{customer.telefono || "Sin teléfono"}{customer.direccion ? ` · ${customer.direccion}` : ""}</span>
                  </span>
                  {(customer.maps_url || customer.latitud) && <FaMapMarkerAlt className="mt-1 shrink-0 text-emerald-600" title="Tiene ubicación" />}
                </button>
              ))}
            </div>
          )}
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Teléfono
          <input type="tel" inputMode="tel" autoComplete="tel" value={form.cliente_telefono} onChange={(event) => setForm((previous) => ({ ...previous, cliente_telefono: event.target.value }))} className="mt-1 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Local o caserío
          <input value={form.cliente_ubicacion} onChange={(event) => setForm((previous) => ({ ...previous, cliente_ubicacion: event.target.value }))} className="mt-1 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </label>
      </div>
      {(form.cliente_maps_url || form.cliente_latitud || form.cliente_ubicacion) && locationLinks.google && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-white p-3">
          <span className="flex w-full items-center gap-2 text-sm font-bold text-blue-950 sm:mr-auto sm:w-auto"><FaMapMarkerAlt /> Ver ubicación del cliente</span>
          <a href={locationLinks.google} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-lg bg-blue-600 px-3 py-3 text-center text-sm font-bold text-white hover:bg-blue-700 sm:flex-none">Google Maps</a>
          {locationLinks.waze && <a href={locationLinks.waze} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-lg bg-emerald-600 px-3 py-3 text-center text-sm font-bold text-white hover:bg-emerald-700 sm:flex-none">Waze</a>}
        </div>
      )}
      {!form.idcliente && !form.cliente_rapido_id && (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={form.guardar_cliente} onChange={(event) => setForm((previous) => ({ ...previous, guardar_cliente: event.target.checked }))} />
          Guardar como cliente frecuente del módulo
        </label>
      )}
      </div>

      <div className="space-y-3">
        {detailRows.map((row) => (
          <div key={row.presentacion} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="font-black text-blue-950">{formatPresentation(row.presentacion)}</p>
                <p className="text-xs text-slate-500">{row.producto?.nombre}</p>
              </div>
              <p className="font-bold text-slate-700">{currency(Number(row.values.cantidad || 0) * Number(row.values.precio_unitario || 0))}</p>
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="text-xs font-semibold text-slate-600">Cantidad
                <input type="number" min="0" step="1" value={row.values.cantidad || ""} onChange={(event) => updateDetail(row.presentacion, "cantidad", event.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-base" />
              </label>
              <div className="col-span-2 rounded-xl border border-blue-100 bg-white p-3 xl:col-span-4">
                <p className="text-xs font-bold uppercase tracking-wide text-blue-900">Bodega de salida · {row.values.cantidad || 0} cilindro(s)</p>
                {bodegas.length === 1 ? (
                  <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-900">{bodegas[0].codigo} · {bodegas[0].nombre}</p>
                ) : (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {bodegas.map((warehouse) => (
                      <label key={warehouse.id} className="text-xs font-semibold text-slate-600">{warehouse.codigo} · {warehouse.nombre}
                        <input type="number" min="0" max={row.values.cantidad || 0} step="1" value={row.values.bodega_cantidades?.[warehouse.id] ?? (Number(row.values.cantidad || 0) && warehouse.id === bodegas[0]?.id ? Number(row.values.cantidad) : 0)} onChange={(event) => updateWarehouseQuantity(row.presentacion, warehouse.id, event.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-base" />
                      </label>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-xs text-slate-500">Puede repartir la cantidad entre varias bodegas; la suma debe coincidir con los cilindros vendidos.</p>
              </div>
              <label className="text-xs font-semibold text-slate-600">Precio unitario
                <input type="number" min="0" step="0.01" value={row.values.precio_unitario || ""} onChange={(event) => updateDetail(row.presentacion, "precio_unitario", event.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-base" />
              </label>
              <label className="col-span-2 text-xs font-semibold text-slate-600">Manejo del envase
                <select value={row.values.manejo_envase || "INTERCAMBIO"} onChange={(event) => updateDetail(row.presentacion, "manejo_envase", event.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-base">
                  <option value="INTERCAMBIO">Entregó vacío</option>
                  <option value="PRESTAMO">Cilindro prestado</option>
                  <option value="VENTA_ENVASE">Se vendió el cilindro</option>
                  <option value="SIN_ENVASE">Sin movimiento de envase</option>
                </select>
              </label>
              {["PRESTAMO", "VENTA_ENVASE"].includes(row.values.manejo_envase) && (
                <label className="text-xs font-semibold text-slate-600">Cantidad de envases
                  <input type="number" min="0" step="1" value={row.values.cantidad_envases || ""} onChange={(event) => updateDetail(row.presentacion, "cantidad_envases", event.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-base" />
                </label>
              )}
              {row.values.manejo_envase === "VENTA_ENVASE" && (
                <label className="text-xs font-semibold text-slate-600">Precio del envase
                  <input type="number" min="0" step="0.01" value={row.values.precio_envase || ""} onChange={(event) => updateDetail(row.presentacion, "precio_envase", event.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-base" />
                </label>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm font-semibold text-slate-700">Tipo de venta
          <select value={form.tipo_venta} onChange={(event) => { const type = event.target.value; const usesSubsidy = ["SUBSIDIO", "MIXTA"].includes(type); setForm((previous) => ({ ...previous, tipo_venta: type, monto_subsidio: usesSubsidy ? String(subsidyAmount || 0) : "0" })); }} className="mt-1 w-full rounded-xl border px-3 py-3 text-base">
            <option value="NORMAL">Normal</option>
            <option value="SUBSIDIO">Subsidio</option>
            <option value="CREDITO">Crédito</option>
            <option value="MIXTA">Mixta</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">Efectivo recibido
          <input type="number" inputMode="decimal" min="0" step="0.01" value={form.efectivo_recibido} onChange={(event) => setForm((previous) => ({ ...previous, efectivo_recibido: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3 text-base" />
        </label>
        <label className="text-sm font-semibold text-slate-700">Monto de subsidio
          <input type="number" readOnly value={form.monto_subsidio} className="mt-1 w-full rounded-xl border bg-slate-100 px-3 py-3 text-base text-slate-600" />
        </label>
        <label className="text-sm font-semibold text-slate-700">Monto a crédito
          <input type="number" inputMode="decimal" min="0" step="0.01" value={form.monto_credito} onChange={(event) => setForm((previous) => ({ ...previous, monto_credito: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3 text-base" />
        </label>
      </div>
      {Number(form.monto_subsidio) > 0 && (
        <label className="block text-sm font-semibold text-slate-700">Referencia del subsidio
          <input value={form.referencia_subsidio} onChange={(event) => setForm((previous) => ({ ...previous, referencia_subsidio: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3 text-base" />
        </label>
      )}
      <label className="block text-sm font-semibold text-slate-700">Observación
        <textarea value={form.observacion} onChange={(event) => setForm((previous) => ({ ...previous, observacion: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3 text-base" rows="2" />
      </label>

      <div className="flex flex-col gap-3 rounded-xl bg-blue-600 p-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs uppercase tracking-wider text-blue-200">Total de la venta</p><p className="text-3xl font-black">{currency(saleTotal)}</p></div>
        <button disabled={saving || !detailRows.length} className="w-full rounded-lg bg-white px-6 py-3 font-bold text-blue-700 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">{saving ? "Guardando..." : "Registrar venta"}</button>
      </div>
    </form>
  );
}

function ExpenseForm({ journeyId, onSaved }) {
  const [form, setForm] = useState({ categoria: "COMBUSTIBLE", concepto: "Combustible", valor: "" });
  const save = async (event) => {
    event.preventDefault();
    try {
      await api(`/jornadas/${journeyId}/gastos`, { method: "POST", body: JSON.stringify(form) });
      addToast("Gasto enviado para aprobación", "success");
      setForm({ categoria: "OTRO", concepto: "", valor: "" });
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    }
  };
  return (
    <form onSubmit={save} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-md sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 font-black text-slate-900"><FaReceipt className="text-blue-600" /> Registrar gasto</h2>
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <select value={form.categoria} onChange={(event) => setForm((previous) => ({ ...previous, categoria: event.target.value, concepto: event.target.value === "COMBUSTIBLE" ? "Combustible" : event.target.value === "LLENADO_GAS" ? "Llenado de gas" : "" }))} className="rounded-xl border px-3 py-3 text-base">
          <option value="COMBUSTIBLE">Combustible</option><option value="LLENADO_GAS">Llenado de gas</option><option value="OTRO">Otro</option>
        </select>
        <input value={form.concepto} onChange={(event) => setForm((previous) => ({ ...previous, concepto: event.target.value }))} placeholder="Concepto" className="rounded-xl border px-3 py-3 text-base" />
        <div className="flex min-w-0 gap-2"><input type="number" inputMode="decimal" min="0.01" step="0.01" value={form.valor} onChange={(event) => setForm((previous) => ({ ...previous, valor: event.target.value }))} placeholder="Valor" className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-3 text-base" /><button aria-label="Registrar gasto" className="shrink-0 rounded-lg bg-blue-600 px-5 text-base text-white hover:bg-blue-700"><FaPlus /></button></div>
      </div>
    </form>
  );
}

function TamboPayments({ journeyId, abonos = [], onSaved }) {
  const [query, setQuery] = useState("");
  const [loans, setLoans] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setLoans([]);
      return;
    }
    let active = true;
    const timeout = setTimeout(async () => {
      setSearching(true);
      try {
        const result = await api(`/prestamos-pendientes?q=${encodeURIComponent(query)}`);
        if (active) setLoans(result.prestamos || []);
      } catch {
        if (active) setLoans([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 300);
    return () => { active = false; clearTimeout(timeout); };
  }, [query]);

  const select = (loan) => {
    setSelected(loan);
    setAmount(String(loan.saldo || ""));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api(`/jornadas/${journeyId}/abonos`, {
        method: "POST",
        body: JSON.stringify({ prestamo_id: selected.id, monto: Number(amount), observacion: note }),
      });
      addToast("Abono registrado", "success");
      setSelected(null);
      setAmount("");
      setNote("");
      setQuery("");
      setLoans([]);
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-violet-100 bg-white p-4 shadow-md sm:p-5">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-violet-100 p-3 text-violet-700"><FaHandHoldingUsd /></span>
        <div>
          <h2 className="text-xl font-bold text-gray-800">Abonos de tambos</h2>
          <p className="text-sm text-gray-600">Registre el dinero que el cliente paga por tambos pendientes, aunque hoy no compre gas.</p>
        </div>
      </div>
      {abonos.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-black text-slate-700">Abonos de hoy</p>
          {abonos.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-violet-100 bg-violet-50 p-3">
              <div className="min-w-0">
                <p className="break-words font-bold text-slate-900">{item.prestamo?.cliente_nombre || "Cliente"}</p>
                <p className="text-xs text-slate-500">{item.prestamo?.presentacion ? formatPresentation(item.prestamo.presentacion) : ""}{item.observacion ? ` · ${item.observacion}` : ""}</p>
              </div>
              <p className="shrink-0 font-black text-violet-800">{currency(item.monto)}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-4">
        <label className="text-sm font-semibold text-slate-700">Buscar cliente con tambos pendientes
          <input value={query} onChange={(event) => { setQuery(event.target.value); setSelected(null); }} placeholder="Nombre o teléfono" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-blue-500" />
        </label>
        {searching && <p className="mt-2 text-sm text-slate-500">Buscando...</p>}
        {!searching && query.trim().length >= 2 && !loans.length && <p className="mt-2 text-sm text-slate-500">No hay tambos pendientes para ese cliente.</p>}
        {loans.length > 0 && (
          <div className="mt-2 space-y-2">
            {loans.map((loan) => (
              <button type="button" key={loan.id} onClick={() => select(loan)} className={`w-full rounded-xl border p-3 text-left ${selected?.id === loan.id ? "border-violet-500 bg-violet-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-bold text-slate-900">{loan.cliente_nombre}</p>
                    <p className="text-xs text-slate-500">{loan.cliente_telefono || "Sin teléfono"} · {formatPresentation(loan.presentacion)} · {loan.cantidad_pendiente} pendiente(s)</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-slate-500">Saldo</p>
                    <p className="font-black text-violet-800">{currency(loan.saldo)}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {selected && (
        <form onSubmit={submit} className="mt-4 rounded-2xl border border-violet-200 bg-violet-50 p-4">
          <p className="font-bold text-violet-950">{selected.cliente_nombre} · saldo {currency(selected.saldo)}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Monto del abono
              <input type="number" min="0.01" step="0.01" inputMode="decimal" required value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3 text-base" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Observación (opcional)
              <input value={note} onChange={(event) => setNote(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3 text-base" />
            </label>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button type="submit" disabled={saving} className="w-full rounded-lg bg-violet-700 px-5 py-3 font-bold text-white hover:bg-violet-800 disabled:opacity-50 sm:w-auto">{saving ? "Guardando..." : "Registrar abono"}</button>
            <button type="button" onClick={() => setSelected(null)} className="w-full rounded-lg border border-slate-300 bg-white px-5 py-3 font-bold text-slate-700 hover:bg-slate-50 sm:w-auto">Cancelar</button>
          </div>
        </form>
      )}
    </section>
  );
}

function CreditPayments({ journeyId, payments = [], onSaved }) {
  const [query, setQuery] = useState("");
  const [sales, setSales] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSales([]);
      return;
    }
    let active = true;
    const timeout = setTimeout(async () => {
      setSearching(true);
      try {
        const result = await api(`/creditos-pendientes?q=${encodeURIComponent(query)}`);
        if (active) setSales(result.ventas || []);
      } catch {
        if (active) setSales([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 300);
    return () => { active = false; clearTimeout(timeout); };
  }, [query]);

  const selectSale = (sale) => {
    setSelected(sale);
    setAmount(String(sale.saldo || ""));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api(`/jornadas/${journeyId}/abonos-credito`, {
        method: "POST",
        body: JSON.stringify({ venta_id: selected.id, monto: Number(amount), observacion: note }),
      });
      addToast("Abono de crédito registrado", "success");
      setSelected(null);
      setAmount("");
      setNote("");
      setQuery("");
      setSales([]);
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-md sm:p-5">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-emerald-100 p-3 text-emerald-700"><FaMoneyBillWave /></span>
        <div>
          <h2 className="text-xl font-bold text-gray-800">Abonos de ventas al crédito</h2>
          <p className="text-sm text-gray-600">Registre pagos de clientes que deben dinero por una venta, aunque hayan entregado el cilindro vacío.</p>
        </div>
      </div>
      {payments.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-black text-slate-700">Abonos de crédito de hoy</p>
          {payments.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
              <div className="min-w-0">
                <p className="break-words font-bold text-slate-900">{item.venta?.cliente_nombre || "Cliente"}</p>
                <p className="text-xs text-slate-500">Venta #{item.venta_id}{item.observacion ? ` · ${item.observacion}` : ""}</p>
              </div>
              <p className="shrink-0 font-black text-emerald-800">{currency(item.monto)}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-4">
        <label className="text-sm font-semibold text-slate-700">Buscar cliente con saldo de venta al crédito
          <input value={query} onChange={(event) => { setQuery(event.target.value); setSelected(null); }} placeholder="Nombre o teléfono" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3 text-base outline-none focus:border-emerald-500" />
        </label>
        {searching && <p className="mt-2 text-sm text-slate-500">Buscando...</p>}
        {!searching && query.trim().length >= 2 && !sales.length && <p className="mt-2 text-sm text-slate-500">No hay ventas al crédito con saldo para ese cliente.</p>}
        {sales.length > 0 && (
          <div className="mt-2 space-y-2">
            {sales.map((sale) => (
              <button type="button" key={sale.id} onClick={() => selectSale(sale)} className={`w-full rounded-xl border p-3 text-left ${selected?.id === sale.id ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-bold text-slate-900">{sale.cliente_nombre}</p>
                    <p className="text-xs text-slate-500">Venta #{sale.id} · crédito original {currency(sale.monto_credito)} · abonado {currency(sale.monto_abonado)}</p>
                  </div>
                  <div className="shrink-0 text-right"><p className="text-xs text-slate-500">Saldo</p><p className="font-black text-emerald-800">{currency(sale.saldo)}</p></div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {selected && (
        <form onSubmit={submit} className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-bold text-emerald-950">{selected.cliente_nombre} · saldo {currency(selected.saldo)}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Monto del abono
              <input type="number" min="0.01" max={selected.saldo} step="0.01" inputMode="decimal" required value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3 text-base" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Observación (opcional)
              <input value={note} onChange={(event) => setNote(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3 text-base" />
            </label>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button type="submit" disabled={saving} className="w-full rounded-lg bg-emerald-700 px-5 py-3 font-bold text-white hover:bg-emerald-800 disabled:opacity-50 sm:w-auto">{saving ? "Guardando..." : "Registrar abono"}</button>
            <button type="button" onClick={() => setSelected(null)} className="w-full rounded-lg border border-slate-300 bg-white px-5 py-3 font-bold text-slate-700 hover:bg-slate-50 sm:w-auto">Cancelar</button>
          </div>
        </form>
      )}
    </section>
  );
}

function SellerView({ context }) {
  const [journey, setJourney] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportedCash, setReportedCash] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      setJourney(await api("/jornadas/hoy"));
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const confirmBalance = async () => {
    try {
      setJourney(await api(`/jornadas/${journey.id}/confirmar-saldo`, { method: "POST" }));
      addToast("Saldo inicial confirmado", "success");
    } catch (error) { addToast(error.message, "error"); }
  };
  const cancelSale = async (saleId) => {
    const reason = window.prompt("Motivo de la anulación:");
    if (!reason) return;
    try {
      await api(`/ventas/${saleId}`, { method: "DELETE", body: JSON.stringify({ motivo: reason }) });
      addToast("Venta anulada", "success");
      await load();
    } catch (error) { addToast(error.message, "error"); }
  };
  const deleteExpense = async (expenseId) => {
    if (!window.confirm("¿Eliminar este gasto pendiente?")) return;
    try { await api(`/gastos/${expenseId}`, { method: "DELETE" }); await load(); }
    catch (error) { addToast(error.message, "error"); }
  };
  const submit = async () => {
    if (!window.confirm("Después de enviar no podrá modificar la jornada hasta que la administradora la revise.")) return;
    try {
      await api(`/jornadas/${journey.id}/enviar`, { method: "POST", body: JSON.stringify({ efectivo_reportado: reportedCash }) });
      addToast("Corte enviado", "success");
      await load();
    } catch (error) { addToast(error.message, "error"); }
  };

  if (loading || !journey) return <div className="p-8 text-center text-slate-500">Preparando la jornada de hoy...</div>;
  const canEdit = journey.estado === "ABIERTA";
  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md">
        <div className="grid min-w-0 gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-6">
          <div className="min-w-0"><p className="text-sm font-semibold text-blue-600">Jornada del {journey.fecha}</p><h1 className="mt-1 break-words text-2xl font-bold text-gray-800 sm:text-3xl">{journey.vendedor?.nombre}</h1><div className="mt-3"><StatusBadge status={journey.estado} /></div></div>
          <div className="min-w-0 rounded-xl border border-gray-100 bg-gray-50 p-4 sm:min-w-64"><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Saldo inicial</p><p className="text-3xl font-black text-gray-800">{currency(journey.saldo_inicial)}</p>{!journey.saldo_registrado_por && <p className="mt-2 text-xs text-blue-700">Pendiente de la administración</p>}{journey.saldo_registrado_por && !journey.saldo_confirmado_at && <button onClick={confirmBalance} className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition-colors hover:bg-blue-700">Confirmar recibido</button>}{journey.saldo_confirmado_at && <p className="mt-2 flex items-center gap-2 text-xs text-emerald-700"><FaCheck /> Confirmado</p>}</div>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="35 lb" value={journey.totales.cilindros_35} />
        <Stat label="25 lb" value={journey.totales.cilindros_25} tone="amber" />
        <Stat label="Efectivo ventas" value={currency(journey.totales.efectivo_ventas)} tone="emerald" />
        <Stat label="Abonos tambos" value={currency(journey.totales.abonos_tambos)} tone="violet" />
        <Stat label="Abonos crédito" value={currency(journey.totales.abonos_credito)} tone="emerald" />
        <Stat label="A entregar" value={currency(journey.totales.efectivo_esperado_preliminar)} tone="rose" />
      </div>
      {!context.inventario_bodegas_configurado && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 font-semibold text-amber-900">La administración debe configurar las bodegas y repartir el inventario inicial antes de registrar ventas.</div>}
      {context.inventario_bodegas_configurado && !context.bodegas?.length && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 font-semibold text-rose-800">No tiene bodegas autorizadas. Solicite a la administración que le asigne al menos una.</div>}
      {!context.configurations?.length && <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 font-semibold text-blue-800">La administración debe configurar los productos antes de registrar ventas.</div>}
      {canEdit && context.inventario_bodegas_configurado && context.bodegas?.length > 0 && context.configurations?.length > 0 && <SaleForm configurations={context.configurations} journeyId={journey.id} subsidyAmount={context.settings?.monto_subsidio ?? 8.04} bodegas={context.bodegas} onSaved={load} />}
      {canEdit && <ExpenseForm journeyId={journey.id} onSaved={load} />}
      {canEdit && <TamboPayments journeyId={journey.id} abonos={journey.abonos || []} onSaved={load} />}
      {canEdit && <CreditPayments journeyId={journey.id} payments={journey.abonos_credito || []} onSaved={load} />}

      <div className="grid min-w-0 gap-4 lg:grid-cols-2 sm:gap-5">
        <section className="rounded-3xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-black text-slate-900">Ventas registradas</h2>
          <div className="space-y-3">
            {(journey.ventas || []).map((sale) => <div key={sale.id} className={`rounded-2xl border p-4 ${sale.estado === "ANULADA" ? "opacity-50" : ""}`}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="break-words font-bold text-slate-900">{sale.cliente_nombre}</p><p className="break-words text-xs text-slate-500">{[sale.cliente_telefono, sale.cliente_ubicacion].filter(Boolean).join(" · ") || "Sin datos de contacto"}</p><p className="mt-1 break-words text-xs text-slate-500">{sale.tipo_venta} · {saleProducts(sale)}</p></div><p className="shrink-0 font-black">{currency(sale.total_venta)}</p></div>{canEdit && sale.estado === "ACTIVA" && <button onClick={() => cancelSale(sale.id)} className="mt-3 rounded-lg border border-rose-200 px-3 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50">Anular venta</button>}</div>)}
            {!journey.ventas?.length && <p className="text-sm text-slate-500">Todavía no hay ventas.</p>}
          </div>
        </section>
        <section className="rounded-3xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-black text-slate-900">Gastos reportados</h2>
          <div className="space-y-3">{(journey.gastos || []).map((expense) => <div key={expense.id} className="flex items-center justify-between rounded-2xl border p-4"><div><p className="font-bold">{expense.concepto}</p><StatusBadge status={expense.estado} /></div><div className="text-right"><p className="font-black">{currency(expense.valor)}</p>{canEdit && expense.estado === "PENDIENTE" && <button onClick={() => deleteExpense(expense.id)} aria-label="Eliminar gasto" className="mt-1 rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"><FaTrash /></button>}</div></div>)}</div>
        </section>
      </div>
      {canEdit && <section className="rounded-2xl border border-blue-100 bg-white p-4 shadow-md sm:p-5"><h2 className="text-xl font-bold text-gray-800">Enviar corte del día</h2><p className="mt-1 text-sm text-gray-600">Cuente el efectivo físico que entregará a la administración.</p><div className="mt-4 flex min-w-0 flex-col gap-3 sm:flex-row"><input type="number" inputMode="decimal" min="0" step="0.01" value={reportedCash} onChange={(event) => setReportedCash(event.target.value)} placeholder="Efectivo físico" className="w-full min-w-0 rounded-lg border border-gray-300 px-4 py-3 text-base text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:flex-1" /><button onClick={submit} className="w-full rounded-lg bg-blue-600 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-700 sm:w-auto">Enviar a revisión</button></div></section>}
      {journey.estado !== "ABIERTA" && <section className="rounded-2xl border border-gray-100 bg-white p-5 text-center shadow-md"><FaClipboardCheck className="mx-auto text-4xl text-emerald-600" /><h2 className="mt-3 text-xl font-bold text-gray-800">{journey.estado === "CERRADA" ? "Corte cerrado" : "Esperando revisión"}</h2><p className="mt-1 text-sm text-gray-600">Efectivo reportado: {currency(journey.ultimo_corte?.efectivo_reportado)}</p></section>}
    </div>
  );
}

function AdminJourneyCard({ journey, onChanged }) {
  const [balance, setBalance] = useState(String(journey.saldo_inicial || ""));
  const [received, setReceived] = useState(String(journey.ultimo_corte?.efectivo_reportado || ""));
  const [note, setNote] = useState("");
  const action = async (callback) => { try { await callback(); await onChanged(); } catch (error) { addToast(error.message, "error"); } };
  const setOpening = () => action(async () => { await api(`/jornadas/${journey.id}/saldo-inicial`, { method: "PATCH", body: JSON.stringify({ saldo_inicial: balance }) }); addToast("Saldo inicial registrado", "success"); });
  const review = (expense, status) => action(async () => { await api(`/gastos/${expense.id}/revision`, { method: "PATCH", body: JSON.stringify({ estado: status }) }); });
  const close = () => action(async () => { await api(`/cortes/${journey.ultimo_corte.id}/cerrar`, { method: "POST", body: JSON.stringify({ efectivo_recibido: received, nota_cierre: note }) }); addToast("Corte cerrado", "success"); });
  const reopen = () => { const reason = window.prompt("Motivo de reapertura:"); if (reason) action(async () => { await api(`/cortes/${journey.ultimo_corte.id}/reabrir`, { method: "POST", body: JSON.stringify({ motivo: reason }) }); addToast("Jornada reabierta", "success"); }); };
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-blue-600">Vendedor</p><h3 className="text-xl font-black text-slate-900">{journey.vendedor?.nombre}</h3><p className="mt-1 text-xs font-semibold text-slate-500">{formatDate(journey.fecha)}</p></div><div className="flex flex-col items-end gap-2"><StatusBadge status={journey.estado} /><button onClick={() => downloadJourneyExcel(journey)} className="flex items-center gap-2 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-black text-emerald-800"><FaFileExcel /> Exportar Excel</button></div></div>
      <div className="mt-4 grid grid-cols-2 gap-3"><Stat label="35 lb" value={journey.totales.cilindros_35} /><Stat label="25 lb" value={journey.totales.cilindros_25} tone="amber" /><Stat label="Efectivo ventas" value={currency(journey.totales.efectivo_ventas)} tone="emerald" /><Stat label="Abonos tambos" value={currency(journey.totales.abonos_tambos)} tone="violet" /><Stat label="Abonos crédito" value={currency(journey.totales.abonos_credito)} tone="emerald" /><Stat label="Esperado" value={currency(journey.totales.efectivo_esperado)} tone="rose" /></div>
      <div className="mt-4 space-y-2">
        <p className="text-sm font-black text-slate-700">Ventas y clientes</p>
        {(journey.ventas || []).filter((sale) => sale.estado === "ACTIVA").map((sale) => (
          <div key={sale.id} className="rounded-xl border border-blue-100 bg-blue-50 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-black text-blue-950">{sale.cliente_nombre}</p>
                <p className="text-xs text-slate-600">{[sale.cliente_telefono, sale.cliente_ubicacion].filter(Boolean).join(" · ") || "Sin datos de contacto"}</p>
                <p className="mt-1 text-xs font-semibold text-slate-600">{saleProducts(sale)}</p>
              </div>
              <div className="text-right">
                <p className="font-black text-blue-950">{currency(sale.total_venta)}</p>
                <p className="text-xs text-slate-500">Efectivo {currency(sale.efectivo_recibido)}</p>
              </div>
            </div>
          </div>
        ))}
        {!(journey.ventas || []).some((sale) => sale.estado === "ACTIVA") && <p className="text-sm text-slate-400">Sin ventas registradas.</p>}
      </div>
      {!journey.saldo_confirmado_at && journey.estado === "ABIERTA" && <div className="mt-4 rounded-2xl bg-blue-50 p-4"><p className="mb-2 text-sm font-bold text-blue-950">Saldo inicial entregado</p><div className="flex gap-2"><input type="number" min="0" step="0.01" value={balance} onChange={(event) => setBalance(event.target.value)} className="min-w-0 flex-1 rounded-xl border px-3 py-2" /><button onClick={setOpening} className="rounded-xl bg-blue-950 px-4 font-bold text-white">Registrar</button></div></div>}
      <div className="mt-4 space-y-2"><p className="text-sm font-black text-slate-700">Gastos</p>{(journey.gastos || []).map((expense) => <div key={expense.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"><div><p className="text-sm font-bold">{expense.concepto} · {currency(expense.valor)}</p><StatusBadge status={expense.estado} /></div>{expense.estado === "PENDIENTE" && <div className="flex gap-2"><button onClick={() => review(expense, "APROBADO")} className="rounded-lg bg-emerald-100 p-2 text-emerald-700"><FaCheck /></button><button onClick={() => review(expense, "RECHAZADO")} className="rounded-lg bg-rose-100 p-2 text-rose-700"><FaTimes /></button></div>}</div>)}{!journey.gastos?.length && <p className="text-sm text-slate-400">Sin gastos reportados.</p>}</div>
      {journey.abonos?.length > 0 && <div className="mt-4 space-y-2"><p className="text-sm font-black text-slate-700">Abonos de tambos</p>{journey.abonos.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-violet-100 bg-violet-50 p-3"><div className="min-w-0"><p className="break-words text-sm font-bold text-slate-900">{item.prestamo?.cliente_nombre || "Cliente"}</p><p className="text-xs text-slate-500">{item.prestamo?.presentacion ? formatPresentation(item.prestamo.presentacion) : ""}{item.observacion ? ` · ${item.observacion}` : ""}</p></div><p className="shrink-0 font-black text-violet-800">{currency(item.monto)}</p></div>)}</div>}
      {journey.abonos_credito?.length > 0 && <div className="mt-4 space-y-2"><p className="text-sm font-black text-slate-700">Abonos a ventas al crédito</p>{journey.abonos_credito.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3"><div className="min-w-0"><p className="break-words text-sm font-bold text-slate-900">{item.venta?.cliente_nombre || "Cliente"}</p><p className="text-xs text-slate-500">Venta #{item.venta_id}{item.observacion ? ` · ${item.observacion}` : ""}</p></div><p className="shrink-0 font-black text-emerald-800">{currency(item.monto)}</p></div>)}</div>}
      {journey.estado === "ENVIADA" && <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="font-bold text-gray-800">Recibir efectivo</p><p className="text-xs text-gray-600">Vendedor reportó {currency(journey.ultimo_corte?.efectivo_reportado)}</p><input type="number" min="0" step="0.01" value={received} onChange={(event) => setReceived(event.target.value)} placeholder="Efectivo recibido" className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-3" /><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Justificación si existe diferencia" className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-3" rows="2" /><button onClick={close} className="mt-2 w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700">Recibir y cerrar</button></div>}
      {journey.estado === "CERRADA" && <div className="mt-4 rounded-2xl bg-slate-100 p-4"><p className="font-bold">Recibido: {currency(journey.ultimo_corte?.efectivo_recibido)}</p><p className={`text-sm font-bold ${Number(journey.ultimo_corte?.diferencia) < 0 ? "text-rose-600" : "text-emerald-700"}`}>Diferencia: {currency(journey.ultimo_corte?.diferencia)}</p><button onClick={reopen} className="mt-3 text-sm font-bold text-blue-700">Reabrir con autorización</button></div>}
    </article>
  );
}

function AdminHistory() {
  const today = todayInElSalvador();
  const initialFilters = {
    fechaInicio: `${today.slice(0, 8)}01`,
    fechaFin: today,
    idempleado: "",
    estado: "",
    tipoVenta: "",
    diferencia: "",
  };
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState({ jornadas: [], vendedores: [], resumen: {}, paginacion: {} });
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async (page = 1, values = filters) => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ pagina: String(page), limite: "20" });
      Object.entries(values).forEach(([key, value]) => { if (value) query.set(key, value); });
      const data = await api(`/admin/historial?${query.toString()}`);
      setResult(data);
      setExpandedId(null);
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // The initial query runs once; later filter changes are applied by the search button.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(1, initialFilters); }, []);

  const updateFilter = (key, value) => setFilters((previous) => ({ ...previous, [key]: value }));
  const reset = () => { setFilters(initialFilters); load(1, initialFilters); };
  const summary = result.resumen || {};
  const pagination = result.paginacion || {};

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-xl font-black text-slate-900">Buscar en el historial</h2>
          <p className="mt-1 text-sm text-slate-500">Consulte hasta un año por búsqueda. Para ver un solo día, seleccione la misma fecha en ambos campos.</p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="text-sm font-bold text-slate-700">Desde<input type="date" value={filters.fechaInicio} max={filters.fechaFin} onChange={(event) => updateFilter("fechaInicio", event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 font-normal" /></label>
          <label className="text-sm font-bold text-slate-700">Hasta<input type="date" value={filters.fechaFin} min={filters.fechaInicio} onChange={(event) => updateFilter("fechaFin", event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 font-normal" /></label>
          <label className="text-sm font-bold text-slate-700">Vendedor<select value={filters.idempleado} onChange={(event) => updateFilter("idempleado", event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-normal"><option value="">Todos los vendedores</option>{(result.vendedores || []).map((seller) => <option key={seller.idempleado} value={seller.idempleado}>{seller.nombre}{seller.estado ? "" : " (inactivo)"}</option>)}</select></label>
          <label className="text-sm font-bold text-slate-700">Estado<select value={filters.estado} onChange={(event) => updateFilter("estado", event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-normal"><option value="">Todos los estados</option><option value="ABIERTA">Abierta</option><option value="ENVIADA">Enviada</option><option value="CERRADA">Cerrada</option></select></label>
          <label className="text-sm font-bold text-slate-700">Tipo de venta<select value={filters.tipoVenta} onChange={(event) => updateFilter("tipoVenta", event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-normal"><option value="">Todos los tipos</option><option value="NORMAL">Normal</option><option value="SUBSIDIO">Subsidio</option><option value="CREDITO">Crédito</option><option value="MIXTA">Mixta</option></select></label>
          <label className="text-sm font-bold text-slate-700">Resultado de caja<select value={filters.diferencia} onChange={(event) => updateFilter("diferencia", event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-normal"><option value="">Cualquier resultado</option><option value="CON_DIFERENCIA">Con diferencia</option><option value="FALTANTE">Con faltante</option><option value="SOBRANTE">Con sobrante</option><option value="CUADRADO">Caja cuadrada</option></select></label>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row"><button onClick={() => load()} disabled={loading} className="w-full rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto">{loading ? "Buscando..." : "Buscar"}</button><button onClick={reset} disabled={loading} className="w-full rounded-lg border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50 sm:w-auto">Limpiar filtros</button></div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Jornadas" value={summary.jornadas || 0} />
        <Stat label="Monto vendido" value={currency(summary.ventas)} tone="amber" />
        <Stat label="Efectivo" value={currency(summary.efectivo)} tone="emerald" />
        <Stat label="Gastos aprobados" value={currency(summary.gastos)} tone="rose" />
        <div className="col-span-2 lg:col-span-1"><Stat label="Diferencia neta" value={currency(summary.diferencia)} tone={Number(summary.diferencia) < 0 ? "rose" : "blue"} /></div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md">
        <div className="flex items-center justify-between border-b p-5"><div><h2 className="text-xl font-black text-slate-900">Resultados</h2><p className="text-sm text-slate-500">{pagination.total || 0} jornadas encontradas</p></div><button onClick={() => load(pagination.pagina || 1)} className="rounded-xl border bg-white p-3 text-blue-800"><FaSyncAlt /></button></div>
        {loading ? <p className="p-10 text-center text-slate-500">Consultando historial...</p> : !result.jornadas?.length ? <div className="p-10 text-center text-slate-500"><FaReceipt className="mx-auto mb-3 text-3xl" />No hay jornadas que coincidan con los filtros.</div> : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-4">Fecha</th><th className="px-5 py-4">Vendedor</th><th className="px-5 py-4 text-center">35 lb</th><th className="px-5 py-4 text-center">25 lb</th><th className="px-5 py-4 text-right">Efectivo</th><th className="px-5 py-4 text-right">Gastos</th><th className="px-5 py-4 text-right">Diferencia</th><th className="px-5 py-4">Estado</th><th className="px-5 py-4"></th></tr></thead>
                <tbody className="divide-y">{result.jornadas.map((journey) => { const difference = journey.ultimo_corte?.estado === "CERRADO" ? Number(journey.ultimo_corte.diferencia) : null; return <tr key={journey.id} className="hover:bg-blue-50/40"><td className="whitespace-nowrap px-5 py-4 font-semibold">{formatDate(journey.fecha)}</td><td className="px-5 py-4 font-bold text-slate-900">{journey.vendedor?.nombre}</td><td className="px-5 py-4 text-center">{journey.totales.cilindros_35}</td><td className="px-5 py-4 text-center">{journey.totales.cilindros_25}</td><td className="px-5 py-4 text-right font-semibold">{currency(journey.totales.efectivo_ventas)}</td><td className="px-5 py-4 text-right">{currency(journey.totales.gastos_aprobados)}</td><td className={`px-5 py-4 text-right font-black ${difference < 0 ? "text-rose-600" : difference > 0 ? "text-amber-700" : "text-emerald-700"}`}>{difference == null ? "Pendiente" : currency(difference)}</td><td className="px-5 py-4"><StatusBadge status={journey.estado} /></td><td className="px-5 py-4"><button onClick={() => setExpandedId(expandedId === journey.id ? null : journey.id)} className="whitespace-nowrap font-black text-blue-700">{expandedId === journey.id ? "Ocultar" : "Ver detalle"}</button></td></tr>; })}</tbody>
              </table>
            </div>
            <div className="divide-y lg:hidden">{result.jornadas.map((journey) => { const difference = journey.ultimo_corte?.estado === "CERRADO" ? Number(journey.ultimo_corte.diferencia) : null; return <div key={journey.id} className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase text-blue-600">{formatDate(journey.fecha)}</p><p className="font-black text-slate-900">{journey.vendedor?.nombre}</p></div><StatusBadge status={journey.estado} /></div><div className="mt-3 grid grid-cols-2 gap-2 text-sm"><p>35 lb: <strong>{journey.totales.cilindros_35}</strong></p><p>25 lb: <strong>{journey.totales.cilindros_25}</strong></p><p>Efectivo: <strong>{currency(journey.totales.efectivo_ventas)}</strong></p><p>Diferencia: <strong>{difference == null ? "Pendiente" : currency(difference)}</strong></p></div><button onClick={() => setExpandedId(expandedId === journey.id ? null : journey.id)} className="mt-4 rounded-xl bg-blue-50 px-4 py-2 text-sm font-black text-blue-800">{expandedId === journey.id ? "Ocultar detalle" : "Ver detalle"}</button></div>; })}</div>
          </>
        )}
      </section>

      {expandedId && result.jornadas?.find((item) => item.id === expandedId) && <div><h2 className="mb-3 text-xl font-black text-slate-900">Detalle de la jornada</h2><AdminJourneyCard journey={result.jornadas.find((item) => item.id === expandedId)} onChanged={() => load(pagination.pagina || 1)} /></div>}

      {pagination.paginas > 1 && <div className="flex items-center justify-center gap-3"><button onClick={() => load(pagination.pagina - 1)} disabled={pagination.pagina <= 1 || loading} className="rounded-xl border bg-white px-4 py-2 font-bold disabled:opacity-40">Anterior</button><span className="text-sm font-bold text-slate-600">Página {pagination.pagina} de {pagination.paginas}</span><button onClick={() => load(pagination.pagina + 1)} disabled={pagination.pagina >= pagination.paginas || loading} className="rounded-xl border bg-white px-4 py-2 font-bold disabled:opacity-40">Siguiente</button></div>}
    </div>
  );
}

const saleProducts = (sale) => (sale.detalles || []).map((detail) => {
  const source = (detail.bodegas || [])
    .map((item) => `${item.bodega?.nombre || item.bodega?.codigo || "Bodega"}: ${item.cantidad}`)
    .join(" + ");
  return `${detail.cantidad} de ${formatPresentation(detail.presentacion)}${detail.producto?.nombre ? ` (${detail.producto.nombre})` : ""} · ${source || "Bodega sin asignación histórica"}`;
}).join(", ");

function SalesReportSection({ title, description, rows, summary, credit = false }) {
  return (
      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md">
      <div className="border-b bg-gray-50 p-4 sm:p-5"><h2 className="text-xl font-bold text-gray-800">{title}</h2><p className="text-sm text-gray-600">{description}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold"><span>{summary?.registros || 0} registros</span><span>Total: {currency(summary?.total)}</span><span>Efectivo: {currency(summary?.efectivo)}</span>{credit && <span className="text-blue-700">Crédito: {currency(summary?.credito)}</span>}</div></div>
      {!rows?.length ? <p className="p-8 text-center text-sm text-slate-500">No hay registros en este apartado.</p> : <>
        <div className="hidden overflow-x-auto xl:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Cliente y teléfono</th><th className="px-4 py-3">Qué se vendió</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3 text-right">Efectivo</th><th className="px-4 py-3 text-right">Subsidio</th>{credit && <th className="px-4 py-3 text-right">Crédito</th>}<th className="px-4 py-3">Vendedor</th></tr></thead><tbody className="divide-y">{rows.map((sale) => <tr key={sale.id}><td className="whitespace-nowrap px-4 py-4 font-semibold">{formatDate(sale.fecha)}</td><td className="px-4 py-4"><p className="font-black text-gray-900">{sale.cliente_nombre}</p><p className="text-xs text-gray-500">{sale.cliente_telefono || "Sin teléfono"}</p></td><td className="max-w-xs px-4 py-4 text-gray-600">{saleProducts(sale)}</td><td className="px-4 py-4 text-right font-bold">{currency(sale.total_venta)}</td><td className="px-4 py-4 text-right">{currency(sale.efectivo_recibido)}</td><td className="px-4 py-4 text-right">{currency(sale.monto_subsidio)}</td>{credit && <td className="px-4 py-4 text-right font-bold text-blue-700">{currency(sale.monto_credito)}</td>}<td className="px-4 py-4 font-semibold">{sale.vendedor?.nombre}</td></tr>)}</tbody></table></div>
        <div className="divide-y xl:hidden">{rows.map((sale) => <article key={sale.id} className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase text-blue-600">{formatDate(sale.fecha)}</p><h3 className="font-black text-slate-900">{sale.cliente_nombre}</h3><p className="text-sm text-slate-500">{sale.cliente_telefono || "Sin teléfono"}</p></div><p className="text-lg font-black">{currency(sale.total_venta)}</p></div><p className="mt-3 text-sm text-slate-600">{saleProducts(sale)}</p><div className="mt-3 grid grid-cols-2 gap-2 text-sm"><p>Efectivo: <strong>{currency(sale.efectivo_recibido)}</strong></p><p>Subsidio: <strong>{currency(sale.monto_subsidio)}</strong></p>{credit && <p>Crédito: <strong>{currency(sale.monto_credito)}</strong></p>}<p>Vendió: <strong>{sale.vendedor?.nombre}</strong></p></div></article>)}</div>
      </>}
    </section>
  );
}

function LoansReportSection({ loans = [], summary = {} }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-md">
      <div className="border-b border-violet-100 bg-violet-50 p-4 sm:p-5">
        <h2 className="text-xl font-bold text-gray-800">Tambos prestados</h2>
        <p className="text-sm text-gray-600">Clientes con tambos entregados, cantidades y saldo pendiente.</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
          <span>{summary.prestamos || 0} préstamos</span>
          <span>{summary.tambosPendientes || 0} tambos pendientes</span>
          <span className="text-violet-800">Por cobrar: {currency(summary.montoPendiente)}</span>
        </div>
      </div>
      {!loans.length ? <p className="p-8 text-center text-sm text-slate-500">No hay tambos prestados en este período.</p> : <>
        <div className="hidden overflow-x-auto xl:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Cliente y teléfono</th>
                <th className="px-4 py-3">Presentación</th>
                <th className="px-4 py-3">Bodega</th>
                <th className="px-4 py-3 text-right">Prestados</th>
                <th className="px-4 py-3 text-right">Pendientes</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Abonado</th>
                <th className="px-4 py-3 text-right">Saldo</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Vendedor</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loans.map((loan) => (
                <tr key={loan.id}>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold">{loan.fecha ? formatDate(String(loan.fecha).slice(0, 10)) : ""}</td>
                  <td className="px-4 py-4"><p className="font-black text-gray-900">{loan.cliente_nombre}</p><p className="text-xs text-gray-500">{loan.cliente_telefono || "Sin teléfono"}</p></td>
                  <td className="px-4 py-4">{formatPresentation(loan.presentacion)}</td>
                  <td className="px-4 py-4">{loan.bodega?.nombre || "Anterior sin bodega"}</td>
                  <td className="px-4 py-4 text-right">{loan.cantidad_original}</td>
                  <td className="px-4 py-4 text-right font-bold">{loan.cantidad_pendiente}</td>
                  <td className="px-4 py-4 text-right">{currency(loan.monto_pendiente)}</td>
                  <td className="px-4 py-4 text-right text-violet-700">{currency(loan.monto_abonado)}</td>
                  <td className="px-4 py-4 text-right font-black">{currency(loan.saldo)}</td>
                  <td className="px-4 py-4"><StatusBadge status={loan.estado} /></td>
                  <td className="px-4 py-4 font-semibold">{loan.vendedor?.nombre || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divide-y xl:hidden">
          {loans.map((loan) => (
            <article key={loan.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase text-violet-600">{loan.fecha ? formatDate(String(loan.fecha).slice(0, 10)) : ""}</p>
                  <h3 className="break-words font-black text-slate-900">{loan.cliente_nombre}</h3>
                  <p className="text-sm text-slate-500">{loan.cliente_telefono || "Sin teléfono"} · {formatPresentation(loan.presentacion)} · {loan.bodega?.nombre || "Anterior sin bodega"}</p>
                </div>
                <p className="shrink-0 text-lg font-black">{currency(loan.saldo)}</p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <p>Prestados: <strong>{loan.cantidad_original}</strong></p>
                <p>Pendientes: <strong>{loan.cantidad_pendiente}</strong></p>
                <p>Total: <strong>{currency(loan.monto_pendiente)}</strong></p>
                <p>Abonado: <strong className="text-violet-700">{currency(loan.monto_abonado)}</strong></p>
                <p>Estado: <StatusBadge status={loan.estado} /></p>
                <p>Vendió: <strong>{loan.vendedor?.nombre || ""}</strong></p>
              </div>
            </article>
          ))}
        </div>
      </>}
    </section>
  );
}

function TamboPaymentsReportSection({ payments = [], summary = {} }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-md">
      <div className="border-b border-violet-100 bg-violet-50 p-4 sm:p-5">
        <h2 className="text-xl font-bold text-gray-800">Abonos de tambos</h2>
        <p className="text-sm text-gray-600">Pagos recibidos por tambos pendientes, incluso sin venta de gas.</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
          <span>{summary.abonos || 0} abonos</span>
          <span className="text-violet-800">Total abonado: {currency(summary.totalAbonado)}</span>
        </div>
      </div>
      {!payments.length ? <p className="p-8 text-center text-sm text-slate-500">No hay abonos de tambos en este período.</p> : <>
        <div className="hidden overflow-x-auto xl:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Cliente y teléfono</th>
                <th className="px-4 py-3">Presentación</th>
                <th className="px-4 py-3 text-right">Monto</th>
                <th className="px-4 py-3">Vendedor</th>
                <th className="px-4 py-3">Observación</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold">{payment.fecha ? formatDate(String(payment.fecha).slice(0, 10)) : ""}</td>
                  <td className="px-4 py-4"><p className="font-black text-gray-900">{payment.cliente_nombre}</p><p className="text-xs text-gray-500">{payment.cliente_telefono || "Sin teléfono"}</p></td>
                  <td className="px-4 py-4">{payment.presentacion ? formatPresentation(payment.presentacion) : ""}</td>
                  <td className="px-4 py-4 text-right font-black text-violet-800">{currency(payment.monto)}</td>
                  <td className="px-4 py-4 font-semibold">{payment.vendedor?.nombre || ""}</td>
                  <td className="max-w-xs px-4 py-4 text-gray-600">{payment.observacion || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divide-y xl:hidden">
          {payments.map((payment) => (
            <article key={payment.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase text-violet-600">{payment.fecha ? formatDate(String(payment.fecha).slice(0, 10)) : ""}</p>
                  <h3 className="break-words font-black text-slate-900">{payment.cliente_nombre}</h3>
                  <p className="text-sm text-slate-500">{payment.cliente_telefono || "Sin teléfono"}{payment.presentacion ? ` · ${formatPresentation(payment.presentacion)}` : ""}</p>
                </div>
                <p className="shrink-0 text-lg font-black text-violet-800">{currency(payment.monto)}</p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <p>Vendió: <strong>{payment.vendedor?.nombre || ""}</strong></p>
                {payment.observacion && <p className="col-span-2">Nota: <strong>{payment.observacion}</strong></p>}
              </div>
            </article>
          ))}
        </div>
      </>}
    </section>
  );
}

function CreditPaymentsReportSection({ payments = [], summary = {} }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-md">
      <div className="border-b border-emerald-100 bg-emerald-50 p-4 sm:p-5">
        <h2 className="text-xl font-bold text-gray-800">Abonos a ventas al crédito</h2>
        <p className="text-sm text-gray-600">Pagos recibidos para reducir el saldo de ventas al crédito.</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
          <span>{summary.abonos || 0} abonos</span>
          <span className="text-emerald-800">Total abonado: {currency(summary.totalAbonado)}</span>
        </div>
      </div>
      {!payments.length ? <p className="p-8 text-center text-sm text-slate-500">No hay abonos de crédito en este período.</p> : (
        <div className="divide-y">
          {payments.map((payment) => (
            <article key={payment.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase text-emerald-700">{payment.fecha ? formatDate(String(payment.fecha).slice(0, 10)) : ""}</p>
                  <h3 className="break-words font-black text-slate-900">{payment.cliente_nombre}</h3>
                  <p className="text-sm text-slate-500">Venta #{payment.venta_id} · {payment.vendedor?.nombre || ""}</p>
                  {payment.observacion && <p className="mt-1 text-sm text-slate-600">{payment.observacion}</p>}
                </div>
                <p className="shrink-0 text-lg font-black text-emerald-800">{currency(payment.monto)}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function AdminSalesReport({ sellers = [] }) {
  const today = todayInElSalvador();
  const initialFilters = { fechaInicio: `${today.slice(0, 8)}01`, fechaFin: today, idempleado: "", q: "" };
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState({ ventas: [], creditos: [], prestamos: [], abonos: [], abonosCredito: [], vendedores: sellers, resumen: {} });
  const [loading, setLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [reportError, setReportError] = useState("");
  const load = async (values = filters) => {
    setLoading(true);
    setReportError("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const query = new URLSearchParams();
      Object.entries(values).forEach(([key, value]) => { if (value) query.set(key, value); });
      const data = await api(`/admin/reporte-ventas?${query.toString()}`, { signal: controller.signal });
      setResult(data);
      await downloadSalesReportExcel(data, values);
      setHasGenerated(true);
    } catch (error) {
      const message = error.name === "AbortError"
        ? "La consulta tardó demasiado. Revise la conexión e intente nuevamente."
        : error.message || "No se pudo generar el reporte de ventas.";
      setReportError(message);
      addToast(message, "error");
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };
  const updateFilter = (key, value) => setFilters((previous) => ({ ...previous, [key]: value }));

  return (
    <div className="space-y-5">
      <form onSubmit={(event) => { event.preventDefault(); load(filters); }} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-md sm:p-5"><div><h2 className="text-xl font-bold text-gray-800">Reporte de ventas</h2><p className="text-sm text-gray-600">Consulte clientes, teléfonos, pagos y el vendedor responsable.</p></div><div className="mt-5 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><label className="text-sm font-semibold text-gray-700">Desde<input type="date" value={filters.fechaInicio} max={filters.fechaFin} onChange={(event) => updateFilter("fechaInicio", event.target.value)} className="mt-1 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-3 font-normal focus:border-blue-500 focus:outline-none" /></label><label className="text-sm font-semibold text-gray-700">Hasta<input type="date" value={filters.fechaFin} min={filters.fechaInicio} onChange={(event) => updateFilter("fechaFin", event.target.value)} className="mt-1 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-3 font-normal focus:border-blue-500 focus:outline-none" /></label><label className="text-sm font-semibold text-gray-700">Vendedor<select value={filters.idempleado} onChange={(event) => updateFilter("idempleado", event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-3 font-normal"><option value="">Todos los vendedores</option>{(result.vendedores || []).map((seller) => <option key={seller.idempleado} value={seller.idempleado}>{seller.nombre}</option>)}</select></label><label className="text-sm font-semibold text-gray-700">Cliente o teléfono<input value={filters.q} onChange={(event) => updateFilter("q", event.target.value)} placeholder="Buscar cliente" className="mt-1 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-3 font-normal" /></label></div><button type="submit" aria-busy={loading} className="mt-4 w-full rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 sm:w-auto">{loading ? "Generando Excel…" : "Generar reporte en Excel"}</button></form>
      {reportError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{reportError}</div>}
      {loading ? <div role="status" className="rounded-2xl border border-blue-100 bg-white p-8 text-center font-semibold text-blue-700 shadow-md">Consultando ventas para el rango seleccionado…</div> : !hasGenerated ? <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600"><FaReceipt className="mx-auto mb-3 text-3xl text-blue-600" /><p className="font-semibold text-gray-800">Selecciona los filtros y pulsa “Generar reporte”.</p><p className="mt-1 text-sm">Los resultados aparecerán aquí.</p></div> : <>
        <SalesReportSection title="Ventas cobradas" description="Ventas sin saldo pendiente de crédito." rows={result.ventas} summary={result.resumen?.ventas} />
        <SalesReportSection title="Ventas al crédito" description="Ventas que contienen un monto pendiente a crédito." rows={result.creditos} summary={result.resumen?.creditos} credit />
        <LoansReportSection loans={result.prestamos || []} summary={result.resumen?.tambos || {}} />
        <TamboPaymentsReportSection payments={result.abonos || []} summary={result.resumen?.tambos || {}} />
        <CreditPaymentsReportSection payments={result.abonosCredito || []} summary={result.resumen?.creditosAbonos || {}} />
      </>}
    </div>
  );
}

function AdminCustomerLocations() {
  const [result, setResult] = useState({ ubicaciones: [] });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async (query = search) => {
    setLoading(true);
    try {
      setResult(await api(`/admin/ubicaciones?q=${encodeURIComponent(query)}`));
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(""); }, []);

  const startNew = () => setForm({
    codigo: "",
    nombre: "",
    telefono: "",
    direccion: "",
    maps_url: "",
    latitud: "",
    longitud: "",
    activo: true,
  });
  const startEdit = (item) => setForm({ ...item, latitud: item.latitud ?? "", longitud: item.longitud ?? "" });
  const update = (key, value) => setForm((previous) => (previous ? { ...previous, [key]: value } : previous));

  const save = async (event) => {
    event.preventDefault();
    if (!form?.nombre?.trim()) return addToast("El nombre del cliente es obligatorio", "error");
    setSaving(true);
    try {
      const isNew = !form.id;
      await api(isNew ? "/admin/ubicaciones" : `/admin/ubicaciones/${form.id}`, {
        method: isNew ? "POST" : "PUT",
        body: JSON.stringify(form),
      });
      addToast(isNew ? "Ubicación creada" : "Ubicación actualizada", "success");
      setForm(null);
      await load();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`¿Eliminar la ubicación de ${item.nombre}?`)) return;
    try {
      await api(`/admin/ubicaciones/${item.id}`, { method: "DELETE" });
      addToast("Ubicación eliminada", "success");
      await load();
    } catch (error) {
      addToast(error.message, "error");
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-md sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900">Ubicaciones de clientes</h2>
            <p className="text-sm text-slate-500">Administre las ubicaciones registradas para que los vendedores abran Google Maps o Waze. El catálogo oficial de clientes se consulta aparte; aquí solo se guardan sus ubicaciones.</p>
          </div>
          <button type="button" onClick={startNew} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"><FaPlus /> Nueva ubicación</button>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); load(search); }} className="mt-4 flex gap-2">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por código, nombre, teléfono o dirección" className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500" />
          <button type="submit" className="rounded-lg bg-blue-600 px-4 font-bold text-white hover:bg-blue-700"><FaSyncAlt /></button>
        </form>
      </section>

      {form && (
        <form onSubmit={save} className="rounded-2xl border border-blue-100 bg-white p-4 shadow-md sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black text-slate-900">{form.id ? "Editar ubicación" : "Nueva ubicación"}</h2>
            <button type="button" onClick={() => setForm(null)} className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"><FaTimes /></button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <label className="text-sm font-semibold text-slate-700">Código<input value={form.codigo} onChange={(event) => update("codigo", event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold text-slate-700">Nombre del cliente *<input required value={form.nombre} onChange={(event) => update("nombre", event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold text-slate-700">Teléfono<input value={form.telefono || ""} onChange={(event) => update("telefono", event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Dirección<input value={form.direccion || ""} onChange={(event) => update("direccion", event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold text-slate-700">Latitud<input value={form.latitud} onChange={(event) => update("latitud", event.target.value)} placeholder="13.123456" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold text-slate-700">Longitud<input value={form.longitud} onChange={(event) => update("longitud", event.target.value)} placeholder="-89.123456" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2 xl:col-span-3">Enlace de Google Maps<input value={form.maps_url || ""} onChange={(event) => update("maps_url", event.target.value)} placeholder="https://maps.app.goo.gl/..." className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={Boolean(form.activo)} onChange={(event) => update("activo", event.target.checked)} /> Mostrar a los vendedores</label>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50">{saving ? "Guardando..." : "Guardar ubicación"}</button>
          </div>
        </form>
      )}

      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-md sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-black text-slate-900">Directorio ({result.ubicaciones?.length || 0})</h2>
          <button type="button" onClick={() => load()} className="rounded-xl border bg-white p-3 text-blue-800"><FaSyncAlt /></button>
        </div>
        {loading ? <p className="py-10 text-center text-slate-500">Consultando ubicaciones...</p> : !result.ubicaciones?.length ? <div className="py-10 text-center text-slate-500"><FaMapMarkerAlt className="mx-auto mb-3 text-3xl" />No hay ubicaciones registradas.</div> : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {result.ubicaciones.map((item) => {
              const links = buildLocationLinks({ ...item, maps_url: item.maps_url, direccion: item.direccion, nombre: item.nombre });
              return (
                <article key={item.id} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-black text-slate-900">{item.nombre}</p>
                      <p className="text-xs font-semibold text-blue-600">{item.codigo || "Sin código"} · {item.telefono || "Sin teléfono"}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${item.activo ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{item.activo ? "Activa" : "Inactiva"}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{item.direccion || "Sin dirección"}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {links.google && <a href={links.google} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100">Google Maps</a>}
                    {links.waze && <a href={links.waze} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100">Waze</a>}
                    <button type="button" onClick={() => startEdit(item)} className="ml-auto rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"><FaEdit className="mr-1 inline" /> Editar</button>
                    <button type="button" onClick={() => remove(item)} className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"><FaTrash /></button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function WarehouseConfiguration({ context, onSaved }) {
  const [rows, setRows] = useState(() => (context.bodegas || []).map((warehouse) => ({
    id: warehouse.id,
    codigo: warehouse.codigo,
    nombre: warehouse.nombre,
    activo: Boolean(warehouse.activo),
    idempleados: (context.sellerBalances || []).filter((seller) => seller.bodegas_ids?.includes(Number(warehouse.id))).map((seller) => Number(seller.idempleado)),
  })));
  const [saving, setSaving] = useState(false);

  const update = (index, field, value) => setRows((previous) => previous.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
  const toggleSeller = (index, employeeId, checked) => setRows((previous) => previous.map((item, itemIndex) => {
    if (itemIndex !== index) return item;
    const selected = new Set(item.idempleados || []);
    if (checked) selected.add(Number(employeeId));
    else selected.delete(Number(employeeId));
    return { ...item, idempleados: [...selected] };
  }));

  const save = async () => {
    if (!rows.some((item) => item.activo)) return addToast("Deje al menos una bodega activa", "error");
    setSaving(true);
    try {
      const savedContext = await api("/admin/bodegas", {
        method: "PUT",
        body: JSON.stringify({ bodegas: rows }),
      });
      addToast("Bodegas y accesos guardados", "success");
      setRows((savedContext.bodegas || []).map((warehouse) => ({
        id: warehouse.id,
        codigo: warehouse.codigo,
        nombre: warehouse.nombre,
        activo: Boolean(warehouse.activo),
        idempleados: (savedContext.sellerBalances || []).filter((seller) => seller.bodegas_ids?.includes(Number(warehouse.id))).map((seller) => Number(seller.idempleado)),
      })));
      await onSaved();
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-md sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900">Bodegas y acceso de vendedores</h2>
          <p className="text-sm text-slate-600">Asigne una o varias bodegas a cada vendedor. En la venta solo verá las bodegas autorizadas.</p>
        </div>
        <button type="button" onClick={() => setRows((previous) => [...previous, { codigo: `BOD-${previous.length + 1}`, nombre: "", activo: true, idempleados: [] }])} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"><FaPlus /> Agregar bodega</button>
      </div>
      {!rows.length && <p className="rounded-xl border border-dashed p-5 text-sm text-slate-500">Todavía no hay bodegas configuradas. Agregue las bodegas antes de repartir el inventario inicial.</p>}
      <div className="grid gap-3 xl:grid-cols-2">
        {rows.map((warehouse, index) => (
          <article key={warehouse.id || `new-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(110px,0.45fr)_1fr_auto]">
              <label className="text-xs font-bold text-slate-600">Código
                <input value={warehouse.codigo} onChange={(event) => update(index, "codigo", event.target.value.toUpperCase())} maxLength={40} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-bold text-slate-600">Nombre
                <input value={warehouse.nombre} onChange={(event) => update(index, "nombre", event.target.value)} maxLength={120} placeholder="Ej. Bodega central" className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" />
              </label>
              <label className="flex items-end gap-2 pb-2 text-xs font-bold text-slate-600"><input type="checkbox" checked={warehouse.activo} onChange={(event) => update(index, "activo", event.target.checked)} /> Activa</label>
            </div>
            <div className="mt-4 border-t border-slate-200 pt-3">
              <p className="mb-2 text-xs font-black uppercase tracking-wide text-slate-600">Vendedores autorizados</p>
              {!context.sellerBalances?.length ? <p className="text-sm text-slate-500">No hay vendedores activos en esta sucursal.</p> : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {context.sellerBalances.map((seller) => (
                    <label key={seller.idempleado} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700">
                      <input type="checkbox" checked={(warehouse.idempleados || []).includes(Number(seller.idempleado))} disabled={!warehouse.activo} onChange={(event) => toggleSeller(index, seller.idempleado, event.target.checked)} />
                      <span className="truncate">{seller.nombre}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <button type="button" onClick={() => setRows((previous) => previous.filter((_, itemIndex) => itemIndex !== index))} className="mt-3 text-xs font-bold text-rose-700 hover:text-rose-900">Quitar de la configuración</button>
          </article>
        ))}
      </div>
      <button type="button" onClick={save} disabled={saving || !rows.length} className="rounded-lg bg-blue-700 px-5 py-3 font-bold text-white hover:bg-blue-800 disabled:opacity-50">{saving ? "Guardando..." : "Guardar bodegas y accesos"}</button>
      <p className="text-xs text-slate-500">Al quitar una bodega usada, se conserva el historial; deja de aparecer para nuevas ventas.</p>
    </section>
  );
}

function AdminView({ context, reloadContext, initialView = "daily" }) {
  const [view, setView] = useState(initialView);
  const [date, setDate] = useState(todayInElSalvador());
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = async () => { setLoading(true); try { const result = await api(`/admin/jornadas?fecha=${date}`); setJourneys(result.jornadas || []); } catch (error) { addToast(error.message, "error"); } finally { setLoading(false); } };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [date]);
  const totals = journeys.reduce((result, item) => ({ sellers: result.sellers + 1, sales: result.sales + Number(item.totales.ventas), cash: result.cash + Number(item.totales.efectivo_ventas), closed: result.closed + (item.estado === "CERRADA" ? 1 : 0) }), { sellers: 0, sales: 0, cash: 0, closed: 0 });
  return (
    <div className="space-y-5">
      {!context.inventario_bodegas_configurado && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-black">Configuración inicial de bodegas pendiente</p><p className="mt-1">Configure las bodegas y autorice a los vendedores. Después distribuya el inventario actual en Control de cilindros.</p><a href="/dashboard/gas/bodegas" className="mt-2 mr-4 inline-block font-black text-blue-700 underline">Abrir configuración de bodegas</a><a href="/dashboard/gas/inventario" className="mt-2 inline-block font-black text-blue-700 underline">Ir a distribuir inventario</a></div>}
      <section className="rounded-2xl bg-blue-600 p-4 text-white shadow-md sm:p-6"><div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-end md:justify-between"><div className="min-w-0"><p className="font-semibold text-blue-100">Control de caja</p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">Panel de administración</h1><p className="mt-2 text-sm text-blue-100">Revise la operación diaria, bodegas, historial y reportes.</p></div>{view === "daily" && <label className="block shrink-0 text-sm font-semibold">Fecha<input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 block max-w-full rounded-lg border-0 px-3 py-3 text-gray-900" /></label>}</div><div className="mt-5 grid grid-cols-1 gap-1 rounded-xl bg-blue-700/60 p-1 sm:inline-flex sm:w-auto sm:flex-wrap"><button onClick={() => setView("daily")} className={`w-full rounded-lg px-4 py-3 text-sm font-bold sm:w-auto ${view === "daily" ? "bg-white text-blue-700" : "text-white hover:bg-white/10"}`}>Operación diaria</button><button onClick={() => setView("warehouses")} className={`w-full rounded-lg px-4 py-3 text-sm font-bold sm:w-auto ${view === "warehouses" ? "bg-white text-blue-700" : "text-white hover:bg-white/10"}`}>Bodegas</button><button onClick={() => setView("history")} className={`w-full rounded-lg px-4 py-3 text-sm font-bold sm:w-auto ${view === "history" ? "bg-white text-blue-700" : "text-white hover:bg-white/10"}`}>Historial</button><button onClick={() => setView("sales")} className={`w-full rounded-lg px-4 py-3 text-sm font-bold sm:w-auto ${view === "sales" ? "bg-white text-blue-700" : "text-white hover:bg-white/10"}`}>Reporte de ventas</button><button onClick={() => setView("locations")} className={`w-full rounded-lg px-4 py-3 text-sm font-bold sm:w-auto ${view === "locations" ? "bg-white text-blue-700" : "text-white hover:bg-white/10"}`}>Ubicaciones GPS</button></div></section>
      {view === "daily" ? <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Vendedores activos" value={totals.sellers} /><Stat label="Monto vendido" value={currency(totals.sales)} tone="amber" /><Stat label="Efectivo ventas" value={currency(totals.cash)} tone="emerald" /><Stat label="Cortes cerrados" value={`${totals.closed}/${totals.sellers}`} tone="rose" /></div>
        <OperationalConfiguration context={context} onSaved={reloadContext} />
        <ProductConfiguration context={context} onSaved={reloadContext} />
        <div className="flex items-center justify-between"><h2 className="text-xl font-black text-slate-900">Jornadas del día</h2><button onClick={load} className="rounded-xl border bg-white p-3 text-blue-800"><FaSyncAlt /></button></div>
        {loading ? <p className="py-10 text-center text-slate-500">Cargando jornadas...</p> : <div className="grid gap-5 xl:grid-cols-2">{journeys.map((journey) => <AdminJourneyCard key={journey.id} journey={journey} onChanged={load} />)}{!journeys.length && <div className="rounded-3xl border border-dashed bg-white p-10 text-center text-slate-500 xl:col-span-2"><FaUser className="mx-auto mb-3 text-3xl" />Los vendedores todavía no han ingresado para generar sus jornadas.</div>}</div>}
      </> : view === "warehouses" ? <WarehouseConfiguration context={context} onSaved={reloadContext} /> : view === "history" ? <AdminHistory /> : view === "sales" ? <AdminSalesReport sellers={context.sellerBalances || []} /> : <AdminCustomerLocations />}
    </div>
  );
}

export default function GasControl({ user, hasHaciendaToken, haciendaStatus, initialView = "daily" }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [context, setContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const loadContext = async () => { setLoading(true); try { setContext(await api("/contexto")); } catch (error) { addToast(error.message, "error"); } finally { setLoading(false); } };
  useEffect(() => { loadContext(); }, []);
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 text-gray-800">
      <Sidebar sidebarOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur"><Navbar user={user} hasHaciendaToken={hasHaciendaToken} haciendaStatus={haciendaStatus} onToggleSidebar={() => setSidebarOpen((open) => !open)} sidebarOpen={sidebarOpen} /></div>
        <main className="flex-1 overflow-y-auto"><div className="mx-auto max-w-7xl p-4 md:p-6">{loading || !context ? <div className="p-10 text-center">Cargando módulo...</div> : context.role === "admin" ? <AdminView context={context} reloadContext={loadContext} initialView={initialView} /> : <SellerView context={context} />}</div><Footer /></main>
      </div>
    </div>
  );
}
