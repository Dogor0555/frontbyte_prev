"use client";

import { useEffect, useRef, useState } from "react";
import { FaClock, FaRegCalendarAlt } from "react-icons/fa";
import { obtenerFechaHoraElSalvador } from "@/lib/dte/fechaHoraEmision";

export default function FechaHoraEmision({ onFechaHoraChange }) {
  const [fechaEmision, setFechaEmision] = useState("");
  const [horaEmision, setHoraEmision] = useState("");
  const [fechaMaxima, setFechaMaxima] = useState("");
  const modificadoRef = useRef(false);
  const fechaInicialNotificadaRef = useRef(false);
  const onFechaHoraChangeRef = useRef(onFechaHoraChange);

  useEffect(() => {
    onFechaHoraChangeRef.current = onFechaHoraChange;
  }, [onFechaHoraChange]);

  useEffect(() => {
    const actualizarFechaHora = () => {
      if (modificadoRef.current) return;

      const actual = obtenerFechaHoraElSalvador();
      setFechaEmision(actual.fechaEmision);
      setHoraEmision(actual.horaEmision);
      setFechaMaxima(actual.fechaEmision);

      if (!fechaInicialNotificadaRef.current) {
        fechaInicialNotificadaRef.current = true;
        onFechaHoraChangeRef.current?.({
          fechaEmision: `${actual.fechaEmision}T00:00:00Z`,
          horaEmision: actual.horaEmision,
          modificado: false,
        });
      }
    };

    actualizarFechaHora();
    const intervalo = setInterval(actualizarFechaHora, 1000);
    return () => clearInterval(intervalo);
  }, []);

  const handleFechaChange = (event) => {
    const nuevaFecha = event.target.value;
    modificadoRef.current = true;
    setFechaEmision(nuevaFecha);
    onFechaHoraChangeRef.current?.({
      fechaEmision: `${nuevaFecha}T00:00:00Z`,
      horaEmision,
      modificado: true,
    });
  };

  const handleHoraChange = (event) => {
    const nuevaHora = event.target.value;
    modificadoRef.current = true;
    setHoraEmision(nuevaHora);
    onFechaHoraChangeRef.current?.({
      fechaEmision: `${fechaEmision}T00:00:00Z`,
      horaEmision: nuevaHora,
      modificado: true,
    });
  };

  const horaMaxima = fechaEmision === fechaMaxima ? obtenerFechaHoraElSalvador().horaEmision : undefined;

  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-gray-900">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-medium" htmlFor="fechaEmision">
          <FaRegCalendarAlt className="text-emerald-600" />
          Fecha
          <input
            type="date"
            id="fechaEmision"
            value={fechaEmision}
            max={fechaMaxima}
            onChange={handleFechaChange}
            required
            className="rounded border border-emerald-300 bg-white p-1 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium" htmlFor="horaEmision">
          <FaClock className="text-emerald-600" />
          Hora
          <input
            type="time"
            id="horaEmision"
            value={horaEmision}
            max={horaMaxima}
            onChange={handleHoraChange}
            step="1"
            required
            className="rounded border border-emerald-300 bg-white p-1 text-sm"
          />
        </label>
      </div>
      <p className="mt-1 text-[11px] text-emerald-800">
        Sin cambios, se usa la fecha y hora actual al guardar.
      </p>
    </div>
  );
}
