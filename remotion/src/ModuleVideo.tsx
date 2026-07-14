import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring, Sequence } from "remotion";
import { COLORS } from "./theme";
import { inter, jakarta } from "./fonts";

export type Perfil = "candidato" | "empresa" | "secretaria" | "admin";

export type ModuleProps = {
  id: string;
  perfil: Perfil;
  perfilLabel: string;
  indice: number;
  titulo: string;
  topicos: string[];
  duracao: string;
};

const accentFor = (p: Perfil) => {
  switch (p) {
    case "empresa": return COLORS.laranja;
    case "secretaria": return COLORS.teal;
    case "admin": return COLORS.ink;
    default: return COLORS.azul;
  }
};

const Bg: React.FC<{ accent: string }> = ({ accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, durationInFrames], [0, 1]);
  const x = interpolate(t, [0, 1], [-200, 200]);
  return (
    <AbsoluteFill style={{ background: COLORS.bg }}>
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(1200px 800px at ${50 + x}px 30%, ${accent}22, transparent 60%)`,
      }} />
      <div style={{
        position: "absolute", right: -200, bottom: -300, width: 900, height: 900, borderRadius: "50%",
        background: `radial-gradient(circle, ${accent}18, transparent 70%)`,
      }} />
      <div style={{
        position: "absolute", left: 80, top: 80, width: 140, height: 6, background: accent, borderRadius: 3,
      }} />
    </AbsoluteFill>
  );
};

const Title: React.FC<{ p: ModuleProps; accent: string }> = ({ p, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 18, stiffness: 140 } });
  const y = interpolate(s, [0, 1], [40, 0]);
  const op = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 220, left: 120, right: 120, opacity: op, transform: `translateY(${y}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28 }}>
        <span style={{
          fontFamily: inter, fontSize: 28, fontWeight: 600,
          color: accent, padding: "10px 22px", border: `2px solid ${accent}`, borderRadius: 999,
          letterSpacing: 1.5, textTransform: "uppercase",
        }}>{p.perfilLabel}</span>
        <span style={{
          fontFamily: inter, fontSize: 28, fontWeight: 500, color: COLORS.mute,
        }}>Módulo {p.indice} · {p.duracao}</span>
      </div>
      <h1 style={{
        fontFamily: jakarta, fontSize: 110, fontWeight: 800, color: COLORS.ink,
        margin: 0, lineHeight: 1.02, letterSpacing: -2, maxWidth: 1500,
      }}>{p.titulo}</h1>
      <div style={{ height: 8, width: 180, background: accent, marginTop: 36, borderRadius: 4 }} />
    </div>
  );
};

const Topic: React.FC<{ text: string; i: number; accent: string }> = ({ text, i, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const delay = i * 14;
  const s = spring({ frame: frame - delay, fps, config: { damping: 20, stiffness: 160 } });
  const x = interpolate(s, [0, 1], [-60, 0]);
  const op = interpolate(frame - delay, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 28, marginBottom: 32,
      opacity: op, transform: `translateX(${x}px)`,
    }}>
      <div style={{
        width: 64, height: 64, borderRadius: 16, background: accent,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: jakarta, fontSize: 32, fontWeight: 800, color: "#fff",
        boxShadow: `0 12px 32px ${accent}55`,
      }}>{i + 1}</div>
      <span style={{
        fontFamily: inter, fontSize: 52, fontWeight: 500, color: COLORS.ink, letterSpacing: -0.5,
      }}>{text}</span>
    </div>
  );
};

const Topics: React.FC<{ p: ModuleProps; accent: string }> = ({ p, accent }) => {
  return (
    <div style={{ position: "absolute", top: 200, left: 160, right: 160 }}>
      <div style={{
        fontFamily: inter, fontSize: 24, fontWeight: 600, color: accent,
        letterSpacing: 3, textTransform: "uppercase", marginBottom: 48,
      }}>O que você vai aprender</div>
      {p.topicos.slice(0, 4).map((t, i) => (
        <Topic key={i} text={t} i={i} accent={accent} />
      ))}
    </div>
  );
};

const Outro: React.FC<{ p: ModuleProps; accent: string }> = ({ p, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const scale = interpolate(s, [0, 1], [0.92, 1]);
  const op = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: op }}>
      <div style={{ transform: `scale(${scale})`, textAlign: "center" }}>
        <div style={{
          fontFamily: inter, fontSize: 28, fontWeight: 600, color: accent,
          letterSpacing: 4, textTransform: "uppercase", marginBottom: 28,
        }}>HUB Ipojuca · Treinamento</div>
        <div style={{
          fontFamily: jakarta, fontSize: 96, fontWeight: 800, color: COLORS.ink,
          letterSpacing: -2, lineHeight: 1,
        }}>{p.titulo}</div>
        <div style={{
          marginTop: 40, width: 240, height: 6, background: accent, borderRadius: 3,
          marginLeft: "auto", marginRight: "auto",
        }} />
      </div>
    </AbsoluteFill>
  );
};

export const ModuleVideo: React.FC<ModuleProps> = (props) => {
  const accent = accentFor(props.perfil);
  return (
    <AbsoluteFill>
      <Bg accent={accent} />
      <Sequence from={0} durationInFrames={120}>
        <Title p={props} accent={accent} />
      </Sequence>
      <Sequence from={120} durationInFrames={180}>
        <Topics p={props} accent={accent} />
      </Sequence>
      <Sequence from={300} durationInFrames={60}>
        <Outro p={props} accent={accent} />
      </Sequence>
    </AbsoluteFill>
  );
};