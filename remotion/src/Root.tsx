import React from "react";
import { Composition } from "remotion";
import { MainVideo } from "./MainVideo";
import { ModuleVideo, type ModuleProps } from "./ModuleVideo";
import { W, H, FPS } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="main"
    component={MainVideo}
    durationInFrames={576}
    fps={FPS}
    width={W}
    height={H}
  />
    <Composition
      id="module"
      component={ModuleVideo}
      durationInFrames={360}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{
        id: "preview",
        perfil: "candidato",
        perfilLabel: "Candidato",
        indice: 1,
        titulo: "Bem-vindo ao HUB",
        topicos: ["O que é o HUB Ipojuca", "Para quem é a plataforma", "Como ela funciona"],
        duracao: "3 min",
      } as ModuleProps}
    />
  </>
);