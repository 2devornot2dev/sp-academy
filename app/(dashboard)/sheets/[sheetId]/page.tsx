import { getSheet } from "@/app/actions/spoon-sheet-actions";
import { SingleSheetPage } from "@/components/sheets/single-sheet-page";

interface Params {
    params: Promise<{
        sheetId: string;
    }>
}

export default async function Page({params}: Params) {
 const { sheetId } = await params

 const sheet = await getSheet(sheetId)

 return <SingleSheetPage sheet={sheet} />
}