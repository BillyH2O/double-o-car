import { AdminProtection } from "@/components/admin/AdminProtection"
import { ADMIN_THEME_SCRIPT } from "@/components/admin/shell/useAdminTheme"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {/* Thème posé avant le rendu : pas de flash clair/sombre */}
      <script dangerouslySetInnerHTML={{ __html: ADMIN_THEME_SCRIPT }} />
      <div className="admin-root min-h-dvh antialiased">
        <AdminProtection>{children}</AdminProtection>
      </div>
    </>
  )
}
