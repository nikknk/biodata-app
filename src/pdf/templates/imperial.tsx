import type { BiodataData } from "@/lib/biodata";
import type { DocLabels } from "../labels";
import { DarkPremiumDocument, type DarkColorway } from "./dark-premium";

/** Imperial — royal purple velvet with gold scrollwork, lanterns and mandala. */
const colorway: DarkColorway = {
  bg: "#2b1240",
  pattern: "#3a1d55",
  gold: "#c99436",
  goldBright: "#ecc76f",
  cream: "#f5ead3",
  muted: "#b89b6e",
  motif: "paisley",
  lanterns: true,
  mandalaHeader: true,
};

export function ImperialTemplate({
  data,
  labels,
  qr,
}: {
  data: BiodataData;
  labels: DocLabels;
  qr?: string;
}) {
  return <DarkPremiumDocument data={data} labels={labels} qr={qr} cw={colorway} />;
}
