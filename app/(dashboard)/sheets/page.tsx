import { getAllSheets } from "@/app/actions/spoon-sheet-actions";
import { SpoonSheetsWrapper } from "@/components/sheets/sheets-wrapper";

export default async function Page() {
  const sheets = await getAllSheets();
  return (
    <>
      <SpoonSheetsWrapper sheets={sheets} />
    </>
  );
}
