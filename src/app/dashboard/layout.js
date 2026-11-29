// src/app/dashboard/layout.js
"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import FloatingChat from "./components/FloatingChat";
import ToastContainer from "./components/Toast";
import { initSidebarState, onSidebarChange } from "./components/sidebarState";

export default function DashboardLayout({ children, modal }) {
  const [user, setUser] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setSidebarCollapsed(initSidebarState());
    const unsub = onSidebarChange((val) => setSidebarCollapsed(val));
    return unsub;
  }, []);

  useEffect(() => {
    const empleado = localStorage.getItem("empleado");
    if (empleado) {
      const parsedEmployee = JSON.parse(empleado);
      setUser(parsedEmployee);
      if (parsedEmployee?.rol === "vendedorgas" && pathname !== "/dashboard/gas") {
        router.replace("/dashboard/gas");
      }
    }
  }, [pathname, router]);

  const showChat = !pathname?.includes("/soporte") && user?.rol !== "vendedorgas";

  return (
    <div className={`relative min-h-screen transition-all duration-300 md:pl-64 ${sidebarCollapsed ? 'md:!pl-16' : ''}`}>
      {children}
      {modal ?? null}
      {showChat && user && <FloatingChat user={user} />}
      <ToastContainer />
    </div>
  );
}
