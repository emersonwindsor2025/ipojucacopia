import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProgramasManager } from "./programas/ProgramasManager";
import { InvestimentosKanban } from "./programas/InvestimentosKanban";
import { ConveniosManager } from "./programas/ConveniosManager";
import { AcoesMutiraoManager } from "./programas/AcoesMutiraoManager";
import { FileText, Landmark, GraduationCap, Megaphone } from "lucide-react";

export function ProgramasRecrutamento() {
  return (
    <div className="p-6">
      <Tabs defaultValue="programas">
        <TabsList className="mb-4">
          <TabsTrigger value="programas"><FileText className="h-4 w-4 mr-2" />Programas & Editais</TabsTrigger>
          <TabsTrigger value="acoes"><Megaphone className="h-4 w-4 mr-2" />Ações & Mutirões</TabsTrigger>
          <TabsTrigger value="leads"><Landmark className="h-4 w-4 mr-2" />Atração de Investimentos</TabsTrigger>
          <TabsTrigger value="convenios"><GraduationCap className="h-4 w-4 mr-2" />Convênios de Ensino</TabsTrigger>
        </TabsList>
        <TabsContent value="programas"><ProgramasManager /></TabsContent>
        <TabsContent value="acoes"><AcoesMutiraoManager /></TabsContent>
        <TabsContent value="leads"><InvestimentosKanban /></TabsContent>
        <TabsContent value="convenios"><ConveniosManager /></TabsContent>
      </Tabs>
    </div>
  );
}