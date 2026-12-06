import type { BiodataData } from "@/lib/biodata";
import type { DocLabels } from "../labels";
import { DarkPremiumDocument, type DarkColorway } from "./dark-premium";

/** Sindoor — deep ceremonial maroon with zari gold and a lace hem. */
const colorway: DarkColorway = {
  bg: "#4a0d16",
  pattern: "#571423",
  gold: "#cd9c3d",
  goldBright: "#f0cd75",
  cream: "#f8eed7",
  muted: "#c2a074",
  motif: "floral",
  laceBottom: true,
};

export function SindoorTemplate({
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
