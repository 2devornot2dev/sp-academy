import { type UserSheets } from "@/app/actions/spoon-sheet-actions";

type Props = {
  sheets: UserSheets;
};

export function SpoonSheetsWrapper({ sheets }: Props) {
  return <main>Sheets Wrapper</main>;
}