import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkAuthStatus } from "../../../services/auth";
import { checkPermissionAndRedirect } from "../../components/authorization";
import InventoryControl from "./inventoryControl";

export default async function GasInventoryPage() {
  await checkPermissionAndRedirect("Gas - Inventario", {
    allowAdministration: false,
  });

  const cookieStore = await cookies();
  const cookie = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");
  const authStatus = await checkAuthStatus(cookie);

  if (!authStatus.isAuthenticated || !authStatus.user) {
    redirect("/auth/login");
  }
  if (String(authStatus.user.rol || "").toLowerCase() !== "admin") {
    redirect("/dashboard/unauthorized");
  }

  return (
    <InventoryControl
      user={authStatus.user}
      hasHaciendaToken={authStatus.hasHaciendaToken}
      haciendaStatus={authStatus.haciendaStatus}
    />
  );
}
