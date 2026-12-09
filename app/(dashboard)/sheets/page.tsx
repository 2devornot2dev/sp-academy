// app/sheets/page.tsx
import { getAllSheets } from "@/app/actions/spoon-sheet-actions";
import { SpoonSheetsWrapper } from "@/components/sheets/sheets-wrapper";
import { requireUser } from "@/lib/auth-guard";


export default async function Page() {
  const sheets = await getAllSheets();
  const user = await requireUser()

  // Optional: pass currentUserId from your session so user sees their own completion status
  const currentUserId = user.id

  return <SpoonSheetsWrapper sheets={sheets} currentUserId={currentUserId} />;
}