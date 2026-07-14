import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { COLORS } from "../theme";
import { inter, jakarta } from "../fonts";

const Stat: React.FC<{ value: number; suffix?: string; label: string; delay: number; color: string }> = ({ value, suffix = "", label, delay, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inP = spring({ frame: frame - delay, fps, config: { damping: 18 } });
  const counter = Math.round(interpolate(frame - delay, [0, 36], [0, value], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <div style={{ opacity: inP, transform: `translateY(${(1 - inP) * 30}px)` }}>
      <div style={{ fontFamily: jakarta, fontSize: 160, fontWeight: 800, color, letterSpacing: -6, lineHeight: 1 }}>
        {counter.toLocaleString("pt-BR")}{suffix}
      </div>
      <div style={{ fontFamily: inter, fontSize: 22, color: COLORS.mute, marginTop: 8, fontWeight: 500, maxWidth: 320 }}>{label}</div>
    </div>
  );
};

export const Scene2Numeros: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eyebrow = spring({ frame, fps, config: { damping: 20 } });
  return (
    <AbsoluteFill style={{ padding: "120px 160px", justifyContent: "center" }}>
      <div style={{ opacity: eyebrow, transform: `translateY(${(1 - eyebrow) * 20}px)` }}>
        <div style={{ fontFamily: inter, fontSize: 18, color: COLORS.laranja, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>
          Uma plataforma. Quatro perfis. Um território.
        </div>
        <div style={{ fontFamily: jakarta, fontSize: 64, fontWeight: 700, color: COLORS.ink, letterSpacing: -2, marginTop: 16, maxWidth: 1100 }}>
          Inteligência de matching para o ecossistema produtivo de Ipojuca.
        </div>
      </div>
      <div style={{ display: "flex", gap: 100, marginTop: 80 }}>
        <Stat value={4} label="Perfis integrados em uma única jornada" delay={24} color={COLORS.azul} />
        <Stat value={60} suffix="%" label="Peso técnico no score de matching" delay={40} color={COLORS.teal} />
        <Stat value={40} suffix="%" label="Peso comportamental DISC + Big Five" delay={56} color={COLORS.laranja} />
      </div>
    </AbsoluteFill>
  );
};