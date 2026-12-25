import { requireStoreRole } from "@/lib/auth/authorization";
import BackupRestorePanel from "@/components/admin/backup-restore-panel";

export const dynamic = "force-dynamic";

export default async function BackupPage() {
  await requireStoreRole(["store_admin"]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Backup & Restore</h1>
        <p className="mt-1 text-xs text-muted-foreground">Cadangkan dan pulihkan data Costa Commerce dengan aman.</p>
      </div>
      <BackupRestorePanel />
    </div>
  );
}
