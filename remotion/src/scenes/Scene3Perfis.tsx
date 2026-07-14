import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { COLORS } from "../theme";
import { inter, jakarta } from "../fonts";

const PERFIS = [
  { tag: "Candidato", titulo: "Sua próxima vaga", desc: "Perfil, avaliação comportamental e candidaturas com feedback.", color: COLORS.azul, icon: "👤" },
  { tag: "Empresa", titulo: "Os talentos certos", desc: "Publique vagas e receba candidatos ranqueados por IA.", color: COLORS.laranja, icon: "🏢" },
  { tag: "Secretaria", titulo: "Visão do território", desc: "Kanban, GeoHub e inteligência econômica.", color: COLORS.teal, icon: "🗺️" },
  { tag: "Admin", titulo: "Plataforma segura", desc: "RBAC, RLS e governança de dados.", color: COLORS.ink, icon: "⚙️" },
];

const Card: React.FC<{ p: typeof PERFIS[0]; i: number }> = ({ p, i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const delay = 8 + i * 12;
  const s = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 110 } });
  const opacity = interpolate(frame - delay, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{
      flex: 1, background: COLORS.cream, borderRadius: 28, padding: 40,
      boxShadow: `0 30px 80px -40px ${p.color}66`, border: `1px solid ${COLORS.line}`,
      opacity, transform: `translateY(${(1 - s) * 80}px) scale(${0.92 + s * 0.08})`,
      display: "flex", flexDirection: "column", gap: 18, minHeight: 380,
    }}>
      <div style={{ width: 64, height: 64, borderRadius: 18, background: p.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>
        {p.icon}
      </div>
      <div style={{ fontFamily: inter, fontSize: 14, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: p.color }}>
        {p.tag}
      </div>
      <div style={{ fontFamily: jakarta, fontSize: 38, fontWeight: 700, color: COLORS.ink, letterSpacing: -1, lineHeight: 1.05 }}>
        {p.titulo}
      </div>
      <div style={{ fontFamily: inter, fontSize: 20, color: COLORS.mute, lineHeight: 1.4, marginTop: "auto" }}>
        {p.desc}
      </div>
    </div>
  );
};

export const Scene3Perfis: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame, fps, config: { damping: 20 } });
  return (
    <AbsoluteFill style={{ padding: "100px 100px", justifyContent: "center" }}>
      <div style={{ opacity: head, transform: `translateY(${(1 - head) * 20}px)`, marginBottom: 60, paddingLeft: 60 }}>
        <div style={{ fontFamily: inter, fontSize: 18, color: COLORS.teal, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>
          Para cada perfil, uma trilha.
        </div>
        <div style={{ fontFamily: jakarta, fontSize: 56, fontWeight: 700, color: COLORS.ink, letterSpacing: -2, marginTop: 12 }}>
          O HUB fala a língua de quem usa.
        </div>
      </div>
      <div style={{ display: "flex", gap: 24, padding: "0 60px" }}>
        {PERFIS.map((p, i) => <Card key={p.tag} p={p} i={i} />)}
      </div>
    </AbsoluteFill>
  );
};