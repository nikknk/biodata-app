import type { BiodataData } from "@/lib/biodata";
import type { DocLabels } from "../labels";
import { DarkPremiumDocument, type DarkColorway } from "./dark-premium";

/** Firuza — deep turquoise-teal with cream-gold jaali lattice. */
const colorway: DarkColorway = {
  bg: "#0d3237",
  pattern: "#174449",
  gold: "#c9a545",
  goldBright: "#eed489",
  cream: "#f2eedd",
  muted: "#a8b39a",
  motif: "jaali",
  mandalaHeader: true,
  laceBottom: true,
};

export function FiruzaTemplate({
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
