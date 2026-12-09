import { UserSheet } from "@/app/actions/spoon-sheet-actions"

interface SheetProps {
    sheet: UserSheet
}

export async function SingleSheetPage({sheet}: SheetProps) {
    return (
        <main>
            Single Sheet Page: {sheet?.id}
        </main>
    )
}