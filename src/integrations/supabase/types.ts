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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      categorias_produto: {
        Row: {
          created_at: string
          id: string
          nivel: string
          nome: string
          parent_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nivel?: string
          nome: string
          parent_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          nivel?: string
          nome?: string
          parent_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "categorias_produto_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categorias_produto"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          cidade: string
          created_at: string
          email: string
          id: string
          nome: string
          observacoes: string
          telefone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cidade?: string
          created_at?: string
          email?: string
          id?: string
          nome: string
          observacoes?: string
          telefone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cidade?: string
          created_at?: string
          email?: string
          id?: string
          nome?: string
          observacoes?: string
          telefone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      documentos: {
        Row: {
          created_at: string
          file_path: string
          id: string
          nome: string
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_path: string
          id?: string
          nome: string
          tipo?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_path?: string
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fornecedores: {
        Row: {
          categoria: string
          contato: string
          created_at: string
          id: string
          nome: string
          prazo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          contato?: string
          created_at?: string
          id?: string
          nome: string
          prazo?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          categoria?: string
          contato?: string
          created_at?: string
          id?: string
          nome?: string
          prazo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      garantias: {
        Row: {
          cliente_nome: string
          cliente_telefone: string
          created_at: string
          id: string
          item: string
          servico_em: string
          tipo: string
          updated_at: string
          user_id: string
          vence_em: string
        }
        ComputedFields: never
        Insert: {
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          id?: string
          item?: string
          servico_em?: string
          tipo?: string
          updated_at?: string
          user_id: string
          vence_em?: string
        }
        Update: {
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          id?: string
          item?: string
          servico_em?: string
          tipo?: string
          updated_at?: string
          user_id?: string
          vence_em?: string
        }
        Relationships: []
      }
      orcamentos: {
        Row: {
          acessorios: string
          aparelho: string
          cliente_id: string | null
          cliente_nome: string
          cliente_telefone: string
          created_at: string
          id: string
          numero: string
          problema: string
          senha: string
          servicos: NonNullable<Json>
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acessorios?: string
          aparelho?: string
          cliente_id?: string | null
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          id?: string
          numero: string
          problema?: string
          senha?: string
          servicos?: NonNullable<Json>
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          acessorios?: string
          aparelho?: string
          cliente_id?: string | null
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          id?: string
          numero?: string
          problema?: string
          senha?: string
          servicos?: NonNullable<Json>
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      ordens: {
        Row: {
          acessorios: string
          aparelho: string
          cliente_id: string | null
          cliente_nome: string
          cliente_telefone: string
          created_at: string
          custo: number
          entrada: string
          etapa: number
          id: string
          numero: string
          pago: boolean
          previsao: string | null
          prioridade: string
          problema: string
          senha: string
          status: string
          tecnico_nome: string
          updated_at: string
          user_id: string
          valor: number
          valor_pago: number
        }
        ComputedFields: never
        Insert: {
          acessorios?: string
          aparelho?: string
          cliente_id?: string | null
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          custo?: number
          entrada?: string
          etapa?: number
          id?: string
          numero: string
          pago?: boolean
          previsao?: string | null
          prioridade?: string
          problema?: string
          senha?: string
          status?: string
          tecnico_nome?: string
          updated_at?: string
          user_id: string
          valor?: number
          valor_pago?: number
        }
        Update: {
          acessorios?: string
          aparelho?: string
          cliente_id?: string | null
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          custo?: number
          entrada?: string
          etapa?: number
          id?: string
          numero?: string
          pago?: boolean
          previsao?: string | null
          prioridade?: string
          problema?: string
          senha?: string
          status?: string
          tecnico_nome?: string
          updated_at?: string
          user_id?: string
          valor?: number
          valor_pago?: number
        }
        Relationships: [
          {
            foreignKeyName: "ordens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      pecas: {
        Row: {
          codigo: string
          compatibilidade: string
          created_at: string
          custo: number
          estoque: number
          estoque_minimo: number
          id: string
          nome: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          codigo?: string
          compatibilidade?: string
          created_at?: string
          custo?: number
          estoque?: number
          estoque_minimo?: number
          id?: string
          nome: string
          updated_at?: string
          user_id: string
        }
        Update: {
          codigo?: string
          compatibilidade?: string
          created_at?: string
          custo?: number
          estoque?: number
          estoque_minimo?: number
          id?: string
          nome?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      perfil_loja: {
        Row: {
          cnpj: string
          created_at: string
          email: string
          endereco: string
          horario: string
          id: string
          instagram: string
          logo_path: string | null
          mensagem_pronta: string
          nome: string
          onboarding_ok: boolean
          razao: string
          site: string
          telefone: string
          updated_at: string
          user_id: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          cnpj?: string
          created_at?: string
          email?: string
          endereco?: string
          horario?: string
          id?: string
          instagram?: string
          logo_path?: string | null
          mensagem_pronta?: string
          nome?: string
          onboarding_ok?: boolean
          razao?: string
          site?: string
          telefone?: string
          updated_at?: string
          user_id: string
          whatsapp?: string
        }
        Update: {
          cnpj?: string
          created_at?: string
          email?: string
          endereco?: string
          horario?: string
          id?: string
          instagram?: string
          logo_path?: string | null
          mensagem_pronta?: string
          nome?: string
          onboarding_ok?: boolean
          razao?: string
          site?: string
          telefone?: string
          updated_at?: string
          user_id?: string
          whatsapp?: string
        }
        Relationships: []
      }
      produtos: {
        Row: {
          bateria: number | null
          beneficios: string
          categoria_id: string | null
          condicao: string
          cor: string
          created_at: string
          custo: number
          estoque: number
          estoque_minimo: number
          id: string
          imei: string
          nome: string
          subtipo: string
          tipo: string
          updated_at: string
          user_id: string
          venda: number
        }
        ComputedFields: never
        Insert: {
          bateria?: number | null
          beneficios?: string
          categoria_id?: string | null
          condicao?: string
          cor?: string
          created_at?: string
          custo?: number
          estoque?: number
          estoque_minimo?: number
          id?: string
          imei?: string
          nome: string
          subtipo?: string
          tipo?: string
          updated_at?: string
          user_id: string
          venda?: number
        }
        Update: {
          bateria?: number | null
          beneficios?: string
          categoria_id?: string | null
          condicao?: string
          cor?: string
          created_at?: string
          custo?: number
          estoque?: number
          estoque_minimo?: number
          id?: string
          imei?: string
          nome?: string
          subtipo?: string
          tipo?: string
          updated_at?: string
          user_id?: string
          venda?: number
        }
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias_produto"
            referencedColumns: ["id"]
          },
        ]
      }
      tecnicos: {
        Row: {
          comissao: number
          created_at: string
          especialidade: string
          id: string
          nome: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comissao?: number
          created_at?: string
          especialidade?: string
          id?: string
          nome: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comissao?: number
          created_at?: string
          especialidade?: string
          id?: string
          nome?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transacoes: {
        Row: {
          categoria: string
          created_at: string
          data: string
          descricao: string
          id: string
          pagamento: string
          status: string
          updated_at: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          data?: string
          descricao: string
          id?: string
          pagamento?: string
          status?: string
          updated_at?: string
          user_id: string
          valor?: number
        }
        Update: {
          categoria?: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          pagamento?: string
          status?: string
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      vendas: {
        Row: {
          cliente_nome: string
          cliente_telefone: string
          created_at: string
          data: string
          id: string
          pagamento: string
          produto_id: string | null
          produto_nome: string
          quantidade: number
          total: number
          updated_at: string
          user_id: string
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          data?: string
          id?: string
          pagamento?: string
          produto_id?: string | null
          produto_nome?: string
          quantidade?: number
          total?: number
          updated_at?: string
          user_id: string
          valor_unitario?: number
        }
        Update: {
          cliente_nome?: string
          cliente_telefone?: string
          created_at?: string
          data?: string
          id?: string
          pagamento?: string
          produto_id?: string | null
          produto_nome?: string
          quantidade?: number
          total?: number
          updated_at?: string
          user_id?: string
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "vendas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
