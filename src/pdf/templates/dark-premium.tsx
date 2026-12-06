/**
 * Shared builder for the premium dark jewel-tone templates.
 * One layout engine parameterized by colorway — the templates differ in
 * palette and signature ornaments, not in structure, so print quality
 * and text readability stay consistent across all three.
 *
 * Design-control behavior (documented in issue #5):
 * - accentPalette: inert — the gold/cream roles are intrinsic to dark themes
 *   (palette primaries are mid-dark tones that fail contrast on dark paper)
 * - pageBackground: inert — inverted cream text requires the dark paper
 * - bgTexture: inert — each colorway carries its own intrinsic lattice
 * - pageBorder: inert — the intrinsic ornamental frame is part of the design
 * - fontPair + density: honored as usual
 */
import { Document, Page, Text, View, Image } from "@react-pdf/renderer";
import type { BiodataData } from "@/lib/biodata";
import type { DocLabels } from "../labels";
import { buildSections } from "../rows";
import {
  FieldRow,
  PhotoFrame,
  scriptFont,
  IconMark,
  titleFor,
  resolveTheme,
  photoWidth,
  type Theme,
} from "../components";
import {
  CornerFlourishes,
  OrnamentDivider,
  Mandala,
  PatternLattice,
  LaceBorder,
  HangingDrops,
} from "../ornaments";
import type { Style } from "@react-pdf/types";

export interface DarkColorway {
  /** Deep page background. */
  bg: string;
  /** Tone-on-tone lattice shade (slightly lighter than bg). */
  pattern: string;
  /** Primary ornament gold. */
  gold: string;
  /** Brighter gold for headings/keylines. */
  goldBright: string;
  /** Body text cream. */
  cream: string;
  /** Muted cream/tan for secondary text. */
  muted: string;
  /** Pattern motif variant. */
  motif: "paisley" | "floral" | "jaali";
  /** Signature ornaments. */
  lanterns?: boolean;
  laceBottom?: boolean;
  mandalaHeader?: boolean;
  /** Intrinsic frame: double gold keyline inset. */
  frameInset?: number;
}

