import { useState, useMemo, useCallback, useEffect } from "react";
import Map, { Source, Layer, Marker, Popup } from "react-map-gl/maplibre";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MapPin, Users, Flame, Briefcase, Accessibility, X, Target, Layers, Map as MapIcon, Circle } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";

type LayerMode = "candidatos" | "heatmap" | "area" | "raio";
type CandidatoGeo = {
  id: string; nome_completo: string; como_chamar: string | null;
  latitude: number; longitude: number;
  situacao_atual: string | null; area_atuacao_desejada: string | null;
  escolaridade: string | null; quer_empreender: boolean | null; is_pcd: boolean | null;
};

const MAP_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: "raster" as const,
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster" as const, source: "osm" }],
};

const SUAPE = { lat: -8.3897, lng: -35.0275 };
const PREFEITURA = { lat: -8.3978, lng: -35.0628 };

const situacaoColor = (s: string | null) => {
  switch (s) {
    case "desempregado": return "#E24B4A";
    case "empregado_buscando": return "#EF9F27";
    case "empreendedor": return "#1D9E75";
    default: return "#888780";
  }
};

const areaColor = (a: string | null) => {
  if (!a) return "#888780";
  const l = a.toLowerCase();
  if (l.includes("soldagem") || l.includes("industrial")) return "#A32D2D";
  if (l.includes("logística") || l.includes("logistica")) return "#185FA5";
  if (l.includes("administrativo")) return "#0F6E56";
  if (l.includes("construção") || l.includes("construcao")) return "#854F0B";
  if (l.includes("educação") || l.includes("educacao") || l.includes("saúde") || l.includes("saude")) return "#534AB7";
  return "#888780";
};

const MAX_MARKERS = 500;

