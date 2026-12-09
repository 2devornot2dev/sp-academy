interface Params {
    params: Promise<{
        sheetId: string;
    }>
}

export default async function Page({params}: Params) {
 const { sheetId } = await params
}