/** Gold heading + tapering underline with end diamonds — premium section head. */
function DarkSectionHeading({
  title,
  gold,
  font,
  scale = 1,
  marginTop = 13,
}: {
  title: string;
  gold: string;
  font?: string;
  scale?: number;
  marginTop?: number;
}) {
  return (
    <View wrap={false} style={{ marginTop, marginBottom: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View
          style={{
            width: 4.5,
            height: 4.5,
            backgroundColor: gold,
            transform: "rotate(45deg)",
          }}
        />
        <Text
          style={{
            fontSize: 10.5 * scale,
            color: gold,
            letterSpacing: 1.6,
            fontWeight: 700,
            ...(font ? { fontFamily: font } : {}),
          }}
        >
          {title.toUpperCase()}
        </Text>
      </View>
      <View
        style={{
          marginTop: 3,
          height: 0.8,
          backgroundColor: gold,
          opacity: 0.55,
          width: "100%",
        }}
      />
    </View>
  );
}

function resolveDarkTheme(
  data: BiodataData,
  labels: DocLabels,
  cw: DarkColorway,
): Theme {
  const base = resolveTheme(data, {
    primary: cw.goldBright,
    accent: cw.gold,
    ink: cw.cream,
    muted: cw.muted,
    headingFont: labels.fonts.heading,
    textFont: labels.fonts.text,
    valueFont: labels.fonts.value,
  });
  // accentPalette is inert for dark themes — restore intrinsic golds while
  // keeping resolveTheme's font-pair and density handling.
  return { ...base, primary: cw.goldBright, accent: cw.gold };
}

/** Fixed per-page decorative layer — repeated on every page by react-pdf. */
function DarkDecoration({
  cw,
  showMandala,
}: {
  cw: DarkColorway;
  showMandala?: boolean;
}) {
  const inset = cw.frameInset ?? 10;
  return (
    <>
      <View fixed style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
        <PatternLattice color={cw.pattern} variant={cw.motif} />
      </View>
      {/* intrinsic double keyline frame */}
      <View
        fixed
        style={{
          position: "absolute",
          top: inset,
          left: inset,
          right: inset,
          bottom: inset,
          border: `1pt solid ${cw.gold}`,
          opacity: 0.9,
        }}
      />
      <View
        fixed
        style={{
          position: "absolute",
          top: inset + 3,
          left: inset + 3,
          right: inset + 3,
          bottom: inset + 3,
          border: `0.5pt solid ${cw.gold}`,
          opacity: 0.6,
        }}
      />
      <View fixed>
        <CornerFlourishes color={cw.gold} inset={inset + 5} size={80} />
      </View>
      {cw.laceBottom && (
        <View fixed style={{ position: "absolute", bottom: 13, left: 14, right: 14, alignItems: "center" }}>
          <LaceBorder color={cw.gold} width={540} height={15} />
        </View>
      )}
      {cw.lanterns && (
        <>
          <View fixed style={{ position: "absolute", top: 10, left: 84 }}>
            <HangingDrops color={cw.gold} count={3} spread={44} />
          </View>
          <View fixed style={{ position: "absolute", top: 10, right: 84 }}>
            <HangingDrops color={cw.gold} count={3} spread={44} />
          </View>
        </>
      )}
      {showMandala && cw.mandalaHeader && (
        <View fixed style={{ position: "absolute", top: -40, left: 0, right: 0, alignItems: "center" }}>
          <Mandala color={cw.pattern} size={190} opacity={0.9} />
        </View>
      )}
    </>
  );
}

export function DarkPremiumDocument({
  data,
  labels,
  qr,
  cw,
}: {
  data: BiodataData;
  labels: DocLabels;
  qr?: string;
  cw: DarkColorway;
}) {
  const theme = resolveDarkTheme(data, labels, cw);
  const sections = buildSections(data, labels);
  const name = data.personal.name.trim() || labels.fields.name;
  const scale = theme.scale ?? 1;

  const contentPadding: Style = {
    paddingHorizontal: 46,
    paddingTop: cw.lanterns ? 46 : 34,
    paddingBottom: cw.laceBottom ? 44 : 34,
  };

  return (
    <Document title={`${name} — ${titleFor(labels, data)}`} author="Shubh Biodata">
      {data.coverPage && (
        <DarkCoverPage data={data} labels={labels} cw={cw} theme={theme} />
      )}
      <Page size="A4" style={{ backgroundColor: cw.bg }}>
        <DarkDecoration cw={cw} showMandala />
        <View style={[{ flexGrow: 1 }, contentPadding]}>
          {/* header */}
          <View style={{ alignItems: "center", marginBottom: 4 }}>
            <IconMark
              icon={data.invocationIcon}
              color={cw.gold}
              size={17}
              style={{ marginBottom: 2 }}
            />
            {data.invocation.trim() ? (
              <Text
                style={{
                  fontFamily: scriptFont(data.invocation, theme.valueFont),
                  fontSize: 10 * scale,
                  color: cw.gold,
                }}
              >
                {data.invocation}
              </Text>
            ) : null}
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 8,
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text
                style={{
                  fontFamily: scriptFont(name, theme.headingFont),
                  fontSize: 25 * scale,
                  color: cw.goldBright,
                }}
              >
                {name}
              </Text>
              <Text
                style={{
                  fontFamily: theme.textFont,
                  fontSize: 8.5 * scale,
                  color: cw.muted,
                  letterSpacing: 2.6,
                  marginTop: 4,
                }}
              >
                {titleFor(labels, data)}
              </Text>
              <View style={{ marginTop: 7 }}>
                <OrnamentDivider color={cw.gold} width={170} />
              </View>
            </View>
            {data.photo && (
              <PhotoFrame
                src={data.photo}
                frame={data.photoFrame}
                width={photoWidth(data, 82)}
                borderColor={cw.gold}
                padding={2.5}
              />
            )}
          </View>

          {/* sections */}
          {sections.map((sec, i) => (
            <View key={sec.key} wrap={false}>
              <DarkSectionHeading
                title={sec.title}
                gold={cw.goldBright}
                font={theme.headingFont}
                scale={scale}
                marginTop={i === 0 ? 14 : 12}
              />
              {sec.rows.map((r) => (
                <FieldRow
                  key={r.label}
                  label={r.label}
                  value={r.value}
                  theme={theme}
                  labelWidth={132}
                />
              ))}
            </View>
          ))}

          {/* free-text blocks */}
          {(["aboutMe", "familyAbout", "expectations", "familyExpectations"] as const).map((k) => {
            const text = data[k].trim();
            if (!text) return null;
            const title =
              labels.sections[
                ({ aboutMe: "about", familyAbout: "aboutFamily", expectations: "expectations", familyExpectations: "familyExpectations" } as const)[k]
              ];
            return (
              <View key={k} wrap={false}>
                <DarkSectionHeading title={title} gold={cw.goldBright} font={theme.headingFont} scale={scale} />
                <Text
                  style={{
                    fontFamily: theme.valueFont,
                    fontSize: 9.5 * scale,
                    color: theme.ink,
                    lineHeight: 1.55,
                  }}
                >
                  {text}
                </Text>
              </View>
            );
          })}

          {/* footer ornament */}
          <View style={{ alignItems: "center", marginTop: 18 }}>
            <OrnamentDivider color={cw.gold} width={150} />
          </View>
        </View>

        {/* qr + footer in muted gold */}
        {qr && (
          <View fixed style={{ position: "absolute", bottom: 18, right: 22, alignItems: "center" }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop */}
            <Image src={qr} style={{ width: 32, height: 32 }} />
            <Text style={{ fontSize: 4.5, color: cw.muted, marginTop: 1 }}>scan to edit</Text>
          </View>
        )}
        {data.biodataNo && (
          <Text
            fixed
            style={{
              position: "absolute",
              bottom: cw.laceBottom ? 32 : 20,
              left: 0,
              right: 0,
              textAlign: "center",
              fontSize: 6,
              color: cw.muted,
              letterSpacing: 0.5,
            }}
          >
            {data.biodataNo}
          </Text>
        )}
      </Page>
    </Document>
  );
}

/** Dark cover page: centered framed photo, gold name, ornamental dividers. */
function DarkCoverPage({
  data,
  labels,
  cw,
  theme,
}: {
  data: BiodataData;
  labels: DocLabels;
  cw: DarkColorway;
  theme: Theme;
}) {
  const name = data.personal.name.trim();
  const scale = theme.scale ?? 1;
  return (
    <Page size="A4" style={{ backgroundColor: cw.bg }}>
      <DarkDecoration cw={cw} showMandala={false} />
      {cw.mandalaHeader && (
        <View fixed style={{ position: "absolute", top: -46, left: 0, right: 0, alignItems: "center" }}>
          <Mandala color={cw.pattern} size={200} opacity={0.95} />
        </View>
      )}
      <View
        style={{
          flexGrow: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 50,
          paddingVertical: 40,
        }}
      >
        <IconMark
          icon={data.invocationIcon === "none" ? undefined : data.invocationIcon ?? "ganesha"}
          size={42}
          color={cw.gold}
          style={{ marginBottom: 8 }}
        />
        {data.invocation.trim() ? (
          <Text
            style={{
              fontFamily: scriptFont(data.invocation, theme.headingFont),
              fontSize: 11.5 * scale,
              color: cw.gold,
              marginBottom: 16,
            }}
          >
            {data.invocation}
          </Text>
        ) : null}
        {data.photo && (
          <View style={{ marginBottom: 16 }}>
            <PhotoFrame
              src={data.photo}
              width={132}
              borderColor={cw.gold}
              padding={3.5}
              frame={data.photoFrame ?? "ornate"}
            />
          </View>
        )}
        <OrnamentDivider color={cw.gold} width={210} style={{ marginBottom: 8 }} />
        <Text
          style={{
            fontFamily: scriptFont(name, theme.headingFont),
            fontSize: 31 * scale,
            color: cw.goldBright,
            textAlign: "center",
          }}
        >
          {name || labels.fields.name}
        </Text>
        <OrnamentDivider color={cw.gold} width={210} style={{ marginTop: 8 }} />
        {data.candidateFor && (
          <Text
            style={{
              fontFamily: theme.textFont,
              fontSize: 10 * scale,
              color: cw.gold,
              letterSpacing: 3,
              marginTop: 10,
            }}
          >
            {labels.candidateFor[data.candidateFor]}
          </Text>
        )}
        {data.family.fatherName.trim() ? (
          <Text
            style={{
              fontFamily: theme.textFont,
              fontSize: 10.5 * scale,
              color: theme.ink,
              marginTop: 8,
            }}
          >
            {labels.fatherPrefix[data.candidateFor ?? "neutral"]} {data.family.fatherName}
          </Text>
        ) : null}
        {data.family.nativePlace.trim() ? (
          <Text
            style={{
              fontFamily: theme.textFont,
              fontSize: 10 * scale,
              color: cw.muted,
              marginTop: 4,
            }}
          >
            {data.family.nativePlace}
          </Text>
        ) : null}
        {data.personal.dob.trim() ? (
          <Text
            style={{
              fontFamily: theme.valueFont,
              fontSize: 10 * scale,
              color: theme.ink,
              marginTop: 12,
            }}
          >
            {labels.fields.dob}: {data.personal.dob}
          </Text>
        ) : null}
      </View>
    </Page>
  );
}