export function GeoHub() {
  const [activeLayer, setActiveLayer] = useState<LayerMode>("candidatos");
  const [filtroSituacao, setFiltroSituacao] = useState<string>("all");
  const [filtroArea, setFiltroArea] = useState<string>("all");
  const [selectedCandidato, setSelectedCandidato] = useState<CandidatoGeo | null>(null);
  const [hoveredCandidato, setHoveredCandidato] = useState<CandidatoGeo | null>(null);
  const [selectedVaga, setSelectedVaga] = useState<string>("none");
  const [raioKm, setRaioKm] = useState<number>(15);

  const debouncedSituacao = useDebounce(filtroSituacao === "all" ? null : filtroSituacao, 400);
  const debouncedArea = useDebounce(filtroArea === "all" ? null : filtroArea, 400);

  const { data: candidatos = [], isLoading } = useQuery({
    queryKey: ["geo-candidatos", debouncedSituacao, debouncedArea],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_candidatos_geo", {
        filtro_situacao: debouncedSituacao,
        filtro_area: debouncedArea,
      });
      if (error) throw error;
      return (data ?? []) as CandidatoGeo[];
    },
    enabled: activeLayer !== "raio",
  });

  const { data: vagas = [] } = useQuery({
    queryKey: ["geo-vagas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vagas").select("id, titulo, latitude, longitude, empresa_id, empresas(nome)").eq("status", "aberta");
      if (error) throw error;
      return data ?? [];
    },
    enabled: activeLayer === "raio",
  });

  const vagaSelecionada = useMemo(() => vagas.find((v) => v.id === selectedVaga), [vagas, selectedVaga]);

  const { data: candidatosRaio = [] } = useQuery({
    queryKey: ["geo-raio", vagaSelecionada?.latitude, vagaSelecionada?.longitude, raioKm],
    queryFn: async () => {
      const lat = vagaSelecionada?.latitude ?? SUAPE.lat;
      const lon = vagaSelecionada?.longitude ?? SUAPE.lng;
      const { data, error } = await supabase.rpc("get_candidatos_raio", {
        vaga_lat: lat, vaga_lon: lon, raio_km: raioKm,
      });
      if (error) throw error;
      return data ?? [];
    },
    enabled: activeLayer === "raio",
  });

  const displayCandidatos = useMemo(() => {
    const list = activeLayer === "raio" ? [] : candidatos;
    return list.slice(0, MAX_MARKERS);
  }, [candidatos, activeLayer]);

  const geojson = useMemo(() => ({
    type: "FeatureCollection" as const,
    features: candidatos.map((c) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [c.longitude, c.latitude] },
      properties: { situacao: c.situacao_atual, area: c.area_atuacao_desejada },
    })),
  }), [candidatos]);

  const metrics = useMemo(() => {
    const total = candidatos.length;
    const desempregados = candidatos.filter((c) => c.situacao_atual === "desempregado").length;
    const empreendedores = candidatos.filter((c) => c.quer_empreender).length;
    const pcd = candidatos.filter((c) => c.is_pcd).length;
    return { total, desempregados, empreendedores, pcd };
  }, [candidatos]);

  const topAreas = useMemo(() => {
    const areaMap: Record<string, number> = {};
    candidatos.forEach((c) => {
      const a = c.area_atuacao_desejada || "Não informado";
      areaMap[a] = (areaMap[a] || 0) + 1;
    });
    return Object.entries(areaMap).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [candidatos]);

  const clearFilters = () => {
    setFiltroSituacao("all");
    setFiltroArea("all");
  };

  const layers: { key: LayerMode; label: string; icon: React.ReactNode }[] = [
    { key: "candidatos", label: "Candidatos", icon: <Users className="h-4 w-4" /> },
    { key: "heatmap", label: "Heatmap", icon: <Flame className="h-4 w-4" /> },
    { key: "area", label: "Por Área", icon: <Layers className="h-4 w-4" /> },
    { key: "raio", label: "Raio de Vaga", icon: <Target className="h-4 w-4" /> },
  ];

  const areaLegend = [
    { label: "Soldagem/Industrial", color: "#A32D2D" },
    { label: "Logística", color: "#185FA5" },
    { label: "Administrativo", color: "#0F6E56" },
    { label: "Construção", color: "#854F0B" },
    { label: "Educação/Saúde", color: "#534AB7" },
    { label: "Outros", color: "#888780" },
  ];

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      {/* Header bar */}
      <div className="border-b bg-card p-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <MapIcon className="h-5 w-5 text-primary" />
          <span className="font-semibold text-foreground">GeoHub — Inteligência Territorial</span>
          <span className="ml-auto text-sm text-muted-foreground">
            Exibindo {activeLayer === "raio" ? candidatosRaio.length : Math.min(candidatos.length, MAX_MARKERS)} candidatos
          </span>
        </div>
        {/* Layer toggles */}
        <div className="flex flex-wrap gap-2">
          {layers.map((l) => (
            <Button
              key={l.key}
              size="sm"
              variant={activeLayer === l.key ? "default" : "outline"}
              onClick={() => { setActiveLayer(l.key); setSelectedCandidato(null); }}
              className={activeLayer === l.key ? "bg-[hsl(207,64%,28%)] text-white hover:bg-[hsl(207,64%,22%)]" : ""}
            >
              {l.icon}
              <span className="ml-1">{l.label}</span>
            </Button>
          ))}
        </div>
        {/* Filters */}
        {activeLayer !== "raio" && (
          <div className="flex flex-wrap items-center gap-2">
            <Select value={filtroSituacao} onValueChange={setFiltroSituacao}>
              <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Situação" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas situações</SelectItem>
                <SelectItem value="desempregado">Desempregado</SelectItem>
                <SelectItem value="empregado_buscando">Empregado buscando</SelectItem>
                <SelectItem value="empreendedor">Empreendedor</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filtroArea} onValueChange={setFiltroArea}>
              <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Área" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas áreas</SelectItem>
                <SelectItem value="industrial">Industrial</SelectItem>
                <SelectItem value="logística">Logística</SelectItem>
                <SelectItem value="administrativo">Administrativo</SelectItem>
                <SelectItem value="construção">Construção</SelectItem>
                <SelectItem value="educação">Educação</SelectItem>
                <SelectItem value="saúde">Saúde</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="ghost" onClick={clearFilters} className="h-8 text-xs">Limpar filtros</Button>
          </div>
        )}
        {/* Raio controls */}
        {activeLayer === "raio" && (
          <div className="flex flex-wrap items-center gap-2">
            <Select value={selectedVaga} onValueChange={setSelectedVaga}>
              <SelectTrigger className="w-60 h-8 text-xs"><SelectValue placeholder="Selecione uma vaga" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Selecione uma vaga</SelectItem>
                {vagas.map((v) => (
                  <SelectItem key={v.id} value={v.id}>{v.titulo} — {(v.empresas as any)?.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(raioKm)} onValueChange={(v) => setRaioKm(Number(v))}>
              <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 km</SelectItem>
                <SelectItem value="10">10 km</SelectItem>
                <SelectItem value="15">15 km</SelectItem>
                <SelectItem value="20">20 km</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        {candidatos.length > MAX_MARKERS && activeLayer !== "raio" && (
          <p className="text-xs text-destructive">
            Filtros mostram {candidatos.length} candidatos. Exibindo os primeiros {MAX_MARKERS}. Use filtros para refinar.
          </p>
        )}
      </div>

      {/* Map + Side panel */}
      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        {/* Map */}
        <div className="flex-1 min-h-[300px] relative">
          <Map
            mapLib={maplibregl}
            initialViewState={{ longitude: -35.0628, latitude: -8.3978, zoom: 11 }}
            minZoom={8}
            maxZoom={18}
            mapStyle={MAP_STYLE}
            style={{ width: "100%", height: "100%" }}
          >
            {/* Fixed markers */}
            <Marker longitude={SUAPE.lng} latitude={SUAPE.lat} anchor="bottom">
              <div className="flex flex-col items-center">
                <div className="rounded-full bg-secondary p-1.5 shadow"><MapPin className="h-4 w-4 text-secondary-foreground" /></div>
                <span className="text-[10px] font-bold text-foreground bg-card/80 px-1 rounded mt-0.5">Porto de Suape</span>
              </div>
            </Marker>
            <Marker longitude={PREFEITURA.lng} latitude={PREFEITURA.lat} anchor="bottom">
              <div className="flex flex-col items-center">
                <div className="rounded-full bg-primary p-1.5 shadow"><MapPin className="h-4 w-4 text-primary-foreground" /></div>
                <span className="text-[10px] font-bold text-foreground bg-card/80 px-1 rounded mt-0.5">Prefeitura</span>
              </div>
            </Marker>

            {/* Candidatos layer */}
            {(activeLayer === "candidatos" || activeLayer === "area") && displayCandidatos.map((c) => (
              <Marker
                key={c.id}
                longitude={c.longitude}
                latitude={c.latitude}
                anchor="center"
                onClick={(e) => { e.originalEvent.stopPropagation(); setSelectedCandidato(c); }}
              >
                <div
                  className="rounded-full border border-white/80 cursor-pointer transition-transform hover:scale-150"
                  style={{
                    width: 10, height: 10,
                    backgroundColor: activeLayer === "area" ? areaColor(c.area_atuacao_desejada) : situacaoColor(c.situacao_atual),
                  }}
                  onMouseEnter={() => setHoveredCandidato(c)}
                  onMouseLeave={() => setHoveredCandidato(null)}
                />
              </Marker>
            ))}

            {/* Heatmap layer */}
            {activeLayer === "heatmap" && candidatos.length > 0 && (
              <Source id="heatmap-source" type="geojson" data={geojson}>
                <Layer
                  id="heatmap-layer"
                  type="heatmap"
                  paint={{
                    "heatmap-weight": 1,
                    "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 8, 0.5, 15, 3],
                    "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 8, 10, 15, 25],
                    "heatmap-color": [
                      "interpolate", ["linear"], ["heatmap-density"],
                      0, "rgba(0,0,255,0)",
                      0.2, "rgb(0,100,255)",
                      0.4, "rgb(0,200,255)",
                      0.6, "rgb(255,255,0)",
                      0.8, "rgb(255,150,0)",
                      1, "rgb(255,0,0)",
                    ],
                  }}
                />
              </Source>
            )}

            {/* Raio markers */}
            {activeLayer === "raio" && candidatosRaio.map((c: any) => (
              <Marker key={c.id} longitude={c.longitude} latitude={c.latitude} anchor="center">
                <div className="rounded-full border border-white/80 bg-accent" style={{ width: 10, height: 10 }} />
              </Marker>
            ))}

            {/* Hover tooltip */}
            {hoveredCandidato && (
              <Popup
                longitude={hoveredCandidato.longitude}
                latitude={hoveredCandidato.latitude}
                closeButton={false}
                closeOnClick={false}
                anchor="bottom"
                offset={12}
              >
                <div className="text-xs p-1">
                  <p className="font-semibold">{hoveredCandidato.nome_completo}</p>
                  {hoveredCandidato.como_chamar && <p className="text-muted-foreground">{hoveredCandidato.como_chamar}</p>}
                  {hoveredCandidato.area_atuacao_desejada && <p>{hoveredCandidato.area_atuacao_desejada}</p>}
                </div>
              </Popup>
            )}
          </Map>

          {/* Legend overlays */}
          {activeLayer === "heatmap" && (
            <div className="absolute bottom-4 left-4 bg-card/90 rounded-lg p-3 shadow text-xs space-y-1">
              <p className="font-semibold">Densidade</p>
              <div className="flex items-center gap-1">
                <div className="h-3 w-16 rounded" style={{ background: "linear-gradient(to right, blue, cyan, yellow, red)" }} />
              </div>
              <div className="flex justify-between text-muted-foreground"><span>Menor</span><span>Maior</span></div>
            </div>
          )}
          {activeLayer === "area" && (
            <div className="absolute bottom-4 left-4 bg-card/90 rounded-lg p-3 shadow text-xs space-y-1">
              <p className="font-semibold">Área desejada</p>
              {areaLegend.map((a) => (
                <div key={a.label} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: a.color }} />
                  <span>{a.label}</span>
                </div>
              ))}
            </div>
          )}
          {activeLayer === "candidatos" && (
            <div className="absolute bottom-4 left-4 bg-card/90 rounded-lg p-3 shadow text-xs space-y-1">
              <p className="font-semibold">Situação</p>
              {[
                { label: "Desempregado", color: "#E24B4A" },
                { label: "Empregado buscando", color: "#EF9F27" },
                { label: "Empreendedor", color: "#1D9E75" },
                { label: "Outros", color: "#888780" },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="w-full md:w-80 lg:w-96 border-t md:border-t-0 md:border-l bg-card overflow-auto">
          <ScrollArea className="h-full">
            <div className="p-4 space-y-4">
              {/* Selected candidato */}
              {selectedCandidato ? (
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full flex items-center justify-center text-primary-foreground font-bold text-lg" style={{ backgroundColor: situacaoColor(selectedCandidato.situacao_atual) }}>
                        {selectedCandidato.nome_completo.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{selectedCandidato.nome_completo}</p>
                        {selectedCandidato.como_chamar && <p className="text-sm text-muted-foreground">{selectedCandidato.como_chamar}</p>}
                      </div>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => setSelectedCandidato(null)}><X className="h-4 w-4" /></Button>
                  </div>
                  <Badge style={{ backgroundColor: situacaoColor(selectedCandidato.situacao_atual), color: "white" }}>
                    {selectedCandidato.situacao_atual || "Não informado"}
                  </Badge>
                  <div className="text-sm space-y-1 text-foreground">
                    {selectedCandidato.area_atuacao_desejada && <p><span className="text-muted-foreground">Área:</span> {selectedCandidato.area_atuacao_desejada}</p>}
                    {selectedCandidato.escolaridade && <p><span className="text-muted-foreground">Escolaridade:</span> {selectedCandidato.escolaridade}</p>}
                    {selectedCandidato.is_pcd && <Badge variant="outline" className="text-xs">PCD</Badge>}
                    {selectedCandidato.quer_empreender && <Badge variant="outline" className="text-xs">Quer empreender</Badge>}
                  </div>
                </div>
              ) : activeLayer === "raio" ? (
                /* Raio panel */
                <div className="space-y-3">
                  <h3 className="font-semibold text-foreground">Candidatos no raio ({raioKm} km)</h3>
                  {candidatosRaio.length === 0 && <p className="text-sm text-muted-foreground">Nenhum candidato encontrado. Selecione uma vaga acima.</p>}
                  {candidatosRaio.map((c: any) => (
                    <Card key={c.id} className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-foreground">{c.nome_completo}</p>
                          <p className="text-xs text-muted-foreground">{c.distancia_km} km</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                /* Default metrics panel */
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Total c/ geo", value: metrics.total, icon: <MapPin className="h-4 w-4 text-primary" /> },
                      { label: "Desempregados", value: metrics.desempregados, icon: <Users className="h-4 w-4 text-destructive" /> },
                      { label: "Quer empreender", value: metrics.empreendedores, icon: <Briefcase className="h-4 w-4 text-accent" /> },
                      { label: "PCD", value: metrics.pcd, icon: <Accessibility className="h-4 w-4 text-secondary" /> },
                    ].map((m) => (
                      <Card key={m.label}>
                        <CardContent className="p-3 flex items-center gap-2">
                          {m.icon}
                          <div>
                            <p className="text-lg font-bold text-foreground">{m.value}</p>
                            <p className="text-[10px] text-muted-foreground">{m.label}</p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <Card>
                    <CardHeader className="py-2 px-3"><CardTitle className="text-sm">Distâncias de referência</CardTitle></CardHeader>
                    <CardContent className="px-3 pb-3 text-xs text-muted-foreground space-y-1">
                      <p>Porto de Suape: ~15 km do centro de Ipojuca</p>
                      <p>Porto de Galinhas: ~13 km do centro</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="py-2 px-3"><CardTitle className="text-sm">Top 5 áreas buscadas</CardTitle></CardHeader>
                    <CardContent className="px-3 pb-3 space-y-2">
                      {topAreas.map(([area, count]) => {
                        const maxCount = topAreas[0]?.[1] ?? 1;
                        return (
                          <div key={area} className="space-y-0.5">
                            <div className="flex justify-between text-xs">
                              <span className="text-foreground truncate">{area}</span>
                              <span className="text-muted-foreground">{count}</span>
                            </div>
                            <div className="h-2 rounded-full bg-muted">
                              <div className="h-2 rounded-full bg-primary" style={{ width: `${(count / maxCount) * 100}%` }} />
                            </div>
                          </div>
                        );
                      })}
                      {topAreas.length === 0 && <p className="text-xs text-muted-foreground">Sem dados</p>}
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
