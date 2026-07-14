export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      acoes_mutirao: {
        Row: {
          atualizado_em: string
          criado_em: string
          criado_por: string | null
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          id: string
          local: string | null
          nome: string
          status: string
          tipo: string
        }
        Insert: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          id?: string
          local?: string | null
          nome: string
          status?: string
          tipo?: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          id?: string
          local?: string | null
          nome?: string
          status?: string
          tipo?: string
        }
        Relationships: []
      }
      apl_empresas: {
        Row: {
          apl_id: string
          criado_em: string | null
          empresa_id: string
          id: string
        }
        Insert: {
          apl_id: string
          criado_em?: string | null
          empresa_id: string
          id?: string
        }
        Update: {
          apl_id?: string
          criado_em?: string | null
          empresa_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "apl_empresas_apl_id_fkey"
            columns: ["apl_id"]
            isOneToOne: false
            referencedRelation: "apls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apl_empresas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apl_empresas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      apls: {
        Row: {
          criado_em: string | null
          descricao: string | null
          id: string
          nome: string
          setor: string
          status: string | null
        }
        Insert: {
          criado_em?: string | null
          descricao?: string | null
          id?: string
          nome: string
          setor: string
          status?: string | null
        }
        Update: {
          criado_em?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          setor?: string
          status?: string | null
        }
        Relationships: []
      }
      areas_atuacao: {
        Row: {
          criado_em: string | null
          id: string
          nome: string
          setor: string
        }
        Insert: {
          criado_em?: string | null
          id?: string
          nome: string
          setor: string
        }
        Update: {
          criado_em?: string | null
          id?: string
          nome?: string
          setor?: string
        }
        Relationships: []
      }
      atendimentos: {
        Row: {
          atendente_id: string
          canal: string
          cidadao_cpf: string
          cidadao_id: string | null
          cidadao_nome: string
          cidadao_telefone: string | null
          confianca_ia: string | null
          created_at: string
          duracao_segundos: number | null
          encaminhamento: string
          finalizado_em: string | null
          id: string
          iniciado_em: string
          motivo: string
          novo_cidadao: boolean
          nps_enviado_em: string | null
          nps_nota: number | null
          nps_status: string
          nps_token: string
          observacoes: string | null
          protocolo: string
          relato: string
          resumo_ia: string | null
          updated_at: string
        }
        Insert: {
          atendente_id: string
          canal: string
          cidadao_cpf: string
          cidadao_id?: string | null
          cidadao_nome: string
          cidadao_telefone?: string | null
          confianca_ia?: string | null
          created_at?: string
          duracao_segundos?: number | null
          encaminhamento: string
          finalizado_em?: string | null
          id?: string
          iniciado_em: string
          motivo: string
          novo_cidadao?: boolean
          nps_enviado_em?: string | null
          nps_nota?: number | null
          nps_status?: string
          nps_token?: string
          observacoes?: string | null
          protocolo: string
          relato: string
          resumo_ia?: string | null
          updated_at?: string
        }
        Update: {
          atendente_id?: string
          canal?: string
          cidadao_cpf?: string
          cidadao_id?: string | null
          cidadao_nome?: string
          cidadao_telefone?: string | null
          confianca_ia?: string | null
          created_at?: string
          duracao_segundos?: number | null
          encaminhamento?: string
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          motivo?: string
          novo_cidadao?: boolean
          nps_enviado_em?: string | null
          nps_nota?: number | null
          nps_status?: string
          nps_token?: string
          observacoes?: string | null
          protocolo?: string
          relato?: string
          resumo_ia?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "atendimentos_cidadao_id_fkey"
            columns: ["cidadao_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atendimentos_cidadao_id_fkey"
            columns: ["cidadao_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atendimentos_cidadao_id_fkey"
            columns: ["cidadao_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          acao: string
          criado_em: string | null
          dados_anteriores: Json | null
          dados_novos: Json | null
          id: string
          registro_id: string | null
          tabela: string | null
          user_id: string | null
        }
        Insert: {
          acao: string
          criado_em?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          registro_id?: string | null
          tabela?: string | null
          user_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          registro_id?: string | null
          tabela?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      avaliacoes_comportamentais: {
        Row: {
          candidato_id: string
          concluido_em: string | null
          consentimento_em: string | null
          consentimento_lgpd: boolean | null
          id: string
          iniciado_em: string | null
          status: string
        }
        Insert: {
          candidato_id: string
          concluido_em?: string | null
          consentimento_em?: string | null
          consentimento_lgpd?: boolean | null
          id?: string
          iniciado_em?: string | null
          status?: string
        }
        Update: {
          candidato_id?: string
          concluido_em?: string | null
          consentimento_em?: string | null
          consentimento_lgpd?: boolean | null
          id?: string
          iniciado_em?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_comportamentais_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_comportamentais_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_comportamentais_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
        ]
      }
      cadastros_mutirao: {
        Row: {
          bairro: string
          candidato_id: string | null
          cep: string
          cidade: string
          complemento: string | null
          comprovante_residencia_url: string | null
          cpf: string
          created_at: string
          curriculo_url: string | null
          dados_extraidos: Json | null
          doc_identidade_url: string | null
          email: string | null
          extracao_erro: string | null
          extracao_status: string | null
          geo_accuracy: number | null
          geo_source: string | null
          id: string
          ip_address: string | null
          latitude: number | null
          longitude: number | null
          nome: string
          numero: string
          protocolo: string
          rua: string
          status: string
          telefone: string
          uf: string
          user_agent: string | null
          verificado_em: string | null
          verificado_por: string | null
        }
        Insert: {
          bairro: string
          candidato_id?: string | null
          cep: string
          cidade: string
          complemento?: string | null
          comprovante_residencia_url?: string | null
          cpf: string
          created_at?: string
          curriculo_url?: string | null
          dados_extraidos?: Json | null
          doc_identidade_url?: string | null
          email?: string | null
          extracao_erro?: string | null
          extracao_status?: string | null
          geo_accuracy?: number | null
          geo_source?: string | null
          id?: string
          ip_address?: string | null
          latitude?: number | null
          longitude?: number | null
          nome: string
          numero: string
          protocolo: string
          rua: string
          status?: string
          telefone: string
          uf: string
          user_agent?: string | null
          verificado_em?: string | null
          verificado_por?: string | null
        }
        Update: {
          bairro?: string
          candidato_id?: string | null
          cep?: string
          cidade?: string
          complemento?: string | null
          comprovante_residencia_url?: string | null
          cpf?: string
          created_at?: string
          curriculo_url?: string | null
          dados_extraidos?: Json | null
          doc_identidade_url?: string | null
          email?: string | null
          extracao_erro?: string | null
          extracao_status?: string | null
          geo_accuracy?: number | null
          geo_source?: string | null
          id?: string
          ip_address?: string | null
          latitude?: number | null
          longitude?: number | null
          nome?: string
          numero?: string
          protocolo?: string
          rua?: string
          status?: string
          telefone?: string
          uf?: string
          user_agent?: string | null
          verificado_em?: string | null
          verificado_por?: string | null
        }
        Relationships: []
      }
      campanha_destinatarios: {
        Row: {
          campanha_id: string
          contato: string
          criado_em: string
          enviado_em: string | null
          id: string
          nome: string | null
          ref_id: string | null
          ref_tipo: string | null
          status: string
        }
        Insert: {
          campanha_id: string
          contato: string
          criado_em?: string
          enviado_em?: string | null
          id?: string
          nome?: string | null
          ref_id?: string | null
          ref_tipo?: string | null
          status?: string
        }
        Update: {
          campanha_id?: string
          contato?: string
          criado_em?: string
          enviado_em?: string | null
          id?: string
          nome?: string | null
          ref_id?: string | null
          ref_tipo?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanha_destinatarios_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas_comunicacao"
            referencedColumns: ["id"]
          },
        ]
      }
      campanhas_comunicacao: {
        Row: {
          assunto: string | null
          canal: string
          criado_em: string
          criado_por: string | null
          enviada_em: string | null
          filtros: Json | null
          id: string
          mensagem: string
          publico: string
          status: string
          titulo: string
          total_destinatarios: number | null
          total_enviados: number | null
        }
        Insert: {
          assunto?: string | null
          canal: string
          criado_em?: string
          criado_por?: string | null
          enviada_em?: string | null
          filtros?: Json | null
          id?: string
          mensagem: string
          publico: string
          status?: string
          titulo: string
          total_destinatarios?: number | null
          total_enviados?: number | null
        }
        Update: {
          assunto?: string | null
          canal?: string
          criado_em?: string
          criado_por?: string | null
          enviada_em?: string | null
          filtros?: Json | null
          id?: string
          mensagem?: string
          publico?: string
          status?: string
          titulo?: string
          total_destinatarios?: number | null
          total_enviados?: number | null
        }
        Relationships: []
      }
      candidato_areas: {
        Row: {
          area_id: string
          candidato_id: string
          criado_em: string | null
          id: string
        }
        Insert: {
          area_id: string
          candidato_id: string
          criado_em?: string | null
          id?: string
        }
        Update: {
          area_id?: string
          candidato_id?: string
          criado_em?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidato_areas_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_atuacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidato_areas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidato_areas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidato_areas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
        ]
      }
      candidato_cbo_sugestoes: {
        Row: {
          candidato_id: string
          cbo_codigo: string
          cbo_titulo: string
          confianca: string
          confirmado_em: string | null
          confirmado_por: string | null
          criado_em: string
          id: string
          justificativa: string | null
          origem_campos: string | null
          prioridade: number
          status: string
        }
        Insert: {
          candidato_id: string
          cbo_codigo: string
          cbo_titulo: string
          confianca: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          criado_em?: string
          id?: string
          justificativa?: string | null
          origem_campos?: string | null
          prioridade: number
          status?: string
        }
        Update: {
          candidato_id?: string
          cbo_codigo?: string
          cbo_titulo?: string
          confianca?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          criado_em?: string
          id?: string
          justificativa?: string | null
          origem_campos?: string | null
          prioridade?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidato_cbo_sugestoes_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidato_cbo_sugestoes_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidato_cbo_sugestoes_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
        ]
      }
      candidato_cursos: {
        Row: {
          candidato_id: string
          criado_em: string | null
          curso_id: string
          id: string
          status: string
        }
        Insert: {
          candidato_id: string
          criado_em?: string | null
          curso_id: string
          id?: string
          status?: string
        }
        Update: {
          candidato_id?: string
          criado_em?: string | null
          curso_id?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidato_cursos_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidato_cursos_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidato_cursos_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
          {
            foreignKeyName: "candidato_cursos_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cursos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      candidatos: {
        Row: {
          acao_mutirao_id: string | null
          area_atuacao_desejada: string | null
          avatar_url: string | null
          bairro: string | null
          canais_preferidos: string[] | null
          canal_preferido: string | null
          cbo_codigo: string | null
          cbo_titulo: string | null
          cep: string | null
          cidade: string | null
          cnh: string | null
          como_chamar: string | null
          complemento: string | null
          conta_ativa: boolean | null
          cpf: string | null
          criado_em: string | null
          curso_desejado: string | null
          cursos_tecnicos: string | null
          data_nascimento: string | null
          email: string | null
          endereco: string | null
          escolaridade: string | null
          estado: string | null
          experiencia_profissional: string | null
          geo_atualizado_em: string | null
          geo_status: string | null
          geom: unknown
          horario_preferido: string | null
          horarios_preferidos: string[] | null
          id: string
          idioma: string | null
          interesse_curso: boolean | null
          is_pcd: boolean | null
          latitude: number | null
          longitude: number | null
          matriculado: boolean | null
          nome_completo: string
          numero: string | null
          origem_cadastro: string | null
          origem_cbo: string | null
          quer_empreender: boolean | null
          score_geral: number | null
          sexo: string | null
          situacao_atual: string | null
          skills: string[] | null
          status: string | null
          telefone: string | null
          telefone_secundario: string | null
          tem_mei: boolean | null
          user_id: string
          video_url: string | null
        }
        Insert: {
          acao_mutirao_id?: string | null
          area_atuacao_desejada?: string | null
          avatar_url?: string | null
          bairro?: string | null
          canais_preferidos?: string[] | null
          canal_preferido?: string | null
          cbo_codigo?: string | null
          cbo_titulo?: string | null
          cep?: string | null
          cidade?: string | null
          cnh?: string | null
          como_chamar?: string | null
          complemento?: string | null
          conta_ativa?: boolean | null
          cpf?: string | null
          criado_em?: string | null
          curso_desejado?: string | null
          cursos_tecnicos?: string | null
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          escolaridade?: string | null
          estado?: string | null
          experiencia_profissional?: string | null
          geo_atualizado_em?: string | null
          geo_status?: string | null
          geom?: unknown
          horario_preferido?: string | null
          horarios_preferidos?: string[] | null
          id?: string
          idioma?: string | null
          interesse_curso?: boolean | null
          is_pcd?: boolean | null
          latitude?: number | null
          longitude?: number | null
          matriculado?: boolean | null
          nome_completo: string
          numero?: string | null
          origem_cadastro?: string | null
          origem_cbo?: string | null
          quer_empreender?: boolean | null
          score_geral?: number | null
          sexo?: string | null
          situacao_atual?: string | null
          skills?: string[] | null
          status?: string | null
          telefone?: string | null
          telefone_secundario?: string | null
          tem_mei?: boolean | null
          user_id: string
          video_url?: string | null
        }
        Update: {
          acao_mutirao_id?: string | null
          area_atuacao_desejada?: string | null
          avatar_url?: string | null
          bairro?: string | null
          canais_preferidos?: string[] | null
          canal_preferido?: string | null
          cbo_codigo?: string | null
          cbo_titulo?: string | null
          cep?: string | null
          cidade?: string | null
          cnh?: string | null
          como_chamar?: string | null
          complemento?: string | null
          conta_ativa?: boolean | null
          cpf?: string | null
          criado_em?: string | null
          curso_desejado?: string | null
          cursos_tecnicos?: string | null
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          escolaridade?: string | null
          estado?: string | null
          experiencia_profissional?: string | null
          geo_atualizado_em?: string | null
          geo_status?: string | null
          geom?: unknown
          horario_preferido?: string | null
          horarios_preferidos?: string[] | null
          id?: string
          idioma?: string | null
          interesse_curso?: boolean | null
          is_pcd?: boolean | null
          latitude?: number | null
          longitude?: number | null
          matriculado?: boolean | null
          nome_completo?: string
          numero?: string | null
          origem_cadastro?: string | null
          origem_cbo?: string | null
          quer_empreender?: boolean | null
          score_geral?: number | null
          sexo?: string | null
          situacao_atual?: string | null
          skills?: string[] | null
          status?: string | null
          telefone?: string | null
          telefone_secundario?: string | null
          tem_mei?: boolean | null
          user_id?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidatos_acao_mutirao_id_fkey"
            columns: ["acao_mutirao_id"]
            isOneToOne: false
            referencedRelation: "acoes_mutirao"
            referencedColumns: ["id"]
          },
        ]
      }
      candidaturas: {
        Row: {
          candidato_id: string
          criado_em: string | null
          encaminhado_em: string | null
          etapa: string | null
          id: string
          observacao_empresa: string | null
          parecer_secretaria: string | null
          resultado: string | null
          resultado_em: string | null
          score_detalhes: Json | null
          score_ia: number | null
          vaga_id: string
        }
        Insert: {
          candidato_id: string
          criado_em?: string | null
          encaminhado_em?: string | null
          etapa?: string | null
          id?: string
          observacao_empresa?: string | null
          parecer_secretaria?: string | null
          resultado?: string | null
          resultado_em?: string | null
          score_detalhes?: Json | null
          score_ia?: number | null
          vaga_id: string
        }
        Update: {
          candidato_id?: string
          criado_em?: string | null
          encaminhado_em?: string | null
          etapa?: string | null
          id?: string
          observacao_empresa?: string | null
          parecer_secretaria?: string | null
          resultado?: string | null
          resultado_em?: string | null
          score_detalhes?: Json | null
          score_ia?: number | null
          vaga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidaturas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidaturas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidaturas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
          {
            foreignKeyName: "candidaturas_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidaturas_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vw_vagas_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      cbo_classificacao_jobs: {
        Row: {
          alta: number
          atualizado_em: string
          baixa: number
          finalizado_em: string | null
          id: string
          iniciado_em: string
          lotes: number
          media: number
          processados: number
          status: string
          ultimo_erro: string | null
          usuario_id: string
        }
        Insert: {
          alta?: number
          atualizado_em?: string
          baixa?: number
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          lotes?: number
          media?: number
          processados?: number
          status?: string
          ultimo_erro?: string | null
          usuario_id: string
        }
        Update: {
          alta?: number
          atualizado_em?: string
          baixa?: number
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          lotes?: number
          media?: number
          processados?: number
          status?: string
          ultimo_erro?: string | null
          usuario_id?: string
        }
        Relationships: []
      }
      cbos_ref: {
        Row: {
          codigo: string
          criado_em: string
          descricao: string | null
          familia: string | null
          titulo: string
        }
        Insert: {
          codigo: string
          criado_em?: string
          descricao?: string | null
          familia?: string | null
          titulo: string
        }
        Update: {
          codigo?: string
          criado_em?: string
          descricao?: string | null
          familia?: string | null
          titulo?: string
        }
        Relationships: []
      }
      cnaes_ref: {
        Row: {
          codigo: string
          descricao: string
          divisao: string | null
          id: number
          secao: string | null
        }
        Insert: {
          codigo: string
          descricao: string
          divisao?: string | null
          id?: number
          secao?: string | null
        }
        Update: {
          codigo?: string
          descricao?: string
          divisao?: string | null
          id?: number
          secao?: string | null
        }
        Relationships: []
      }
      coach_mensagens: {
        Row: {
          candidato_id: string
          contexto: Json
          criada_em: string
          id: string
          lida: boolean
          mensagem: string
          tipo: string
          titulo: string
        }
        Insert: {
          candidato_id: string
          contexto?: Json
          criada_em?: string
          id?: string
          lida?: boolean
          mensagem: string
          tipo?: string
          titulo: string
        }
        Update: {
          candidato_id?: string
          contexto?: Json
          criada_em?: string
          id?: string
          lida?: boolean
          mensagem?: string
          tipo?: string
          titulo?: string
        }
        Relationships: []
      }
      coach_preferencias: {
        Row: {
          ativo: boolean
          atualizado_em: string
          candidato_id: string
          horario_matinal: string
          tom_preferido: string
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          candidato_id: string
          horario_matinal?: string
          tom_preferido?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          candidato_id?: string
          horario_matinal?: string
          tom_preferido?: string
        }
        Relationships: []
      }
      convenios: {
        Row: {
          criado_em: string
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          id: string
          instituicao_id: string
          status: string
          titulo: string
        }
        Insert: {
          criado_em?: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          id?: string
          instituicao_id: string
          status?: string
          titulo: string
        }
        Update: {
          criado_em?: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          id?: string
          instituicao_id?: string
          status?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "convenios_instituicao_id_fkey"
            columns: ["instituicao_id"]
            isOneToOne: false
            referencedRelation: "instituicoes_ensino"
            referencedColumns: ["id"]
          },
        ]
      }
      convites_perfil: {
        Row: {
          canal: string
          candidato_id: string
          confirmado_em: string | null
          confirmado_por: string | null
          enviado_em: string | null
          erro_envio: string | null
          id: string
          mensagem_preview: string | null
          respondido_em: string | null
          status: string
          sugerido_em: string
          sugerido_por: string | null
          vaga_id: string
        }
        Insert: {
          canal?: string
          candidato_id: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          enviado_em?: string | null
          erro_envio?: string | null
          id?: string
          mensagem_preview?: string | null
          respondido_em?: string | null
          status?: string
          sugerido_em?: string
          sugerido_por?: string | null
          vaga_id: string
        }
        Update: {
          canal?: string
          candidato_id?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          enviado_em?: string | null
          erro_envio?: string | null
          id?: string
          mensagem_preview?: string | null
          respondido_em?: string | null
          status?: string
          sugerido_em?: string
          sugerido_por?: string | null
          vaga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "convites_perfil_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convites_perfil_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convites_perfil_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
          {
            foreignKeyName: "convites_perfil_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convites_perfil_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vw_vagas_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      cursos_catalogo: {
        Row: {
          area_id: string | null
          criado_em: string | null
          id: string
          nome: string
          tipo: string
        }
        Insert: {
          area_id?: string | null
          criado_em?: string | null
          id?: string
          nome: string
          tipo?: string
        }
        Update: {
          area_id?: string | null
          criado_em?: string | null
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "cursos_catalogo_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_atuacao"
            referencedColumns: ["id"]
          },
        ]
      }
      distritos: {
        Row: {
          id: number
          nome: string
          regiao: string | null
        }
        Insert: {
          id?: number
          nome: string
          regiao?: string | null
        }
        Update: {
          id?: number
          nome?: string
          regiao?: string | null
        }
        Relationships: []
      }
      ead_aulas: {
        Row: {
          conteudo_md: string | null
          criado_em: string
          duracao_min: number | null
          id: string
          modulo_id: string
          ordem: number
          storage_path: string | null
          tipo: string
          titulo: string
          video_url: string | null
          xp: number
        }
        Insert: {
          conteudo_md?: string | null
          criado_em?: string
          duracao_min?: number | null
          id?: string
          modulo_id: string
          ordem?: number
          storage_path?: string | null
          tipo: string
          titulo: string
          video_url?: string | null
          xp?: number
        }
        Update: {
          conteudo_md?: string | null
          criado_em?: string
          duracao_min?: number | null
          id?: string
          modulo_id?: string
          ordem?: number
          storage_path?: string | null
          tipo?: string
          titulo?: string
          video_url?: string | null
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "ead_aulas_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "ead_modulos"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_certificados: {
        Row: {
          codigo: string
          emitido_em: string
          id: string
          matricula_id: string
          pdf_url: string | null
        }
        Insert: {
          codigo?: string
          emitido_em?: string
          id?: string
          matricula_id: string
          pdf_url?: string | null
        }
        Update: {
          codigo?: string
          emitido_em?: string
          id?: string
          matricula_id?: string
          pdf_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ead_certificados_matricula_id_fkey"
            columns: ["matricula_id"]
            isOneToOne: true
            referencedRelation: "ead_matriculas"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_conquistas: {
        Row: {
          codigo: string
          criado_em: string
          criterio: Json
          descricao: string | null
          icone: string | null
          id: string
          nome: string
          xp_bonus: number
        }
        Insert: {
          codigo: string
          criado_em?: string
          criterio?: Json
          descricao?: string | null
          icone?: string | null
          id?: string
          nome: string
          xp_bonus?: number
        }
        Update: {
          codigo?: string
          criado_em?: string
          criterio?: Json
          descricao?: string | null
          icone?: string | null
          id?: string
          nome?: string
          xp_bonus?: number
        }
        Relationships: []
      }
      ead_conquistas_candidato: {
        Row: {
          candidato_id: string
          conquista_id: string
          conquistada_em: string
          id: string
        }
        Insert: {
          candidato_id: string
          conquista_id: string
          conquistada_em?: string
          id?: string
        }
        Update: {
          candidato_id?: string
          conquista_id?: string
          conquistada_em?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ead_conquistas_candidato_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_conquistas_candidato_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_conquistas_candidato_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
          {
            foreignKeyName: "ead_conquistas_candidato_conquista_id_fkey"
            columns: ["conquista_id"]
            isOneToOne: false
            referencedRelation: "ead_conquistas"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_cursos: {
        Row: {
          area_id: string | null
          atualizado_em: string
          capa_url: string | null
          carga_horaria_min: number | null
          criado_em: string
          criado_por: string | null
          descricao: string | null
          destaque: boolean | null
          id: string
          nivel: string
          nota_minima_aprovacao: number | null
          status: string
          tags: string[] | null
          titulo: string
        }
        Insert: {
          area_id?: string | null
          atualizado_em?: string
          capa_url?: string | null
          carga_horaria_min?: number | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          destaque?: boolean | null
          id?: string
          nivel?: string
          nota_minima_aprovacao?: number | null
          status?: string
          tags?: string[] | null
          titulo: string
        }
        Update: {
          area_id?: string | null
          atualizado_em?: string
          capa_url?: string | null
          carga_horaria_min?: number | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          destaque?: boolean | null
          id?: string
          nivel?: string
          nota_minima_aprovacao?: number | null
          status?: string
          tags?: string[] | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "ead_cursos_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_atuacao"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_matriculas: {
        Row: {
          candidato_id: string
          concluido_em: string | null
          curso_id: string
          id: string
          iniciado_em: string
          nota_final: number | null
          progresso_pct: number
          status: string
        }
        Insert: {
          candidato_id: string
          concluido_em?: string | null
          curso_id: string
          id?: string
          iniciado_em?: string
          nota_final?: number | null
          progresso_pct?: number
          status?: string
        }
        Update: {
          candidato_id?: string
          concluido_em?: string | null
          curso_id?: string
          id?: string
          iniciado_em?: string
          nota_final?: number | null
          progresso_pct?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ead_matriculas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_matriculas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_matriculas_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
          {
            foreignKeyName: "ead_matriculas_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "ead_cursos"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_modulos: {
        Row: {
          criado_em: string
          curso_id: string
          descricao: string | null
          id: string
          ordem: number
          titulo: string
        }
        Insert: {
          criado_em?: string
          curso_id: string
          descricao?: string | null
          id?: string
          ordem?: number
          titulo: string
        }
        Update: {
          criado_em?: string
          curso_id?: string
          descricao?: string | null
          id?: string
          ordem?: number
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "ead_modulos_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "ead_cursos"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_notificacoes: {
        Row: {
          candidato_id: string
          criada_em: string
          curso_id: string | null
          id: string
          lida: boolean
          mensagem: string | null
          tipo: string
          titulo: string
        }
        Insert: {
          candidato_id: string
          criada_em?: string
          curso_id?: string | null
          id?: string
          lida?: boolean
          mensagem?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          candidato_id?: string
          criada_em?: string
          curso_id?: string | null
          id?: string
          lida?: boolean
          mensagem?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: []
      }
      ead_progresso_aulas: {
        Row: {
          aula_id: string
          concluida: boolean
          concluida_em: string | null
          id: string
          matricula_id: string
          nota_quiz: number | null
          tempo_assistido_seg: number | null
        }
        Insert: {
          aula_id: string
          concluida?: boolean
          concluida_em?: string | null
          id?: string
          matricula_id: string
          nota_quiz?: number | null
          tempo_assistido_seg?: number | null
        }
        Update: {
          aula_id?: string
          concluida?: boolean
          concluida_em?: string | null
          id?: string
          matricula_id?: string
          nota_quiz?: number | null
          tempo_assistido_seg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ead_progresso_aulas_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "ead_aulas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_progresso_aulas_matricula_id_fkey"
            columns: ["matricula_id"]
            isOneToOne: false
            referencedRelation: "ead_matriculas"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_quiz_opcoes: {
        Row: {
          correta: boolean
          id: string
          ordem: number
          questao_id: string
          texto: string
        }
        Insert: {
          correta?: boolean
          id?: string
          ordem?: number
          questao_id: string
          texto: string
        }
        Update: {
          correta?: boolean
          id?: string
          ordem?: number
          questao_id?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "ead_quiz_opcoes_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "ead_quiz_questoes"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_quiz_questoes: {
        Row: {
          aula_id: string
          enunciado: string
          id: string
          ordem: number
        }
        Insert: {
          aula_id: string
          enunciado: string
          id?: string
          ordem?: number
        }
        Update: {
          aula_id?: string
          enunciado?: string
          id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "ead_quiz_questoes_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "ead_aulas"
            referencedColumns: ["id"]
          },
        ]
      }
      ead_ranking_optin: {
        Row: {
          atualizado_em: string
          candidato_id: string
          optin: boolean
        }
        Insert: {
          atualizado_em?: string
          candidato_id: string
          optin?: boolean
        }
        Update: {
          atualizado_em?: string
          candidato_id?: string
          optin?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ead_ranking_optin_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: true
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_ranking_optin_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: true
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_ranking_optin_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: true
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
        ]
      }
      ead_xp_eventos: {
        Row: {
          candidato_id: string
          criado_em: string
          id: string
          ref_id: string | null
          tipo: string
          xp: number
        }
        Insert: {
          candidato_id: string
          criado_em?: string
          id?: string
          ref_id?: string | null
          tipo: string
          xp: number
        }
        Update: {
          candidato_id?: string
          criado_em?: string
          id?: string
          ref_id?: string | null
          tipo?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "ead_xp_eventos_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_xp_eventos_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ead_xp_eventos_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
        ]
      }
      empresa_cnaes: {
        Row: {
          cnae_codigo: string
          criado_em: string | null
          empresa_id: string
          id: string
          tipo: string | null
        }
        Insert: {
          cnae_codigo: string
          criado_em?: string | null
          empresa_id: string
          id?: string
          tipo?: string | null
        }
        Update: {
          cnae_codigo?: string
          criado_em?: string | null
          empresa_id?: string
          id?: string
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_cnaes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_cnaes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_economico: {
        Row: {
          criado_em: string | null
          dificuldade_credito: string | null
          empresa_id: string
          exporta: boolean | null
          faturamento_faixa: string | null
          fontes_credito: string[] | null
          id: string
          investimento_previsto: boolean | null
          investimento_tipo: string | null
          investimento_valor_faixa: string | null
          mercado_atendido: string[] | null
          mercados_destino: string[] | null
          pct_fornecedores_locais: number | null
          produtos_exportados: string[] | null
          tem_acesso_credito: boolean | null
        }
        Insert: {
          criado_em?: string | null
          dificuldade_credito?: string | null
          empresa_id: string
          exporta?: boolean | null
          faturamento_faixa?: string | null
          fontes_credito?: string[] | null
          id?: string
          investimento_previsto?: boolean | null
          investimento_tipo?: string | null
          investimento_valor_faixa?: string | null
          mercado_atendido?: string[] | null
          mercados_destino?: string[] | null
          pct_fornecedores_locais?: number | null
          produtos_exportados?: string[] | null
          tem_acesso_credito?: boolean | null
        }
        Update: {
          criado_em?: string | null
          dificuldade_credito?: string | null
          empresa_id?: string
          exporta?: boolean | null
          faturamento_faixa?: string | null
          fontes_credito?: string[] | null
          id?: string
          investimento_previsto?: boolean | null
          investimento_tipo?: string | null
          investimento_valor_faixa?: string | null
          mercado_atendido?: string[] | null
          mercados_destino?: string[] | null
          pct_fornecedores_locais?: number | null
          produtos_exportados?: string[] | null
          tem_acesso_credito?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_economico_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_economico_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_esg: {
        Row: {
          criado_em: string | null
          descarte_adequado: boolean | null
          descricao_acoes_sociais: string | null
          emprega_comunidades_vulneraveis: boolean | null
          empresa_id: string
          gera_residuos: boolean | null
          id: string
          realiza_acoes_sociais: boolean | null
          tem_licenca_ambiental: boolean | null
          tipo_energia: string[] | null
          tipo_licenca: string | null
          tipos_residuos: string[] | null
          usa_energia_renovavel: boolean | null
          validade_licenca: string | null
          volume_residuos_mensal: string | null
        }
        Insert: {
          criado_em?: string | null
          descarte_adequado?: boolean | null
          descricao_acoes_sociais?: string | null
          emprega_comunidades_vulneraveis?: boolean | null
          empresa_id: string
          gera_residuos?: boolean | null
          id?: string
          realiza_acoes_sociais?: boolean | null
          tem_licenca_ambiental?: boolean | null
          tipo_energia?: string[] | null
          tipo_licenca?: string | null
          tipos_residuos?: string[] | null
          usa_energia_renovavel?: boolean | null
          validade_licenca?: string | null
          volume_residuos_mensal?: string | null
        }
        Update: {
          criado_em?: string | null
          descarte_adequado?: boolean | null
          descricao_acoes_sociais?: string | null
          emprega_comunidades_vulneraveis?: boolean | null
          empresa_id?: string
          gera_residuos?: boolean | null
          id?: string
          realiza_acoes_sociais?: boolean | null
          tem_licenca_ambiental?: boolean | null
          tipo_energia?: string[] | null
          tipo_licenca?: string | null
          tipos_residuos?: string[] | null
          usa_energia_renovavel?: boolean | null
          validade_licenca?: string | null
          volume_residuos_mensal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_esg_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_esg_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_inovacao: {
        Row: {
          criado_em: string | null
          empresa_id: string
          id: string
          instituicoes_interesse: string[] | null
          interesse_parceria_academica: boolean | null
          investe_pd: boolean | null
          nivel_digitalizacao: number | null
          plataformas_digitais: string[] | null
          tem_pi: boolean | null
          tipo_pi: string[] | null
          usa_ecommerce: boolean | null
          valor_pd_faixa: string | null
        }
        Insert: {
          criado_em?: string | null
          empresa_id: string
          id?: string
          instituicoes_interesse?: string[] | null
          interesse_parceria_academica?: boolean | null
          investe_pd?: boolean | null
          nivel_digitalizacao?: number | null
          plataformas_digitais?: string[] | null
          tem_pi?: boolean | null
          tipo_pi?: string[] | null
          usa_ecommerce?: boolean | null
          valor_pd_faixa?: string | null
        }
        Update: {
          criado_em?: string | null
          empresa_id?: string
          id?: string
          instituicoes_interesse?: string[] | null
          interesse_parceria_academica?: boolean | null
          investe_pd?: boolean | null
          nivel_digitalizacao?: number | null
          plataformas_digitais?: string[] | null
          tem_pi?: boolean | null
          tipo_pi?: string[] | null
          usa_ecommerce?: boolean | null
          valor_pd_faixa?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_inovacao_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_inovacao_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_interacoes: {
        Row: {
          anexo_url: string | null
          assunto: string
          atualizado_em: string
          criado_em: string
          data_interacao: string
          descricao: string | null
          empresa_id: string
          id: string
          proxima_acao: string | null
          proxima_acao_data: string | null
          responsavel_user_id: string | null
          tipo: string
        }
        Insert: {
          anexo_url?: string | null
          assunto: string
          atualizado_em?: string
          criado_em?: string
          data_interacao?: string
          descricao?: string | null
          empresa_id: string
          id?: string
          proxima_acao?: string | null
          proxima_acao_data?: string | null
          responsavel_user_id?: string | null
          tipo?: string
        }
        Update: {
          anexo_url?: string | null
          assunto?: string
          atualizado_em?: string
          criado_em?: string
          data_interacao?: string
          descricao?: string | null
          empresa_id?: string
          id?: string
          proxima_acao?: string | null
          proxima_acao_data?: string | null
          responsavel_user_id?: string | null
          tipo?: string
        }
        Relationships: []
      }
      empresa_localizacao: {
        Row: {
          bairro: string | null
          cep: string | null
          criado_em: string | null
          distrito: string | null
          empresa_id: string
          endereco: string | null
          geom: unknown
          id: string
          latitude: number | null
          longitude: number | null
        }
        Insert: {
          bairro?: string | null
          cep?: string | null
          criado_em?: string | null
          distrito?: string | null
          empresa_id: string
          endereco?: string | null
          geom?: unknown
          id?: string
          latitude?: number | null
          longitude?: number | null
        }
        Update: {
          bairro?: string | null
          cep?: string | null
          criado_em?: string | null
          distrito?: string | null
          empresa_id?: string
          endereco?: string | null
          geom?: unknown
          id?: string
          latitude?: number | null
          longitude?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_localizacao_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_localizacao_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_pessoas: {
        Row: {
          criado_em: string | null
          emprega_pcd: boolean | null
          empresa_id: string
          faixa_salarial_predominante: string | null
          funcionarios_ipojuca: number | null
          funcoes_demandadas: string[] | null
          id: string
          pct_jovens_vulneraveis: number | null
          pct_mao_obra_local: number | null
          pct_mulheres_lideranca: number | null
          qtd_pcd: number | null
          total_funcionarios: number | null
          vagas_abertas: number | null
        }
        Insert: {
          criado_em?: string | null
          emprega_pcd?: boolean | null
          empresa_id: string
          faixa_salarial_predominante?: string | null
          funcionarios_ipojuca?: number | null
          funcoes_demandadas?: string[] | null
          id?: string
          pct_jovens_vulneraveis?: number | null
          pct_mao_obra_local?: number | null
          pct_mulheres_lideranca?: number | null
          qtd_pcd?: number | null
          total_funcionarios?: number | null
          vagas_abertas?: number | null
        }
        Update: {
          criado_em?: string | null
          emprega_pcd?: boolean | null
          empresa_id?: string
          faixa_salarial_predominante?: string | null
          funcionarios_ipojuca?: number | null
          funcoes_demandadas?: string[] | null
          id?: string
          pct_jovens_vulneraveis?: number | null
          pct_mao_obra_local?: number | null
          pct_mulheres_lideranca?: number | null
          qtd_pcd?: number | null
          total_funcionarios?: number | null
          vagas_abertas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_pessoas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_pessoas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_relacionamento: {
        Row: {
          canal_preferido: string | null
          criado_em: string | null
          empresa_id: string
          id: string
          interesse_apl: boolean | null
          nps_comentario: string | null
          nps_score: number | null
          participou_programas_anteriores: boolean | null
          principais_dificuldades: string[] | null
          programas_participados: string[] | null
          setor_apl: string | null
        }
        Insert: {
          canal_preferido?: string | null
          criado_em?: string | null
          empresa_id: string
          id?: string
          interesse_apl?: boolean | null
          nps_comentario?: string | null
          nps_score?: number | null
          participou_programas_anteriores?: boolean | null
          principais_dificuldades?: string[] | null
          programas_participados?: string[] | null
          setor_apl?: string | null
        }
        Update: {
          canal_preferido?: string | null
          criado_em?: string | null
          empresa_id?: string
          id?: string
          interesse_apl?: boolean | null
          nps_comentario?: string | null
          nps_score?: number | null
          participou_programas_anteriores?: boolean | null
          principais_dificuldades?: string[] | null
          programas_participados?: string[] | null
          setor_apl?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_relacionamento_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_relacionamento_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_responsavel: {
        Row: {
          cargo: string | null
          cpf: string | null
          criado_em: string | null
          email: string | null
          empresa_id: string
          id: string
          nome: string
          telefone: string | null
        }
        Insert: {
          cargo?: string | null
          cpf?: string | null
          criado_em?: string | null
          email?: string | null
          empresa_id: string
          id?: string
          nome: string
          telefone?: string | null
        }
        Update: {
          cargo?: string | null
          cpf?: string | null
          criado_em?: string | null
          email?: string | null
          empresa_id?: string
          id?: string
          nome?: string
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_responsavel_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_responsavel_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          cnpj: string | null
          conta_ativa: boolean
          criado_em: string | null
          cultura: Json | null
          descricao: string | null
          id: string
          natureza_juridica: string | null
          nome: string
          pct_preenchimento: number | null
          porte: string | null
          regime_tributario: string | null
          setor: string | null
          user_id: string
        }
        Insert: {
          cnpj?: string | null
          conta_ativa?: boolean
          criado_em?: string | null
          cultura?: Json | null
          descricao?: string | null
          id?: string
          natureza_juridica?: string | null
          nome: string
          pct_preenchimento?: number | null
          porte?: string | null
          regime_tributario?: string | null
          setor?: string | null
          user_id: string
        }
        Update: {
          cnpj?: string | null
          conta_ativa?: boolean
          criado_em?: string | null
          cultura?: Json | null
          descricao?: string | null
          id?: string
          natureza_juridica?: string | null
          nome?: string
          pct_preenchimento?: number | null
          porte?: string | null
          regime_tributario?: string | null
          setor?: string | null
          user_id?: string
        }
        Relationships: []
      }
      entrevistas: {
        Row: {
          candidatura_id: string
          criado_em: string | null
          data_hora: string
          id: string
          local: string | null
          observacoes: string | null
          status: string | null
        }
        Insert: {
          candidatura_id: string
          criado_em?: string | null
          data_hora: string
          id?: string
          local?: string | null
          observacoes?: string | null
          status?: string | null
        }
        Update: {
          candidatura_id?: string
          criado_em?: string | null
          data_hora?: string
          id?: string
          local?: string | null
          observacoes?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entrevistas_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      indicadores_empresas: {
        Row: {
          criado_em: string | null
          id: string
          nome: string
          periodo: string | null
          unidade: string | null
          valor: number
        }
        Insert: {
          criado_em?: string | null
          id?: string
          nome: string
          periodo?: string | null
          unidade?: string | null
          valor: number
        }
        Update: {
          criado_em?: string | null
          id?: string
          nome?: string
          periodo?: string | null
          unidade?: string | null
          valor?: number
        }
        Relationships: []
      }
      inscricoes_programas: {
        Row: {
          criado_em: string | null
          empresa_id: string
          id: string
          programa_id: string
          status: string | null
        }
        Insert: {
          criado_em?: string | null
          empresa_id: string
          id?: string
          programa_id: string
          status?: string | null
        }
        Update: {
          criado_em?: string | null
          empresa_id?: string
          id?: string
          programa_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inscricoes_programas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inscricoes_programas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inscricoes_programas_programa_id_fkey"
            columns: ["programa_id"]
            isOneToOne: false
            referencedRelation: "programas"
            referencedColumns: ["id"]
          },
        ]
      }
      instituicoes_ensino: {
        Row: {
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          criado_em: string
          id: string
          nome: string
          observacoes: string | null
          tipo: string
        }
        Insert: {
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          criado_em?: string
          id?: string
          nome: string
          observacoes?: string | null
          tipo?: string
        }
        Update: {
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          criado_em?: string
          id?: string
          nome?: string
          observacoes?: string | null
          tipo?: string
        }
        Relationships: []
      }
      leads_investimento: {
        Row: {
          atualizado_em: string
          cnpj: string | null
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          criado_em: string
          empresa_nome: string
          id: string
          investimento_estimado_faixa: string | null
          observacoes: string | null
          origem: string | null
          potencial_empregos: number | null
          responsavel_id: string | null
          setor: string | null
          status: string
        }
        Insert: {
          atualizado_em?: string
          cnpj?: string | null
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          criado_em?: string
          empresa_nome: string
          id?: string
          investimento_estimado_faixa?: string | null
          observacoes?: string | null
          origem?: string | null
          potencial_empregos?: number | null
          responsavel_id?: string | null
          setor?: string | null
          status?: string
        }
        Update: {
          atualizado_em?: string
          cnpj?: string | null
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          criado_em?: string
          empresa_nome?: string
          id?: string
          investimento_estimado_faixa?: string | null
          observacoes?: string | null
          origem?: string | null
          potencial_empregos?: number | null
          responsavel_id?: string | null
          setor?: string | null
          status?: string
        }
        Relationships: []
      }
      mutirao_rate_limit: {
        Row: {
          created_at: string
          id: string
          ip_address: string
        }
        Insert: {
          created_at?: string
          id?: string
          ip_address: string
        }
        Update: {
          created_at?: string
          id?: string
          ip_address?: string
        }
        Relationships: []
      }
      naturezas_juridicas: {
        Row: {
          codigo: string
          id: number
          nome: string
        }
        Insert: {
          codigo: string
          id?: number
          nome: string
        }
        Update: {
          codigo?: string
          id?: number
          nome?: string
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          conteudo: string | null
          criado_em: string | null
          id: string
          lida: boolean | null
          tipo: string | null
          user_id: string
        }
        Insert: {
          conteudo?: string | null
          criado_em?: string | null
          id?: string
          lida?: boolean | null
          tipo?: string | null
          user_id: string
        }
        Update: {
          conteudo?: string | null
          criado_em?: string | null
          id?: string
          lida?: boolean | null
          tipo?: string | null
          user_id?: string
        }
        Relationships: []
      }
      nps_historico: {
        Row: {
          ano: number
          comentario: string | null
          criado_em: string | null
          empresa_id: string
          id: string
          score: number
        }
        Insert: {
          ano: number
          comentario?: string | null
          criado_em?: string | null
          empresa_id: string
          id?: string
          score: number
        }
        Update: {
          ano?: number
          comentario?: string | null
          criado_em?: string | null
          empresa_id?: string
          id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "nps_historico_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_historico_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_comportamental_vaga: {
        Row: {
          arquetipo: string | null
          criado_em: string | null
          id: string
          peso_abertura: number | null
          peso_agradabilidade: number | null
          peso_c: number | null
          peso_consciencia: number | null
          peso_d: number | null
          peso_extroversao: number | null
          peso_i: number | null
          peso_neuroticismo: number | null
          peso_s: number | null
          resp_atencao_detalhe: string | null
          resp_imprevistos: string | null
          resp_lideranca: boolean | null
          resp_publico_externo: boolean | null
          resp_ritmo: string | null
          resp_trabalho_equipe: string | null
          vaga_id: string
        }
        Insert: {
          arquetipo?: string | null
          criado_em?: string | null
          id?: string
          peso_abertura?: number | null
          peso_agradabilidade?: number | null
          peso_c?: number | null
          peso_consciencia?: number | null
          peso_d?: number | null
          peso_extroversao?: number | null
          peso_i?: number | null
          peso_neuroticismo?: number | null
          peso_s?: number | null
          resp_atencao_detalhe?: string | null
          resp_imprevistos?: string | null
          resp_lideranca?: boolean | null
          resp_publico_externo?: boolean | null
          resp_ritmo?: string | null
          resp_trabalho_equipe?: string | null
          vaga_id: string
        }
        Update: {
          arquetipo?: string | null
          criado_em?: string | null
          id?: string
          peso_abertura?: number | null
          peso_agradabilidade?: number | null
          peso_c?: number | null
          peso_consciencia?: number | null
          peso_d?: number | null
          peso_extroversao?: number | null
          peso_i?: number | null
          peso_neuroticismo?: number | null
          peso_s?: number | null
          resp_atencao_detalhe?: string | null
          resp_imprevistos?: string | null
          resp_lideranca?: boolean | null
          resp_publico_externo?: boolean | null
          resp_ritmo?: string | null
          resp_trabalho_equipe?: string | null
          vaga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_comportamental_vaga_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: true
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfil_comportamental_vaga_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: true
            referencedRelation: "vw_vagas_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis_comportamentais: {
        Row: {
          avaliacao_id: string
          bf_abertura: number | null
          bf_agradabilidade: number | null
          bf_consciencia: number | null
          bf_extroversao: number | null
          bf_neuroticismo: number | null
          candidato_id: string
          criado_em: string | null
          descricao_perfil: string | null
          id: string
          perfil_primario: string | null
          perfil_secundario: string | null
          pontos_atencao: string[] | null
          pontos_fortes: string[] | null
          risco_turnover: string | null
          score_c: number | null
          score_d: number | null
          score_i: number | null
          score_s: number | null
          vagas_ideais: string[] | null
        }
        Insert: {
          avaliacao_id: string
          bf_abertura?: number | null
          bf_agradabilidade?: number | null
          bf_consciencia?: number | null
          bf_extroversao?: number | null
          bf_neuroticismo?: number | null
          candidato_id: string
          criado_em?: string | null
          descricao_perfil?: string | null
          id?: string
          perfil_primario?: string | null
          perfil_secundario?: string | null
          pontos_atencao?: string[] | null
          pontos_fortes?: string[] | null
          risco_turnover?: string | null
          score_c?: number | null
          score_d?: number | null
          score_i?: number | null
          score_s?: number | null
          vagas_ideais?: string[] | null
        }
        Update: {
          avaliacao_id?: string
          bf_abertura?: number | null
          bf_agradabilidade?: number | null
          bf_consciencia?: number | null
          bf_extroversao?: number | null
          bf_neuroticismo?: number | null
          candidato_id?: string
          criado_em?: string | null
          descricao_perfil?: string | null
          id?: string
          perfil_primario?: string | null
          perfil_secundario?: string | null
          pontos_atencao?: string[] | null
          pontos_fortes?: string[] | null
          risco_turnover?: string | null
          score_c?: number | null
          score_d?: number | null
          score_i?: number | null
          score_s?: number | null
          vagas_ideais?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "perfis_comportamentais_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes_comportamentais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfis_comportamentais_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfis_comportamentais_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfis_comportamentais_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
        ]
      }
      portes: {
        Row: {
          codigo: string
          id: number
          nome: string
        }
        Insert: {
          codigo: string
          id?: number
          nome: string
        }
        Update: {
          codigo?: string
          id?: number
          nome?: string
        }
        Relationships: []
      }
      programas: {
        Row: {
          atualizado_em: string
          banner_url: string | null
          criado_em: string | null
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          id: string
          inscricoes_fim: string | null
          inscricoes_inicio: string | null
          nome: string
          publico_alvo: string | null
          status: string | null
          tipo: string | null
          vagas_total: number | null
        }
        Insert: {
          atualizado_em?: string
          banner_url?: string | null
          criado_em?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          id?: string
          inscricoes_fim?: string | null
          inscricoes_inicio?: string | null
          nome: string
          publico_alvo?: string | null
          status?: string | null
          tipo?: string | null
          vagas_total?: number | null
        }
        Update: {
          atualizado_em?: string
          banner_url?: string | null
          criado_em?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          id?: string
          inscricoes_fim?: string | null
          inscricoes_inicio?: string | null
          nome?: string
          publico_alvo?: string | null
          status?: string | null
          tipo?: string | null
          vagas_total?: number | null
        }
        Relationships: []
      }
      questionario_questoes: {
        Row: {
          ativo: boolean | null
          codigo: string
          dimensao: string
          enunciado: string
          id: string
          metodologia: string
          opcao_a: string
          opcao_b: string
          opcao_c: string
          opcao_d: string | null
          ordem: number
          score_a: Json
          score_b: Json
          score_c: Json
          score_d: Json | null
        }
        Insert: {
          ativo?: boolean | null
          codigo: string
          dimensao: string
          enunciado: string
          id?: string
          metodologia: string
          opcao_a: string
          opcao_b: string
          opcao_c: string
          opcao_d?: string | null
          ordem: number
          score_a: Json
          score_b: Json
          score_c: Json
          score_d?: Json | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string
          dimensao?: string
          enunciado?: string
          id?: string
          metodologia?: string
          opcao_a?: string
          opcao_b?: string
          opcao_c?: string
          opcao_d?: string | null
          ordem?: number
          score_a?: Json
          score_b?: Json
          score_c?: Json
          score_d?: Json | null
        }
        Relationships: []
      }
      regimes_tributarios: {
        Row: {
          codigo: string
          id: number
          nome: string
        }
        Insert: {
          codigo: string
          id?: number
          nome: string
        }
        Update: {
          codigo?: string
          id?: number
          nome?: string
        }
        Relationships: []
      }
      respostas_comportamentais: {
        Row: {
          avaliacao_id: string
          criado_em: string | null
          id: string
          questao_id: string
          resposta_escolhida: string
        }
        Insert: {
          avaliacao_id: string
          criado_em?: string | null
          id?: string
          questao_id: string
          resposta_escolhida: string
        }
        Update: {
          avaliacao_id?: string
          criado_em?: string | null
          id?: string
          questao_id?: string
          resposta_escolhida?: string
        }
        Relationships: [
          {
            foreignKeyName: "respostas_comportamentais_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes_comportamentais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respostas_comportamentais_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "questionario_questoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respostas_comportamentais_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "vw_questionario_questoes_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      scores_candidatura_comportamental: {
        Row: {
          calculado_em: string | null
          candidato_id: string
          candidatura_id: string
          id: string
          justificativa: string | null
          perguntas_entrevista: string[] | null
          recomendacao: boolean | null
          risco_turnover: string | null
          score_comportamental: number | null
          score_fit_big5: number | null
          score_fit_disc: number | null
          vaga_id: string
        }
        Insert: {
          calculado_em?: string | null
          candidato_id: string
          candidatura_id: string
          id?: string
          justificativa?: string | null
          perguntas_entrevista?: string[] | null
          recomendacao?: boolean | null
          risco_turnover?: string | null
          score_comportamental?: number | null
          score_fit_big5?: number | null
          score_fit_disc?: number | null
          vaga_id: string
        }
        Update: {
          calculado_em?: string | null
          candidato_id?: string
          candidatura_id?: string
          id?: string
          justificativa?: string | null
          perguntas_entrevista?: string[] | null
          recomendacao?: boolean | null
          risco_turnover?: string | null
          score_comportamental?: number | null
          score_fit_big5?: number | null
          score_fit_disc?: number | null
          vaga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scores_candidatura_comportamental_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_candidatura_comportamental_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_candidatura_comportamental_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
          {
            foreignKeyName: "scores_candidatura_comportamental_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_candidatura_comportamental_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_candidatura_comportamental_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vw_vagas_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      scores_match_explicavel: {
        Row: {
          alertas: Json
          calculado_em: string
          candidato_id: string
          candidatura_id: string | null
          explicacao_acessivel: string | null
          id: string
          pesos_aplicados: Json | null
          recomendacao_trilha: string | null
          score_comportamental: number
          score_tecnico: number
          score_territorial: number
          score_total: number
          vaga_id: string
        }
        Insert: {
          alertas?: Json
          calculado_em?: string
          candidato_id: string
          candidatura_id?: string | null
          explicacao_acessivel?: string | null
          id?: string
          pesos_aplicados?: Json | null
          recomendacao_trilha?: string | null
          score_comportamental?: number
          score_tecnico?: number
          score_territorial?: number
          score_total: number
          vaga_id: string
        }
        Update: {
          alertas?: Json
          calculado_em?: string
          candidato_id?: string
          candidatura_id?: string | null
          explicacao_acessivel?: string | null
          id?: string
          pesos_aplicados?: Json | null
          recomendacao_trilha?: string | null
          score_comportamental?: number
          score_tecnico?: number
          score_territorial?: number
          score_total?: number
          vaga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scores_match_explicavel_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_match_explicavel_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "candidatos_distancia_suape"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_match_explicavel_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "vw_ead_ranking"
            referencedColumns: ["candidato_id"]
          },
          {
            foreignKeyName: "scores_match_explicavel_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_match_explicavel_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scores_match_explicavel_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vw_vagas_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
      triagem_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          distancia_max_km: number
          id: string
          peso_comportamental: number
          peso_objetivo: number
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          distancia_max_km?: number
          id?: string
          peso_comportamental?: number
          peso_objetivo?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          distancia_max_km?: number
          id?: string
          peso_comportamental?: number
          peso_objetivo?: number
        }
        Relationships: []
      }
      turmas: {
        Row: {
          alunos_formados: number | null
          convenio_id: string
          criado_em: string
          curso_id: string | null
          data_fim: string | null
          data_inicio: string | null
          id: string
          nome_turma: string
          status: string
          vagas: number | null
        }
        Insert: {
          alunos_formados?: number | null
          convenio_id: string
          criado_em?: string
          curso_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          id?: string
          nome_turma: string
          status?: string
          vagas?: number | null
        }
        Update: {
          alunos_formados?: number | null
          convenio_id?: string
          criado_em?: string
          curso_id?: string | null
          data_fim?: string | null
          data_inicio?: string | null
          id?: string
          nome_turma?: string
          status?: string
          vagas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "turmas_convenio_id_fkey"
            columns: ["convenio_id"]
            isOneToOne: false
            referencedRelation: "convenios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "turmas_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cursos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vagas: {
        Row: {
          area: string | null
          bairro: string | null
          beneficios: string[] | null
          cbo_codigo: string | null
          cbo_sugerido: boolean | null
          cbo_titulo: string | null
          classificacao_estrategica: Json | null
          competencias: Json | null
          confianca_inferencia: string | null
          criado_em: string | null
          dados_tecnicos: Json | null
          descricao: string | null
          empresa_id: string
          endereco_trabalho: string | null
          geom: unknown
          id: string
          latitude: number | null
          longitude: number | null
          mensagem_empresa: string | null
          modalidade: string | null
          nivel: string | null
          observacoes_perfilamento: string | null
          perfil_alvo_inferido: Json | null
          perfil_comportamental: Json | null
          perfil_tecnico: Json | null
          perfilamento_em: string | null
          perfilamento_status: string | null
          pesos_match: Json
          quantidade_vagas: number | null
          riscos: Json | null
          salario_faixa: string | null
          status: string | null
          titulo: string
          trilha_sugerida: Json | null
          vetores_match: Json | null
        }
        Insert: {
          area?: string | null
          bairro?: string | null
          beneficios?: string[] | null
          cbo_codigo?: string | null
          cbo_sugerido?: boolean | null
          cbo_titulo?: string | null
          classificacao_estrategica?: Json | null
          competencias?: Json | null
          confianca_inferencia?: string | null
          criado_em?: string | null
          dados_tecnicos?: Json | null
          descricao?: string | null
          empresa_id: string
          endereco_trabalho?: string | null
          geom?: unknown
          id?: string
          latitude?: number | null
          longitude?: number | null
          mensagem_empresa?: string | null
          modalidade?: string | null
          nivel?: string | null
          observacoes_perfilamento?: string | null
          perfil_alvo_inferido?: Json | null
          perfil_comportamental?: Json | null
          perfil_tecnico?: Json | null
          perfilamento_em?: string | null
          perfilamento_status?: string | null
          pesos_match?: Json
          quantidade_vagas?: number | null
          riscos?: Json | null
          salario_faixa?: string | null
          status?: string | null
          titulo: string
          trilha_sugerida?: Json | null
          vetores_match?: Json | null
        }
        Update: {
          area?: string | null
          bairro?: string | null
          beneficios?: string[] | null
          cbo_codigo?: string | null
          cbo_sugerido?: boolean | null
          cbo_titulo?: string | null
          classificacao_estrategica?: Json | null
          competencias?: Json | null
          confianca_inferencia?: string | null
          criado_em?: string | null
          dados_tecnicos?: Json | null
          descricao?: string | null
          empresa_id?: string
          endereco_trabalho?: string | null
          geom?: unknown
          id?: string
          latitude?: number | null
          longitude?: number | null
          mensagem_empresa?: string | null
          modalidade?: string | null
          nivel?: string | null
          observacoes_perfilamento?: string | null
          perfil_alvo_inferido?: Json | null
          perfil_comportamental?: Json | null
          perfil_tecnico?: Json | null
          perfilamento_em?: string | null
          perfilamento_status?: string | null
          pesos_match?: Json
          quantidade_vagas?: number | null
          riscos?: Json | null
          salario_faixa?: string | null
          status?: string | null
          titulo?: string
          trilha_sugerida?: Json | null
          vetores_match?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "vagas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vagas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      visitas_tecnicas: {
        Row: {
          criado_em: string | null
          data_visita: string
          empresa_id: string
          id: string
          objetivo: string | null
          observacoes: string | null
          responsavel_visita: string | null
          status: string | null
        }
        Insert: {
          criado_em?: string | null
          data_visita: string
          empresa_id: string
          id?: string
          objetivo?: string | null
          observacoes?: string | null
          responsavel_visita?: string | null
          status?: string | null
        }
        Update: {
          criado_em?: string | null
          data_visita?: string
          empresa_id?: string
          id?: string
          objetivo?: string | null
          observacoes?: string | null
          responsavel_visita?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitas_tecnicas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_tecnicas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      candidatos_distancia_suape: {
        Row: {
          area_atuacao_desejada: string | null
          id: string | null
          km_ate_suape: number | null
          latitude: number | null
          longitude: number | null
          nome_completo: string | null
          situacao_atual: string | null
        }
        Insert: {
          area_atuacao_desejada?: string | null
          id?: string | null
          km_ate_suape?: never
          latitude?: number | null
          longitude?: number | null
          nome_completo?: string | null
          situacao_atual?: string | null
        }
        Update: {
          area_atuacao_desejada?: string | null
          id?: string | null
          km_ate_suape?: never
          latitude?: number | null
          longitude?: number | null
          nome_completo?: string | null
          situacao_atual?: string | null
        }
        Relationships: []
      }
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
      vw_ead_quiz_opcoes_aluno: {
        Row: {
          id: string | null
          ordem: number | null
          questao_id: string | null
          texto: string | null
        }
        Insert: {
          id?: string | null
          ordem?: number | null
          questao_id?: string | null
          texto?: string | null
        }
        Update: {
          id?: string | null
          ordem?: number | null
          questao_id?: string | null
          texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ead_quiz_opcoes_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "ead_quiz_questoes"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_ead_quiz_opcoes_candidato: {
        Row: {
          id: string | null
          ordem: number | null
          questao_id: string | null
          texto: string | null
        }
        Insert: {
          id?: string | null
          ordem?: number | null
          questao_id?: string | null
          texto?: string | null
        }
        Update: {
          id?: string | null
          ordem?: number | null
          questao_id?: string | null
          texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ead_quiz_opcoes_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "ead_quiz_questoes"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_ead_ranking: {
        Row: {
          avatar_url: string | null
          candidato_id: string | null
          cursos_concluidos: number | null
          nome: string | null
          xp_total: number | null
        }
        Relationships: []
      }
      vw_empresa_responsavel_seguro: {
        Row: {
          cargo: string | null
          cpf: string | null
          criado_em: string | null
          email: string | null
          empresa_id: string | null
          id: string | null
          nome: string | null
          telefone: string | null
        }
        Insert: {
          cargo?: string | null
          cpf?: string | null
          criado_em?: string | null
          email?: string | null
          empresa_id?: string | null
          id?: string | null
          nome?: string | null
          telefone?: string | null
        }
        Update: {
          cargo?: string | null
          cpf?: string | null
          criado_em?: string | null
          email?: string | null
          empresa_id?: string | null
          id?: string | null
          nome?: string | null
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_responsavel_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_responsavel_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: true
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_empresa_resumo: {
        Row: {
          bairro: string | null
          canal_preferido: string | null
          cnpj: string | null
          distrito: string | null
          exporta: boolean | null
          faturamento_faixa: string | null
          id: string | null
          latitude: number | null
          longitude: number | null
          nivel_digitalizacao: number | null
          nome: string | null
          nps_score: number | null
          pct_mao_obra_local: number | null
          pct_preenchimento: number | null
          porte: string | null
          setor: string | null
          tem_licenca_ambiental: boolean | null
          total_funcionarios: number | null
          vagas_abertas: number | null
        }
        Relationships: []
      }
      vw_historico_atendimentos: {
        Row: {
          atendente_id: string | null
          atendente_nome: string | null
          canal: string | null
          cidadao_cpf: string | null
          cidadao_nome: string | null
          data: string | null
          duracao_segundos: number | null
          encaminhamento: string | null
          id: string | null
          motivo: string | null
          nps_nota: number | null
          protocolo: string | null
          resumo_ia: string | null
        }
        Relationships: []
      }
      vw_indicadores_live: {
        Row: {
          media_digitalizacao: number | null
          media_funcionarios: number | null
          media_mao_obra_local: number | null
          nps_medio: number | null
          total_com_licenca: number | null
          total_empresas: number | null
          total_epp: number | null
          total_exportadoras: number | null
          total_me: number | null
          total_mei: number | null
        }
        Relationships: []
      }
      vw_questionario_questoes_publicas: {
        Row: {
          ativo: boolean | null
          dimensao: string | null
          enunciado: string | null
          id: string | null
          metodologia: string | null
          opcao_a: string | null
          opcao_b: string | null
          opcao_c: string | null
          opcao_d: string | null
          ordem: number | null
        }
        Insert: {
          ativo?: boolean | null
          dimensao?: string | null
          enunciado?: string | null
          id?: string | null
          metodologia?: string | null
          opcao_a?: string | null
          opcao_b?: string | null
          opcao_c?: string | null
          opcao_d?: string | null
          ordem?: number | null
        }
        Update: {
          ativo?: boolean | null
          dimensao?: string | null
          enunciado?: string | null
          id?: string | null
          metodologia?: string | null
          opcao_a?: string | null
          opcao_b?: string | null
          opcao_c?: string | null
          opcao_d?: string | null
          ordem?: number | null
        }
        Relationships: []
      }
      vw_vagas_publicas: {
        Row: {
          area: string | null
          bairro: string | null
          beneficios: string[] | null
          cbo_codigo: string | null
          cbo_titulo: string | null
          criado_em: string | null
          descricao: string | null
          empresa_id: string | null
          endereco_trabalho: string | null
          id: string | null
          latitude: number | null
          longitude: number | null
          mensagem_empresa: string | null
          modalidade: string | null
          nivel: string | null
          quantidade_vagas: number | null
          salario_faixa: string | null
          status: string | null
          titulo: string | null
        }
        Insert: {
          area?: string | null
          bairro?: string | null
          beneficios?: string[] | null
          cbo_codigo?: string | null
          cbo_titulo?: string | null
          criado_em?: string | null
          descricao?: string | null
          empresa_id?: string | null
          endereco_trabalho?: string | null
          id?: string | null
          latitude?: number | null
          longitude?: number | null
          mensagem_empresa?: string | null
          modalidade?: string | null
          nivel?: string | null
          quantidade_vagas?: number | null
          salario_faixa?: string | null
          status?: string | null
          titulo?: string | null
        }
        Update: {
          area?: string | null
          bairro?: string | null
          beneficios?: string[] | null
          cbo_codigo?: string | null
          cbo_titulo?: string | null
          criado_em?: string | null
          descricao?: string | null
          empresa_id?: string | null
          endereco_trabalho?: string | null
          id?: string | null
          latitude?: number | null
          longitude?: number | null
          mensagem_empresa?: string | null
          modalidade?: string | null
          nivel?: string | null
          quantidade_vagas?: number | null
          salario_faixa?: string | null
          status?: string | null
          titulo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vagas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vagas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "vw_empresa_resumo"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: { Args: never; Returns: string }
      _postgis_scripts_pgsql_version: { Args: never; Returns: string }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ""?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      addauth: { Args: { "": string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      atende_eliminatorios: {
        Args: {
          p_curso_desejado: string
          p_cursos_tec: string
          p_elim: Json
          p_experiencia: string
          p_skills: string[]
        }
        Returns: boolean
      }
      atualizar_geom_candidatos: { Args: never; Returns: undefined }
      calcular_perfil_comportamental: {
        Args: { p_avaliacao_id: string }
        Returns: string
      }
      candidatos_por_raio: {
        Args: { raio_km?: number; vaga_lat: number; vaga_lon: number }
        Returns: {
          candidato_id: string
          distancia_km: number
          nome: string
        }[]
      }
      check_candidato_email: { Args: { p_email: string }; Returns: Json }
      check_mutirao_rate_limit: { Args: { p_ip: string }; Returns: boolean }
      consultar_status_mutirao: {
        Args: { _cpf: string; _protocolo: string }
        Returns: {
          candidato_ativado: boolean
          created_at: string
          extracao_erro: string
          extracao_status: string
          nome: string
          protocolo: string
          status: string
          verificado_em: string
        }[]
      }
      disablelongtransactions: { Args: never; Returns: string }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      ead_check_conquistas: { Args: { _candidato: string }; Returns: undefined }
      ead_nivel: { Args: { xp: number }; Returns: string }
      ead_recalc_matricula: { Args: { _matricula: string }; Returns: undefined }
      ead_recomendados_por_gap: {
        Args: { p_candidato_id: string }
        Returns: {
          area_id: string
          area_nome: string
          capa_url: string
          carga_horaria_min: number
          curso_id: string
          gap_score: number
          nivel: string
          skills_cobertas: string[]
          titulo: string
        }[]
      }
      enablelongtransactions: { Args: never; Returns: string }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      extrair_anos_experiencia: { Args: { p: string }; Returns: number }
      geometry: { Args: { "": string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { "": string }; Returns: unknown }
      get_candidatos_count: { Args: never; Returns: number }
      get_candidatos_geo: {
        Args: { filtro_area?: string; filtro_situacao?: string }
        Returns: {
          area_atuacao_desejada: string
          como_chamar: string
          escolaridade: string
          id: string
          is_pcd: boolean
          latitude: number
          longitude: number
          nome_completo: string
          quer_empreender: boolean
          situacao_atual: string
        }[]
      }
      get_candidatos_raio: {
        Args: { raio_km?: number; vaga_lat: number; vaga_lon: number }
        Returns: {
          distancia_km: number
          id: string
          latitude: number
          longitude: number
          nome_completo: string
        }[]
      }
      gettransactionid: { Args: never; Returns: unknown }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_audit_event: {
        Args: {
          _acao: string
          _dados_anteriores?: Json
          _dados_novos?: Json
          _registro_id?: string
          _tabela: string
        }
        Returns: string
      }
      longtransactionsenabled: { Args: never; Returns: boolean }
      normalizar_escolaridade: { Args: { p: string }; Returns: number }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: { Args: never; Returns: string }
      postgis_full_version: { Args: never; Returns: string }
      postgis_geos_version: { Args: never; Returns: string }
      postgis_lib_build_date: { Args: never; Returns: string }
      postgis_lib_revision: { Args: never; Returns: string }
      postgis_lib_version: { Args: never; Returns: string }
      postgis_libjson_version: { Args: never; Returns: string }
      postgis_liblwgeom_version: { Args: never; Returns: string }
      postgis_libprotobuf_version: { Args: never; Returns: string }
      postgis_libxml_version: { Args: never; Returns: string }
      postgis_proj_version: { Args: never; Returns: string }
      postgis_scripts_build_date: { Args: never; Returns: string }
      postgis_scripts_installed: { Args: never; Returns: string }
      postgis_scripts_released: { Args: never; Returns: string }
      postgis_svn_version: { Args: never; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: never; Returns: string }
      postgis_wagyu_version: { Args: never; Returns: string }
      set_candidato_geo: {
        Args: {
          p_candidato_id: string
          p_lat: number
          p_lng: number
          p_status: string
        }
        Returns: undefined
      }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { "": string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_astext: { Args: { "": string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { "": string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { "": string }; Returns: unknown }
      st_geographyfromtext: { Args: { "": string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { "": string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { "": string }; Returns: unknown }
      st_geomfromewkt: { Args: { "": string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": string }; Returns: unknown }
      st_geomfromgml: { Args: { "": string }; Returns: unknown }
      st_geomfromkml: { Args: { "": string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { "": string }; Returns: unknown }
      st_gmltosql: { Args: { "": string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database["public"]["CompositeTypes"]["valid_detail"]
        SetofOptions: {
          from: "*"
          to: "valid_detail"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { "": string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { "": string }; Returns: unknown }
      st_mpointfromtext: { Args: { "": string }; Returns: unknown }
      st_mpolyfromtext: { Args: { "": string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { "": string }; Returns: unknown }
      st_multipointfromtext: { Args: { "": string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { "": string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { "": string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { "": string }; Returns: unknown }
      st_polygonfromtext: { Args: { "": string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        | { Args: { geog: unknown }; Returns: number }
        | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { "": string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      triagem_vaga: {
        Args: { p_vaga_id: string }
        Returns: {
          alertas: string[]
          candidato_id: string
          cbo_codigo: string
          cbo_titulo: string
          distancia_km: number
          escolaridade: string
          estado: string
          ja_convidado: boolean
          nome: string
          partes_objetivas: Json
          perfil_candidato: Json
          relevancia_ocupacional: number
          score_comportamental: number
          score_consolidado: number
          score_objetivo: number
          secao: string
          status_convite: string
          telefone: string
          tem_perfil: boolean
        }[]
      }
      unlockrows: { Args: { "": string }; Returns: number }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
      validar_certificado_ead: {
        Args: { _codigo: string }
        Returns: {
          candidato_nome: string
          codigo: string
          curso_titulo: string
          emitido_em: string
        }[]
      }
      verificar_triagem_secoes: {
        Args: { p_vaga_id: string }
        Returns: {
          candidato_id: string
          cbo_codigo: string
          nome: string
          regra: string
          relevancia_ocupacional: number
          secao: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "secretaria" | "empresa" | "candidato" | "atendente"
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "secretaria", "empresa", "candidato", "atendente"],
    },
  },
} as const
