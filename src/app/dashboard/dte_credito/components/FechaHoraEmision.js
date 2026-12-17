"use client";
import { useState, useEffect, useRef } from "react";
import { FaRegCalendarAlt, FaClock } from "react-icons/fa";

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

      const ahora = new Date();
      const salvadorTime = new Date(ahora.getTime() - (6 * 60 * 60 * 1000));

      const fecha = salvadorTime.toISOString().split('T')[0];

      const horas = String(salvadorTime.getUTCHours()).padStart(2, '0');
      const minutos = String(salvadorTime.getUTCMinutes()).padStart(2, '0');
      const segundos = String(salvadorTime.getUTCSeconds()).padStart(2, '0');
      const hora = `${horas}:${minutos}:${segundos}`;

      setFechaEmision(fecha);
      setHoraEmision(hora);
      setFechaMaxima(fecha);

      if (!fechaInicialNotificadaRef.current) {
        fechaInicialNotificadaRef.current = true;
        onFechaHoraChangeRef.current?.({
          fechaEmision: `${fecha}T00:00:00Z`,
          horaEmision: hora,
          modificado: false,
        });
      }
    };

    actualizarFechaHora();
    const intervalo = setInterval(actualizarFechaHora, 1000);
    return () => clearInterval(intervalo);
  }, []);

  const handleFechaChange = (e) => {
    const nuevaFecha = e.target.value;
    modificadoRef.current = true;
    setFechaEmision(nuevaFecha);
    
    if (onFechaHoraChange) {
      onFechaHoraChange({
        fechaEmision: `${nuevaFecha}T00:00:00Z`,
        horaEmision: horaEmision,
        modificado: true,
      });
    }
  };

  const handleHoraChange = (e) => {
    const nuevaHora = e.target.value;
    modificadoRef.current = true;
    setHoraEmision(nuevaHora);
    
    if (onFechaHoraChange) {
      onFechaHoraChange({
        fechaEmision: `${fechaEmision}T00:00:00Z`,
        horaEmision: nuevaHora,
        modificado: true,
      });
    }
  };

  return (
    <div className="flex items-center space-x-4 p-3 rounded-lg">
      <div className="flex items-center">
        <FaRegCalendarAlt className="text-green-600 mr-2" />
        <label htmlFor="fechaEmision" className="text-sm font-medium text-green-800 mr-2">
          Fecha:
        </label>
        <input
          type="date"
          id="fechaEmision"
          value={fechaEmision}
          onChange={handleFechaChange}
          max={fechaMaxima}
          required
          className="p-1 border border-green-300 rounded text-sm"
        />
      </div>
      
      <div className="flex items-center">
        <FaClock className="text-green-600 mr-2" />
        <label htmlFor="horaEmision" className="text-sm font-medium text-green-800 mr-2">
          Hora:
        </label>
        <input
          type="time"
          id="horaEmision"
          value={horaEmision}
          onChange={handleHoraChange}
          step="1"
          required
          className="p-1 border border-green-300 rounded text-sm"
        />
      </div>
    </div>
  );
}
