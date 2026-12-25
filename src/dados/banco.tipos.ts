/* Tipos do banco (Supabase homya-app), gerados. Não edite à mão: depois de cada migração, gere de novo
   do banco local (npm run banco:subir; npm run banco:tipos -- --gravar). supabase/README.md */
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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_log: {
        Row: {
          action: string
          admin_id: string | null
          created_at: string
          detail: Json | null
          id: number
        }
        Insert: {
          action: string
          admin_id?: string | null
          created_at?: string
          detail?: Json | null
          id?: never
        }
        Update: {
          action?: string
          admin_id?: string | null
          created_at?: string
          detail?: Json | null
          id?: never
        }
        Relationships: []
      }
      agenda_feeds: {
        Row: {
          created_at: string
          household_id: string
          token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          household_id: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          household_id?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_feeds_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      announcement_views: {
        Row: {
          announcement_id: string
          user_id: string
        }
        Insert: {
          announcement_id: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_views_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          audience: string
          below_version: string | null
          body: string
          created_at: string
          created_by: string
          edited_at: string | null
          id: string
          platform: string | null
          send_at: string | null
          sent: number | null
          title: string
          views: number
        }
        Insert: {
          audience?: string
          below_version?: string | null
          body: string
          created_at?: string
          created_by?: string
          edited_at?: string | null
          id?: string
          platform?: string | null
          send_at?: string | null
          sent?: number | null
          title: string
          views?: number
        }
        Update: {
          audience?: string
          below_version?: string | null
          body?: string
          created_at?: string
          created_by?: string
          edited_at?: string | null
          id?: string
          platform?: string | null
          send_at?: string | null
          sent?: number | null
          title?: string
          views?: number
        }
        Relationships: []
      }
      app_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_config: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      assistant_runs: {
        Row: {
          aplicadas: number
          created_at: string
          desfeita: boolean
          dia: string
          falhas: number
          feedback_at: string | null
          id: string
          intencoes: string[]
          motivo: string | null
          owner_id: string
          resultado: string | null
        }
        Insert: {
          aplicadas: number
          created_at?: string
          desfeita?: boolean
          dia: string
          falhas: number
          feedback_at?: string | null
          id: string
          intencoes: string[]
          motivo?: string | null
          owner_id: string
          resultado?: string | null
        }
        Update: {
          aplicadas?: number
          created_at?: string
          desfeita?: boolean
          dia?: string
          falhas?: number
          feedback_at?: string | null
          id?: string
          intencoes?: string[]
          motivo?: string | null
          owner_id?: string
          resultado?: string | null
        }
        Relationships: []
      }
      bill_payments: {
        Row: {
          amount: number
          bill_id: string
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          left_unpaid: boolean
          month: string
          paid: boolean
          paid_by: string | null
          paid_on: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          bill_id: string
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          left_unpaid?: boolean
          month: string
          paid?: boolean
          paid_by?: string | null
          paid_on?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          bill_id?: string
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          left_unpaid?: boolean
          month?: string
          paid?: boolean
          paid_by?: string | null
          paid_on?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bill_payments_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_payments_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_shares: {
        Row: {
          amount: number
          bill_id: string
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          month: string
          paid_on: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          bill_id: string
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          month: string
          paid_on?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          bill_id?: string
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          month?: string
          paid_on?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_shares_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_shares_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          active: boolean
          amount: number | null
          amount_hist: Json | null
          assigned_to: string | null
          category: string | null
          close_day: number | null
          created_at: string
          created_by: string | null
          currency: string | null
          due_day: number
          household_id: string
          id: string
          installments: number | null
          month: string | null
          pay_code: string | null
          plan_group: string | null
          pocket: string | null
          private: boolean
          recurring: boolean
          remind_also: string[] | null
          review: Json | null
          split: Json | null
          start_month: string | null
          title: string
          updated_at: string | null
          variable: boolean
          yearly: boolean
        }
        Insert: {
          active?: boolean
          amount?: number | null
          amount_hist?: Json | null
          assigned_to?: string | null
          category?: string | null
          close_day?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          due_day: number
          household_id: string
          id?: string
          installments?: number | null
          month?: string | null
          pay_code?: string | null
          plan_group?: string | null
          pocket?: string | null
          private?: boolean
          recurring?: boolean
          remind_also?: string[] | null
          review?: Json | null
          split?: Json | null
          start_month?: string | null
          title: string
          updated_at?: string | null
          variable?: boolean
          yearly?: boolean
        }
        Update: {
          active?: boolean
          amount?: number | null
          amount_hist?: Json | null
          assigned_to?: string | null
          category?: string | null
          close_day?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          due_day?: number
          household_id?: string
          id?: string
          installments?: number | null
          month?: string | null
          pay_code?: string | null
          plan_group?: string | null
          pocket?: string | null
          private?: boolean
          recurring?: boolean
          remind_also?: string[] | null
          review?: Json | null
          split?: Json | null
          start_month?: string | null
          title?: string
          updated_at?: string | null
          variable?: boolean
          yearly?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "bills_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      car_items: {
        Row: {
          active: boolean
          car_id: string
          created_at: string
          created_by: string
          every_km: number | null
          every_months: number | null
          hist: Json
          household_id: string
          id: string
          title: string
          updated_at: string
          warn_days: number
        }
        Insert: {
          active?: boolean
          car_id: string
          created_at?: string
          created_by?: string
          every_km?: number | null
          every_months?: number | null
          hist?: Json
          household_id: string
          id?: string
          title: string
          updated_at?: string
          warn_days?: number
        }
        Update: {
          active?: boolean
          car_id?: string
          created_at?: string
          created_by?: string
          every_km?: number | null
          every_months?: number | null
          hist?: Json
          household_id?: string
          id?: string
          title?: string
          updated_at?: string
          warn_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "car_items_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      cars: {
        Row: {
          active: boolean
          budget: number | null
          budget_period: string
          budget_unit: string
          created_at: string
          created_by: string
          household_id: string
          id: string
          kind: string
          name: string
          private: boolean
          updated_at: string
        }
        Insert: {
          active?: boolean
          budget?: number | null
          budget_period?: string
          budget_unit?: string
          created_at?: string
          created_by?: string
          household_id: string
          id?: string
          kind?: string
          name: string
          private?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          budget?: number | null
          budget_period?: string
          budget_unit?: string
          created_at?: string
          created_by?: string
          household_id?: string
          id?: string
          kind?: string
          name?: string
          private?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cars_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      client_errors: {
        Row: {
          app_version: string | null
          created_at: string
          id: number
          message: string | null
          source: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          id?: never
          message?: string | null
          source?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          id?: never
          message?: string | null
          source?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      completions: {
        Row: {
          completed_at: string
          due_date: string | null
          held: number | null
          household_id: string
          id: string
          logged_by: string | null
          minutes: number | null
          on_time: boolean
          points: number
          private: boolean
          task_id: string | null
          title: string
          user_id: string | null
        }
        Insert: {
          completed_at?: string
          due_date?: string | null
          held?: number | null
          household_id: string
          id?: string
          logged_by?: string | null
          minutes?: number | null
          on_time?: boolean
          points: number
          private?: boolean
          task_id?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          completed_at?: string
          due_date?: string | null
          held?: number | null
          household_id?: string
          id?: string
          logged_by?: string | null
          minutes?: number | null
          on_time?: boolean
          points?: number
          private?: boolean
          task_id?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "completions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      day_closes: {
        Row: {
          closed_at: string
          day: string
          done: number
          moved: number
          user_id: string
        }
        Insert: {
          closed_at?: string
          day: string
          done?: number
          moved?: number
          user_id: string
        }
        Update: {
          closed_at?: string
          day?: string
          done?: number
          moved?: number
          user_id?: string
        }
        Relationships: []
      }
      duo_missions: {
        Row: {
          accepted_at: string | null
          created_at: string
          created_by: string
          done_at: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          target: number
          updated_at: string | null
          ws: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          created_by?: string
          done_at?: string | null
          household_id: string
          id?: string
          kind: string
          partner: string
          status?: string
          target: number
          updated_at?: string | null
          ws: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          created_by?: string
          done_at?: string | null
          household_id?: string
          id?: string
          kind?: string
          partner?: string
          status?: string
          target?: number
          updated_at?: string | null
          ws?: string
        }
        Relationships: [
          {
            foreignKeyName: "duo_missions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          alert: number | null
          alerted_for: string | null
          at_time: string | null
          created_at: string
          created_by: string
          end_day: string | null
          end_time: string | null
          household_id: string
          id: string
          kind: string | null
          on_day: string
          people: string[]
          place: string | null
          private: boolean
          title: string
          updated_at: string
          yearly: boolean
        }
        Insert: {
          alert?: number | null
          alerted_for?: string | null
          at_time?: string | null
          created_at?: string
          created_by?: string
          end_day?: string | null
          end_time?: string | null
          household_id: string
          id?: string
          kind?: string | null
          on_day: string
          people?: string[]
          place?: string | null
          private?: boolean
          title: string
          updated_at?: string
          yearly?: boolean
        }
        Update: {
          alert?: number | null
          alerted_for?: string | null
          at_time?: string | null
          created_at?: string
          created_by?: string
          end_day?: string | null
          end_time?: string | null
          household_id?: string
          id?: string
          kind?: string | null
          on_day?: string
          people?: string[]
          place?: string | null
          private?: boolean
          title?: string
          updated_at?: string
          yearly?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "events_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          bill_id: string | null
          category: string | null
          created_at: string
          day: string
          household_id: string
          id: string
          parcela: Json | null
          pet_id: string | null
          pocket: string | null
          private: boolean
          review: Json | null
          settle_in: boolean
          settle_to: string | null
          split: boolean
          split_parts: Json | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          bill_id?: string | null
          category?: string | null
          created_at?: string
          day: string
          household_id: string
          id?: string
          parcela?: Json | null
          pet_id?: string | null
          pocket?: string | null
          private?: boolean
          review?: Json | null
          settle_in?: boolean
          settle_to?: string | null
          split?: boolean
          split_parts?: Json | null
          title: string
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          amount?: number
          bill_id?: string | null
          category?: string | null
          created_at?: string
          day?: string
          household_id?: string
          id?: string
          parcela?: Json | null
          pet_id?: string | null
          pocket?: string | null
          private?: boolean
          review?: Json | null
          settle_in?: boolean
          settle_to?: string | null
          split?: boolean
          split_parts?: Json | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          app_version: string | null
          created_at: string
          household_id: string | null
          id: string
          kind: string
          message: string
          replied_at: string | null
          reply: string | null
          reply_seen_at: string | null
          resolved_at: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          household_id?: string | null
          id?: string
          kind?: string
          message: string
          replied_at?: string | null
          reply?: string | null
          reply_seen_at?: string | null
          resolved_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          household_id?: string | null
          id?: string
          kind?: string
          message?: string
          replied_at?: string | null
          reply?: string | null
          reply_seen_at?: string | null
          resolved_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_logs: {
        Row: {
          amount: number
          car_id: string
          created_at: string
          created_by: string
          fuel: string
          full_tank: boolean
          household_id: string
          id: string
          km: number | null
          on_day: string
          paid_by: string | null
          price: number
        }
        Insert: {
          amount: number
          car_id: string
          created_at?: string
          created_by?: string
          fuel?: string
          full_tank?: boolean
          household_id: string
          id?: string
          km?: number | null
          on_day: string
          paid_by?: string | null
          price: number
        }
        Update: {
          amount?: number
          car_id?: string
          created_at?: string
          created_by?: string
          fuel?: string
          full_tank?: boolean
          household_id?: string
          id?: string
          km?: number | null
          on_day?: string
          paid_by?: string | null
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "fuel_logs_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_entries: {
        Row: {
          amount: number
          created_at: string
          goal_id: string
          household_id: string
          id: string
          info: Json | null
          note: string | null
          on_day: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          goal_id: string
          household_id: string
          id?: string
          info?: Json | null
          note?: string | null
          on_day?: string
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          goal_id?: string
          household_id?: string
          id?: string
          info?: Json | null
          note?: string | null
          on_day?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_entries_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goal_entries_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          bill_id: string | null
          cfg: Json | null
          contrib: string
          contributors: string[]
          created_at: string
          created_by: string
          done_at: string | null
          due: string | null
          emoji: string | null
          household_id: string
          id: string
          kind: string
          period: string | null
          private: boolean
          sleep: Json | null
          start_value: number | null
          status: string
          steps: Json | null
          target: number | null
          task_title: string | null
          title: string
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          bill_id?: string | null
          cfg?: Json | null
          contrib?: string
          contributors?: string[]
          created_at?: string
          created_by?: string
          done_at?: string | null
          due?: string | null
          emoji?: string | null
          household_id: string
          id?: string
          kind: string
          period?: string | null
          private?: boolean
          sleep?: Json | null
          start_value?: number | null
          status?: string
          steps?: Json | null
          target?: number | null
          task_title?: string | null
          title: string
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          bill_id?: string | null
          cfg?: Json | null
          contrib?: string
          contributors?: string[]
          created_at?: string
          created_by?: string
          done_at?: string | null
          due?: string | null
          emoji?: string | null
          household_id?: string
          id?: string
          kind?: string
          period?: string | null
          private?: boolean
          sleep?: Json | null
          start_value?: number | null
          status?: string
          steps?: Json | null
          target?: number | null
          task_title?: string | null
          title?: string
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goals_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      h2_pedidos: {
        Row: {
          bloco: string
          chave: string
          created_at: string
          owner_id: string
          resposta: Json | null
        }
        Insert: {
          bloco: string
          chave: string
          created_at?: string
          owner_id?: string
          resposta?: Json | null
        }
        Update: {
          bloco?: string
          chave?: string
          created_at?: string
          owner_id?: string
          resposta?: Json | null
        }
        Relationships: []
      }
      h2_registro: {
        Row: {
          alvo: string | null
          alvo_id: string | null
          bloco: string
          cliente: string
          created_at: string
          desfazer: Json | null
          desfeito_em: string | null
          id: string
          owner_id: string
          resumo: string
        }
        Insert: {
          alvo?: string | null
          alvo_id?: string | null
          bloco: string
          cliente: string
          created_at?: string
          desfazer?: Json | null
          desfeito_em?: string | null
          id?: string
          owner_id?: string
          resumo: string
        }
        Update: {
          alvo?: string | null
          alvo_id?: string | null
          bloco?: string
          cliente?: string
          created_at?: string
          desfazer?: Json | null
          desfeito_em?: string | null
          id?: string
          owner_id?: string
          resumo?: string
        }
        Relationships: []
      }
      habit_duos: {
        Row: {
          accepted_at: string | null
          cheer_a: string | null
          cheer_b: string | null
          created_at: string
          created_by: string
          goal_a: string
          goal_b: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          title: string
          updated_at: string | null
          view_a: Json | null
          view_b: Json | null
        }
        Insert: {
          accepted_at?: string | null
          cheer_a?: string | null
          cheer_b?: string | null
          created_at?: string
          created_by: string
          goal_a: string
          goal_b?: string | null
          household_id: string
          id?: string
          kind: string
          partner: string
          status?: string
          title: string
          updated_at?: string | null
          view_a?: Json | null
          view_b?: Json | null
        }
        Update: {
          accepted_at?: string | null
          cheer_a?: string | null
          cheer_b?: string | null
          created_at?: string
          created_by?: string
          goal_a?: string
          goal_b?: string | null
          household_id?: string
          id?: string
          kind?: string
          partner?: string
          status?: string
          title?: string
          updated_at?: string | null
          view_a?: Json | null
          view_b?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "habit_duos_goal_a_fkey"
            columns: ["goal_a"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habit_duos_goal_b_fkey"
            columns: ["goal_b"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habit_duos_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_contribs: {
        Row: {
          amount: number
          household_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          household_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          household_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_contribs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_posts: {
        Row: {
          body: string
          created_at: string
          household_id: string
          id: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          household_id: string
          id?: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          household_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_posts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_rewards: {
        Row: {
          cost: number
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          title: string
        }
        Insert: {
          cost: number
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          title: string
        }
        Update: {
          cost?: number
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_rewards_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_seasons: {
        Row: {
          created_at: string
          household_id: string
          houses: number | null
          league: number
          month: string
          mvp: string | null
          mvp_pts: number | null
          pos: number | null
          pts: number
        }
        Insert: {
          created_at?: string
          household_id: string
          houses?: number | null
          league: number
          month: string
          mvp?: string | null
          mvp_pts?: number | null
          pos?: number | null
          pts: number
        }
        Update: {
          created_at?: string
          household_id?: string
          houses?: number | null
          league?: number
          month?: string
          mvp?: string | null
          mvp_pts?: number | null
          pos?: number | null
          pts?: number
        }
        Relationships: [
          {
            foreignKeyName: "house_seasons_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_trophies: {
        Row: {
          grp: number
          hit: boolean
          household_id: string
          houses: number
          league: number
          moved: number
          mvp: string | null
          mvp_pts: number | null
          pos: number
          pts: number
          ws: string
        }
        Insert: {
          grp?: number
          hit?: boolean
          household_id: string
          houses: number
          league: number
          moved?: number
          mvp?: string | null
          mvp_pts?: number | null
          pos: number
          pts: number
          ws: string
        }
        Update: {
          grp?: number
          hit?: boolean
          household_id?: string
          houses?: number
          league?: number
          moved?: number
          mvp?: string | null
          mvp_pts?: number | null
          pos?: number
          pts?: number
          ws?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_trophies_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_unlocks: {
        Row: {
          household_id: string
          item: string
          unlocked_at: string
        }
        Insert: {
          household_id: string
          item: string
          unlocked_at?: string
        }
        Update: {
          household_id?: string
          item?: string
          unlocked_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_unlocks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_video_days: {
        Row: {
          household_id: string
          on_day: string
          user_id: string
        }
        Insert: {
          household_id: string
          on_day: string
          user_id: string
        }
        Update: {
          household_id?: string
          on_day?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_video_days_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_video_rounds: {
        Row: {
          feitos: number
          household_id: string
        }
        Insert: {
          feitos?: number
          household_id: string
        }
        Update: {
          feitos?: number
          household_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_video_rounds_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: true
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      house_votes: {
        Row: {
          change: Json | null
          closed_at: string | null
          created_at: string
          created_by: string
          ends_at: string
          household_id: string
          id: string
          kind: string
          no_ids: string[]
          status: string
          task_id: string | null
          voted_at: Json
          yes_ids: string[]
        }
        Insert: {
          change?: Json | null
          closed_at?: string | null
          created_at?: string
          created_by?: string
          ends_at?: string
          household_id: string
          id?: string
          kind: string
          no_ids?: string[]
          status?: string
          task_id?: string | null
          voted_at?: Json
          yes_ids?: string[]
        }
        Update: {
          change?: Json | null
          closed_at?: string | null
          created_at?: string
          created_by?: string
          ends_at?: string
          household_id?: string
          id?: string
          kind?: string
          no_ids?: string[]
          status?: string
          task_id?: string | null
          voted_at?: Json
          yes_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "house_votes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "house_votes_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      house_weeks: {
        Row: {
          goal: number
          household_id: string
          updated_at: string
          ws: string
        }
        Insert: {
          goal: number
          household_id: string
          updated_at?: string
          ws: string
        }
        Update: {
          goal?: number
          household_id?: string
          updated_at?: string
          ws?: string
        }
        Relationships: [
          {
            foreignKeyName: "house_weeks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          aisle_orders: Json | null
          avatar: string
          banner: string | null
          created_at: string
          done_digest_at: string | null
          frame: string | null
          fx: Json | null
          goal_mode: string
          harmony: number
          house_title: string | null
          id: string
          invite_code: string
          league: number
          league_best: number
          league_reached: Json
          league_since: string | null
          lives_alone: boolean
          market_budget: number | null
          market_budget_extra: number | null
          market_budget_extra_from: string | null
          market_budget_period: string
          market_day: string | null
          market_reminded_on: string | null
          market_rep_time: string | null
          market_repeat: string | null
          market_repeat_val: number | null
          market_store: string | null
          market_time: string | null
          money_plan: Json | null
          name: string
          prize_mode: string
          rank_public: boolean
          rooms: Json | null
          rules: string | null
          rules_at: string | null
          rules_by: string | null
          shop_digest_at: string | null
          shopper_at: string | null
          shopper_id: string | null
          tz: string | null
          updated_at: string | null
          week_goal: number
          week_prize: string | null
        }
        Insert: {
          aisle_orders?: Json | null
          avatar?: string
          banner?: string | null
          created_at?: string
          done_digest_at?: string | null
          frame?: string | null
          fx?: Json | null
          goal_mode?: string
          harmony?: number
          house_title?: string | null
          id?: string
          invite_code?: string
          league?: number
          league_best?: number
          league_reached?: Json
          league_since?: string | null
          lives_alone?: boolean
          market_budget?: number | null
          market_budget_extra?: number | null
          market_budget_extra_from?: string | null
          market_budget_period?: string
          market_day?: string | null
          market_reminded_on?: string | null
          market_rep_time?: string | null
          market_repeat?: string | null
          market_repeat_val?: number | null
          market_store?: string | null
          market_time?: string | null
          money_plan?: Json | null
          name: string
          prize_mode?: string
          rank_public?: boolean
          rooms?: Json | null
          rules?: string | null
          rules_at?: string | null
          rules_by?: string | null
          shop_digest_at?: string | null
          shopper_at?: string | null
          shopper_id?: string | null
          tz?: string | null
          updated_at?: string | null
          week_goal?: number
          week_prize?: string | null
        }
        Update: {
          aisle_orders?: Json | null
          avatar?: string
          banner?: string | null
          created_at?: string
          done_digest_at?: string | null
          frame?: string | null
          fx?: Json | null
          goal_mode?: string
          harmony?: number
          house_title?: string | null
          id?: string
          invite_code?: string
          league?: number
          league_best?: number
          league_reached?: Json
          league_since?: string | null
          lives_alone?: boolean
          market_budget?: number | null
          market_budget_extra?: number | null
          market_budget_extra_from?: string | null
          market_budget_period?: string
          market_day?: string | null
          market_reminded_on?: string | null
          market_rep_time?: string | null
          market_repeat?: string | null
          market_repeat_val?: number | null
          market_store?: string | null
          market_time?: string | null
          money_plan?: Json | null
          name?: string
          prize_mode?: string
          rank_public?: boolean
          rooms?: Json | null
          rules?: string | null
          rules_at?: string | null
          rules_by?: string | null
          shop_digest_at?: string | null
          shopper_at?: string | null
          shopper_id?: string | null
          tz?: string | null
          updated_at?: string | null
          week_goal?: number
          week_prize?: string | null
        }
        Relationships: []
      }
      income_extras: {
        Row: {
          amount: number
          created_at: string
          currency: string | null
          household_id: string
          id: string
          month: string
          pocket: string | null
          private: boolean
          recurring: boolean
          source: string | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string | null
          household_id: string
          id?: string
          month: string
          pocket?: string | null
          private?: boolean
          recurring?: boolean
          source?: string | null
          title: string
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string | null
          household_id?: string
          id?: string
          month?: string
          pocket?: string | null
          private?: boolean
          recurring?: boolean
          source?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "income_extras_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      incomes: {
        Row: {
          amount: number
          currency: string | null
          household_id: string
          months: Json
          shared: boolean
          sources: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          currency?: string | null
          household_id: string
          months?: Json
          shared?: boolean
          sources?: Json | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          currency?: string | null
          household_id?: string
          months?: Json
          shared?: boolean
          sources?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incomes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      join_attempts: {
        Row: {
          at: string
          id: number
          user_id: string
        }
        Insert: {
          at?: string
          id?: never
          user_id: string
        }
        Update: {
          at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      league_groups: {
        Row: {
          grp: number
          household_id: string
          league: number
          ws: string
        }
        Insert: {
          grp: number
          household_id: string
          league: number
          ws: string
        }
        Update: {
          grp?: number
          household_id?: string
          league?: number
          ws?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_groups_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          cook: string | null
          created_at: string
          created_by: string
          day: string
          eaten: boolean
          household_id: string
          id: string
          meal: string
          private: boolean
          recipe_id: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          cook?: string | null
          created_at?: string
          created_by?: string
          day: string
          eaten?: boolean
          household_id: string
          id?: string
          meal?: string
          private?: boolean
          recipe_id?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          cook?: string | null
          created_at?: string
          created_by?: string
          day?: string
          eaten?: boolean
          household_id?: string
          id?: string
          meal?: string
          private?: boolean
          recipe_id?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meals_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          avatar: string
          border: number | null
          created_at: string
          display_name: string
          household_id: string
          notify: boolean
          perms: Json
          photo: string | null
          pix: string | null
          push_off: string[]
          role: string
          steps_stage: number
          title: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          avatar?: string
          border?: number | null
          created_at?: string
          display_name: string
          household_id: string
          notify?: boolean
          perms?: Json
          photo?: string | null
          pix?: string | null
          push_off?: string[]
          role?: string
          steps_stage?: number
          title?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          avatar?: string
          border?: number | null
          created_at?: string
          display_name?: string
          household_id?: string
          notify?: boolean
          perms?: Json
          photo?: string | null
          pix?: string | null
          push_off?: string[]
          role?: string
          steps_stage?: number
          title?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_facts: {
        Row: {
          categoria: string
          chave: string
          created_at: string
          fonte: string
          id: string
          owner_id: string
          updated_at: string
          valido_ate: string | null
          valor: string
          versao: number
        }
        Insert: {
          categoria: string
          chave: string
          created_at?: string
          fonte?: string
          id?: string
          owner_id: string
          updated_at?: string
          valido_ate?: string | null
          valor: string
          versao?: number
        }
        Update: {
          categoria?: string
          chave?: string
          created_at?: string
          fonte?: string
          id?: string
          owner_id?: string
          updated_at?: string
          valido_ate?: string | null
          valor?: string
          versao?: number
        }
        Relationships: []
      }
      money_coach: {
        Row: {
          data: Json
          household_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          household_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          data?: Json
          household_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "money_coach_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      movie_people: {
        Row: {
          going: boolean | null
          household_id: string
          movie_id: string
          rating: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          going?: boolean | null
          household_id: string
          movie_id: string
          rating?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          going?: boolean | null
          household_id?: string
          movie_id?: string
          rating?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "movie_people_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movie_people_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
      movies: {
        Row: {
          created_at: string
          created_by: string | null
          genres: string[]
          household_id: string
          id: string
          kind: string | null
          overview: string | null
          poster: string | null
          runtime: number | null
          session_at: string | null
          title: string
          tmdb_id: number | null
          watched_by: string[]
          watched_on: string | null
          year: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          genres?: string[]
          household_id: string
          id?: string
          kind?: string | null
          overview?: string | null
          poster?: string | null
          runtime?: number | null
          session_at?: string | null
          title: string
          tmdb_id?: number | null
          watched_by?: string[]
          watched_on?: string | null
          year?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          genres?: string[]
          household_id?: string
          id?: string
          kind?: string | null
          overview?: string | null
          poster?: string | null
          runtime?: number | null
          session_at?: string | null
          title?: string
          tmdb_id?: number | null
          watched_by?: string[]
          watched_on?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "movies_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      mya_days: {
        Row: {
          day: string
          done: number
          goal: number
          updated_at: string
          user_id: string
        }
        Insert: {
          day: string
          done?: number
          goal?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          day?: string
          done?: number
          goal?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      nfce_falhas: {
        Row: {
          app_version: string | null
          created_at: string
          host: string
          html: string
          id: number
          motivo: string
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          host: string
          html: string
          id?: never
          motivo: string
        }
        Update: {
          app_version?: string | null
          created_at?: string
          host?: string
          html?: string
          id?: never
          motivo?: string
        }
        Relationships: []
      }
      nivo_hoje: {
        Row: {
          area: string | null
          dia: string
          feito: boolean
          id: string
          minutos: number | null
          mudou_no_homya_em: string | null
          ordem: number
          tipo: string
          titulo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          area?: string | null
          dia: string
          feito?: boolean
          id: string
          minutos?: number | null
          mudou_no_homya_em?: string | null
          ordem?: number
          tipo: string
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          area?: string | null
          dia?: string
          feito?: boolean
          id?: string
          minutos?: number | null
          mudou_no_homya_em?: string | null
          ordem?: number
          tipo?: string
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      nivo_ligacao: {
        Row: {
          ligado_em: string
          onde: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ligado_em?: string
          onde?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ligado_em?: string
          onde?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          archived: boolean
          body: string
          created_at: string
          created_by: string
          due_on: string | null
          due_warned: number | null
          folder: string | null
          household_id: string
          id: string
          items: Json | null
          pinned: boolean
          private: boolean
          remind_at: string | null
          reminded_at: string | null
          updated_at: string
        }
        Insert: {
          archived?: boolean
          body: string
          created_at?: string
          created_by?: string
          due_on?: string | null
          due_warned?: number | null
          folder?: string | null
          household_id: string
          id?: string
          items?: Json | null
          pinned?: boolean
          private?: boolean
          remind_at?: string | null
          reminded_at?: string | null
          updated_at?: string
        }
        Update: {
          archived?: boolean
          body?: string
          created_at?: string
          created_by?: string
          due_on?: string | null
          due_warned?: number | null
          folder?: string | null
          household_id?: string
          id?: string
          items?: Json | null
          pinned?: boolean
          private?: boolean
          remind_at?: string | null
          reminded_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      person_groups: {
        Row: {
          grp: number
          league: number
          user_id: string
          ws: string
        }
        Insert: {
          grp: number
          league: number
          user_id: string
          ws: string
        }
        Update: {
          grp?: number
          league?: number
          user_id?: string
          ws?: string
        }
        Relationships: []
      }
      person_leagues: {
        Row: {
          league: number
          league_best: number
          league_since: string | null
          user_id: string
        }
        Insert: {
          league?: number
          league_best?: number
          league_since?: string | null
          user_id: string
        }
        Update: {
          league?: number
          league_best?: number
          league_since?: string | null
          user_id?: string
        }
        Relationships: []
      }
      person_trophies: {
        Row: {
          grp: number
          league: number
          moved: number
          players: number
          pos: number
          pts: number
          user_id: string
          ws: string
        }
        Insert: {
          grp: number
          league: number
          moved?: number
          players: number
          pos: number
          pts: number
          user_id: string
          ws: string
        }
        Update: {
          grp?: number
          league?: number
          moved?: number
          players?: number
          pos?: number
          pts?: number
          user_id?: string
          ws?: string
        }
        Relationships: []
      }
      personal_plan_activity_entries: {
        Row: {
          activity_id: string
          created_at: string
          on_day: string
          owner_id: string
          plan_id: string
          revision: number
        }
        Insert: {
          activity_id: string
          created_at?: string
          on_day: string
          owner_id: string
          plan_id: string
          revision: number
        }
        Update: {
          activity_id?: string
          created_at?: string
          on_day?: string
          owner_id?: string
          plan_id?: string
          revision?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_activity_entries_plan_id_owner_id_revision_fkey"
            columns: ["plan_id", "owner_id", "revision"]
            isOneToOne: false
            referencedRelation: "personal_plan_revisions"
            referencedColumns: ["plan_id", "owner_id", "revision"]
          },
        ]
      }
      personal_plan_day_overrides: {
        Row: {
          active: boolean
          activity_id: string
          duration_minutes: number | null
          on_day: string
          owner_id: string
          plan_id: string
          revision: number
          skipped: boolean
          time_of_day: string | null
          updated_at: string
          version: number
        }
        Insert: {
          active: boolean
          activity_id: string
          duration_minutes?: number | null
          on_day: string
          owner_id: string
          plan_id: string
          revision: number
          skipped?: boolean
          time_of_day?: string | null
          updated_at?: string
          version: number
        }
        Update: {
          active?: boolean
          activity_id?: string
          duration_minutes?: number | null
          on_day?: string
          owner_id?: string
          plan_id?: string
          revision?: number
          skipped?: boolean
          time_of_day?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_day_overrides_plan_id_owner_id_revision_fkey"
            columns: ["plan_id", "owner_id", "revision"]
            isOneToOne: false
            referencedRelation: "personal_plan_revisions"
            referencedColumns: ["plan_id", "owner_id", "revision"]
          },
        ]
      }
      personal_plan_entries: {
        Row: {
          created_at: string
          owner_id: string
          period_start: string
          plan_id: string
          revision: number
          series_id: string
          updated_at: string
          value: number
        }
        Insert: {
          created_at?: string
          owner_id: string
          period_start: string
          plan_id: string
          revision: number
          series_id: string
          updated_at?: string
          value: number
        }
        Update: {
          created_at?: string
          owner_id?: string
          period_start?: string
          plan_id?: string
          revision?: number
          series_id?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_entries_plan_id_owner_id_revision_fkey"
            columns: ["plan_id", "owner_id", "revision"]
            isOneToOne: false
            referencedRelation: "personal_plan_revisions"
            referencedColumns: ["plan_id", "owner_id", "revision"]
          },
          {
            foreignKeyName: "personal_plan_entries_series_id_plan_id_owner_id_fkey"
            columns: ["series_id", "plan_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "personal_plan_series"
            referencedColumns: ["id", "plan_id", "owner_id"]
          },
        ]
      }
      personal_plan_habit_links: {
        Row: {
          created_at: string
          ends_before: string | null
          goal_id: string
          household_id: string
          id: string
          owner_id: string
          plan_id: string
          series_id: string
          source_kind: string
          starts_on: string
          timezone: string
        }
        Insert: {
          created_at?: string
          ends_before?: string | null
          goal_id: string
          household_id: string
          id?: string
          owner_id: string
          plan_id: string
          series_id: string
          source_kind: string
          starts_on: string
          timezone: string
        }
        Update: {
          created_at?: string
          ends_before?: string | null
          goal_id?: string
          household_id?: string
          id?: string
          owner_id?: string
          plan_id?: string
          series_id?: string
          source_kind?: string
          starts_on?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_habit_links_series_id_plan_id_owner_id_fkey"
            columns: ["series_id", "plan_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "personal_plan_series"
            referencedColumns: ["id", "plan_id", "owner_id"]
          },
        ]
      }
      personal_plan_preferences: {
        Row: {
          favorite_series: string[]
          owner_id: string
          plan_id: string
          updated_at: string
          version: number
        }
        Insert: {
          favorite_series?: string[]
          owner_id: string
          plan_id: string
          updated_at?: string
          version: number
        }
        Update: {
          favorite_series?: string[]
          owner_id?: string
          plan_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_preferences_plan_id_owner_id_fkey"
            columns: ["plan_id", "owner_id"]
            isOneToOne: true
            referencedRelation: "personal_plans"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      personal_plan_reminder_settings: {
        Row: {
          activity_enabled: boolean
          checkin_time: string | null
          owner_id: string
          plan_id: string
          updated_at: string
          version: number
        }
        Insert: {
          activity_enabled?: boolean
          checkin_time?: string | null
          owner_id: string
          plan_id: string
          updated_at?: string
          version: number
        }
        Update: {
          activity_enabled?: boolean
          checkin_time?: string | null
          owner_id?: string
          plan_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_reminder_settings_plan_id_owner_id_fkey"
            columns: ["plan_id", "owner_id"]
            isOneToOne: true
            referencedRelation: "personal_plans"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      personal_plan_revisions: {
        Row: {
          created_at: string
          document: Json
          effective_on: string
          owner_id: string
          plan_id: string
          revision: number
        }
        Insert: {
          created_at?: string
          document: Json
          effective_on: string
          owner_id: string
          plan_id: string
          revision: number
        }
        Update: {
          created_at?: string
          document?: Json
          effective_on?: string
          owner_id?: string
          plan_id?: string
          revision?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_revisions_plan_id_owner_id_fkey"
            columns: ["plan_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "personal_plans"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      personal_plan_series: {
        Row: {
          direction: string
          frequency: string
          high_label: string
          id: string
          introduced_revision: number
          kind: string
          low_label: string
          max_value: number | null
          metric_id: string
          min_value: number
          owner_id: string
          plan_id: string
          retired_revision: number | null
          unit: string
        }
        Insert: {
          direction: string
          frequency: string
          high_label: string
          id?: string
          introduced_revision: number
          kind: string
          low_label: string
          max_value?: number | null
          metric_id: string
          min_value: number
          owner_id: string
          plan_id: string
          retired_revision?: number | null
          unit: string
        }
        Update: {
          direction?: string
          frequency?: string
          high_label?: string
          id?: string
          introduced_revision?: number
          kind?: string
          low_label?: string
          max_value?: number | null
          metric_id?: string
          min_value?: number
          owner_id?: string
          plan_id?: string
          retired_revision?: number | null
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_series_plan_id_owner_id_introduced_revision_fkey"
            columns: ["plan_id", "owner_id", "introduced_revision"]
            isOneToOne: false
            referencedRelation: "personal_plan_revisions"
            referencedColumns: ["plan_id", "owner_id", "revision"]
          },
          {
            foreignKeyName: "personal_plan_series_plan_id_owner_id_retired_revision_fkey"
            columns: ["plan_id", "owner_id", "retired_revision"]
            isOneToOne: false
            referencedRelation: "personal_plan_revisions"
            referencedColumns: ["plan_id", "owner_id", "revision"]
          },
        ]
      }
      personal_plans: {
        Row: {
          created_at: string
          current_revision: number
          id: string
          owner_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_revision?: number
          id?: string
          owner_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_revision?: number
          id?: string
          owner_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_plans_revision_fk"
            columns: ["id", "owner_id", "current_revision"]
            isOneToOne: false
            referencedRelation: "personal_plan_revisions"
            referencedColumns: ["plan_id", "owner_id", "revision"]
          },
        ]
      }
      pets: {
        Row: {
          birth: string | null
          breed: string | null
          created_at: string
          created_by: string
          food_days: number | null
          food_name: string | null
          food_price: number | null
          food_since: string | null
          household_id: string
          id: string
          kind: string
          name: string
          private: boolean
          updated_at: string | null
          vet: string | null
          weight: number | null
        }
        Insert: {
          birth?: string | null
          breed?: string | null
          created_at?: string
          created_by?: string
          food_days?: number | null
          food_name?: string | null
          food_price?: number | null
          food_since?: string | null
          household_id: string
          id?: string
          kind?: string
          name: string
          private?: boolean
          updated_at?: string | null
          vet?: string | null
          weight?: number | null
        }
        Update: {
          birth?: string | null
          breed?: string | null
          created_at?: string
          created_by?: string
          food_days?: number | null
          food_name?: string | null
          food_price?: number | null
          food_since?: string | null
          household_id?: string
          id?: string
          kind?: string
          name?: string
          private?: boolean
          updated_at?: string | null
          vet?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      pockets: {
        Row: {
          created_at: string
          currency: string | null
          household_id: string
          id: string
          income: number | null
          name: string
          plan: Json | null
          user_id: string
        }
        Insert: {
          created_at?: string
          currency?: string | null
          household_id: string
          id?: string
          income?: number | null
          name: string
          plan?: Json | null
          user_id?: string
        }
        Update: {
          created_at?: string
          currency?: string | null
          household_id?: string
          id?: string
          income?: number | null
          name?: string
          plan?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pockets_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      precos_nota: {
        Row: {
          casa_hash: string
          cidade: string | null
          cnpj: string
          code: string | null
          ean: string | null
          item: number
          mercado: string | null
          nome: string
          nota_hash: string
          preco: number
          semana: string
          uf: string
          unidade: string
        }
        Insert: {
          casa_hash: string
          cidade?: string | null
          cnpj: string
          code?: string | null
          ean?: string | null
          item: number
          mercado?: string | null
          nome: string
          nota_hash: string
          preco: number
          semana: string
          uf: string
          unidade: string
        }
        Update: {
          casa_hash?: string
          cidade?: string | null
          cnpj?: string
          code?: string | null
          ean?: string | null
          item?: number
          mercado?: string | null
          nome?: string
          nota_hash?: string
          preco?: number
          semana?: string
          uf?: string
          unidade?: string
        }
        Relationships: []
      }
      purchase_items: {
        Row: {
          added_by: string | null
          brand: string | null
          code: string | null
          ean: string | null
          household_id: string
          id: string
          price: number | null
          purchase_id: string
          quantity: string | null
          title: string
        }
        Insert: {
          added_by?: string | null
          brand?: string | null
          code?: string | null
          ean?: string | null
          household_id: string
          id?: string
          price?: number | null
          purchase_id: string
          quantity?: string | null
          title: string
        }
        Update: {
          added_by?: string | null
          brand?: string | null
          code?: string | null
          ean?: string | null
          household_id?: string
          id?: string
          price?: number | null
          purchase_id?: string
          quantity?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        Insert: {
          budget?: number | null
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          discount?: number
          household_id: string
          id?: string
          item_count?: number
          pocket?: string | null
          priced_count?: number
          private?: boolean
          purchased_on?: string
          store?: string | null
          total?: number
        }
        Update: {
          budget?: number | null
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          discount?: number
          household_id?: string
          id?: string
          item_count?: number
          pocket?: string | null
          priced_count?: number
          private?: boolean
          purchased_on?: string
          store?: string | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchases_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      push_log: {
        Row: {
          day: string
          kind: string
          sent_at: string
          user_id: string
        }
        Insert: {
          day: string
          kind: string
          sent_at?: string
          user_id: string
        }
        Update: {
          day?: string
          kind?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_queue: {
        Row: {
          cat: string | null
          created_at: string
          household_id: string
          id: number
          kind: string | null
          msg: Json
          user_ids: string[]
        }
        Insert: {
          cat?: string | null
          created_at?: string
          household_id: string
          id?: number
          kind?: string | null
          msg: Json
          user_ids: string[]
        }
        Update: {
          cat?: string | null
          created_at?: string
          household_id?: string
          id?: number
          kind?: string | null
          msg?: Json
          user_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "push_queue_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string | null
          created_at: string
          endpoint: string
          kind: string
          p256dh: string | null
          ua: string | null
          user_id: string
        }
        Insert: {
          auth?: string | null
          created_at?: string
          endpoint: string
          kind?: string
          p256dh?: string | null
          ua?: string | null
          user_id: string
        }
        Update: {
          auth?: string | null
          created_at?: string
          endpoint?: string
          kind?: string
          p256dh?: string | null
          ua?: string | null
          user_id?: string
        }
        Relationships: []
      }
      recipes: {
        Row: {
          created_at: string
          created_by: string
          household_id: string
          id: string
          info: Json
          items: string[]
          kcal: number | null
          minutes: number | null
          private: boolean
          servings: number | null
          steps: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string
          household_id: string
          id?: string
          info?: Json
          items?: string[]
          kcal?: number | null
          minutes?: number | null
          private?: boolean
          servings?: number | null
          steps?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          household_id?: string
          id?: string
          info?: Json
          items?: string[]
          kcal?: number | null
          minutes?: number | null
          private?: boolean
          servings?: number | null
          steps?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recipes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_claims: {
        Row: {
          cost: number
          created_at: string
          decided_at: string | null
          decided_by: string | null
          household_id: string
          id: string
          reward_id: string | null
          status: string
          title: string
          user_id: string
        }
        Insert: {
          cost: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          household_id: string
          id?: string
          reward_id?: string | null
          status?: string
          title: string
          user_id: string
        }
        Update: {
          cost?: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          household_id?: string
          id?: string
          reward_id?: string | null
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_claims_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_claims_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "house_rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      semanas_ia: {
        Row: {
          completo: boolean
          criado_em: string
          custo_micro: number
          semana: string
          texto: Json
          user_id: string
        }
        Insert: {
          completo?: boolean
          criado_em?: string
          custo_micro?: number
          semana: string
          texto: Json
          user_id: string
        }
        Update: {
          completo?: boolean
          criado_em?: string
          custo_micro?: number
          semana?: string
          texto?: Json
          user_id?: string
        }
        Relationships: []
      }
      settlements: {
        Row: {
          amount: number
          created_at: string
          day: string
          household_id: string
          id: string
          inbound: boolean
          other_id: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          day: string
          household_id: string
          id?: string
          inbound?: boolean
          other_id: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          day?: string
          household_id?: string
          id?: string
          inbound?: boolean
          other_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlements_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_aisles: {
        Row: {
          aisle: string
          household_id: string
          key: string
          updated_at: string
        }
        Insert: {
          aisle: string
          household_id: string
          key: string
          updated_at?: string
        }
        Update: {
          aisle?: string
          household_id?: string
          key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_aisles_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_eans: {
        Row: {
          ean: string
          household_id: string
          title: string
          updated_at: string
        }
        Insert: {
          ean: string
          household_id: string
          title: string
          updated_at?: string
        }
        Update: {
          ean?: string
          household_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_eans_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_lists: {
        Row: {
          created_at: string
          created_by: string
          household_id: string
          id: string
          name: string
          private: boolean
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string
          household_id: string
          id?: string
          name: string
          private?: boolean
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          household_id?: string
          id?: string
          name?: string
          private?: boolean
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_lists_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_others: {
        Row: {
          created_at: string
          created_by: string
          done: boolean
          done_at: string | null
          household_id: string
          id: string
          link: string | null
          list: string
          price: number | null
          private: boolean
          repeat_days: number | null
          repeat_until: string | null
          room: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string
          done?: boolean
          done_at?: string | null
          household_id: string
          id?: string
          link?: string | null
          list: string
          price?: number | null
          private?: boolean
          repeat_days?: number | null
          repeat_until?: string | null
          room?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          done?: boolean
          done_at?: string | null
          household_id?: string
          id?: string
          link?: string | null
          list?: string
          price?: number | null
          private?: boolean
          repeat_days?: number | null
          repeat_until?: string | null
          room?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_others_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_items: {
        Row: {
          added_by: string | null
          auto: boolean
          brand: string | null
          checked: boolean
          checked_at: string | null
          created_at: string
          household_id: string
          id: string
          price: number | null
          quantity: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          added_by?: string | null
          auto?: boolean
          brand?: string | null
          checked?: boolean
          checked_at?: string | null
          created_at?: string
          household_id: string
          id?: string
          price?: number | null
          quantity?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          added_by?: string | null
          auto?: boolean
          brand?: string | null
          checked?: boolean
          checked_at?: string | null
          created_at?: string
          household_id?: string
          id?: string
          price?: number | null
          quantity?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shopping_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_templates: {
        Row: {
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          quantity: string | null
          repeat_ask: boolean
          repeat_days: number | null
          repeat_next: string | null
          stock: number | null
          stock_at: string | null
          title: string
          updated_at: string | null
          uses: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          quantity?: string | null
          repeat_ask?: boolean
          repeat_days?: number | null
          repeat_next?: string | null
          stock?: number | null
          stock_at?: string | null
          title: string
          updated_at?: string | null
          uses?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          quantity?: string | null
          repeat_ask?: boolean
          repeat_days?: number | null
          repeat_next?: string | null
          stock?: number | null
          stock_at?: string | null
          title?: string
          updated_at?: string | null
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "shopping_templates_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      store_events: {
        Row: {
          at: string
          conv: boolean
          currency: string | null
          env: string | null
          id: string
          period: string | null
          price: number | null
          price_usd: number | null
          product: string | null
          store: string | null
          type: string
          user_id: string | null
        }
        Insert: {
          at?: string
          conv?: boolean
          currency?: string | null
          env?: string | null
          id: string
          period?: string | null
          price?: number | null
          price_usd?: number | null
          product?: string | null
          store?: string | null
          type: string
          user_id?: string | null
        }
        Update: {
          at?: string
          conv?: boolean
          currency?: string | null
          env?: string | null
          id?: string
          period?: string | null
          price?: number | null
          price_usd?: number | null
          product?: string | null
          store?: string | null
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      store_prices: {
        Row: {
          created_by: string | null
          household_id: string
          pkey: string
          price: number
          quantity: string | null
          seen_on: string
          skey: string
          store: string
          title: string
          updated_at: string
        }
        Insert: {
          created_by?: string | null
          household_id: string
          pkey: string
          price: number
          quantity?: string | null
          seen_on?: string
          skey: string
          store: string
          title: string
          updated_at?: string
        }
        Update: {
          created_by?: string | null
          household_id?: string
          pkey?: string
          price?: number
          quantity?: string | null
          seen_on?: string
          skey?: string
          store?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_prices_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      support_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          household_id: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          household_id: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          household_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_codes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      task_votes: {
        Row: {
          household_id: string
          points: number
          tkey: string
          updated_at: string
          user_id: string
        }
        Insert: {
          household_id: string
          points: number
          tkey: string
          updated_at?: string
          user_id: string
        }
        Update: {
          household_id?: string
          points?: number
          tkey?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_votes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_date: string
          due_time: string | null
          household_id: string
          id: string
          opts: Json | null
          points: number
          private: boolean
          recurrence_days: number | null
          reminded_at: string | null
          reminded2_at: string | null
          repeat_until: string | null
          status: string
          subtasks: Json | null
          timer_by: string | null
          timer_secs: number
          timer_started_at: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_date: string
          due_time?: string | null
          household_id: string
          id?: string
          opts?: Json | null
          points?: number
          private?: boolean
          recurrence_days?: number | null
          reminded_at?: string | null
          reminded2_at?: string | null
          repeat_until?: string | null
          status?: string
          subtasks?: Json | null
          timer_by?: string | null
          timer_secs?: number
          timer_started_at?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string
          due_time?: string | null
          household_id?: string
          id?: string
          opts?: Json | null
          points?: number
          private?: boolean
          recurrence_days?: number | null
          reminded_at?: string | null
          reminded2_at?: string | null
          repeat_until?: string | null
          status?: string
          subtasks?: Json | null
          timer_by?: string | null
          timer_secs?: number
          timer_started_at?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          points: number
          recurrence_days: number | null
          repeat_until_days: number | null
          title: string
          updated_at: string | null
          uses: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          points?: number
          recurrence_days?: number | null
          repeat_until_days?: number | null
          title: string
          updated_at?: string | null
          uses?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          points?: number
          recurrence_days?: number | null
          repeat_until_days?: number | null
          title?: string
          updated_at?: string | null
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "templates_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      timed_alerts: {
        Row: {
          alerts: Json
          household_id: string
          next_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          alerts: Json
          household_id: string
          next_at: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          alerts?: Json
          household_id?: string
          next_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "timed_alerts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_daily: {
        Row: {
          day: string
          events: number
          k: string
          name: string
          users: number
        }
        Insert: {
          day: string
          events: number
          k?: string
          name: string
          users: number
        }
        Update: {
          day?: string
          events?: number
          k?: string
          name?: string
          users?: number
        }
        Relationships: []
      }
      usage_events: {
        Row: {
          created_at: string
          household_id: string | null
          id: number
          name: string
          props: Json | null
          user_id: string
        }
        Insert: {
          created_at?: string
          household_id?: string | null
          id?: never
          name: string
          props?: Json | null
          user_id?: string
        }
        Update: {
          created_at?: string
          household_id?: string | null
          id?: never
          name?: string
          props?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_events_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      user_gifts: {
        Row: {
          border: number
          opened_at: string
          opened_on: string
          user_id: string
        }
        Insert: {
          border: number
          opened_at?: string
          opened_on?: string
          user_id: string
        }
        Update: {
          border?: number
          opened_at?: string
          opened_on?: string
          user_id?: string
        }
        Relationships: []
      }
      user_origins: {
        Row: {
          c: string | null
          created_at: string
          l: string | null
          m: string | null
          r: string | null
          s: string | null
          user_id: string
        }
        Insert: {
          c?: string | null
          created_at?: string
          l?: string | null
          m?: string | null
          r?: string | null
          s?: string | null
          user_id: string
        }
        Update: {
          c?: string | null
          created_at?: string
          l?: string | null
          m?: string | null
          r?: string | null
          s?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_plans: {
        Row: {
          casa: boolean
          granted_by: string | null
          lifetime: boolean
          note: string | null
          source: string
          teste: boolean
          tier: string
          until: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          casa?: boolean
          granted_by?: string | null
          lifetime?: boolean
          note?: string | null
          source?: string
          teste?: boolean
          tier: string
          until?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          casa?: boolean
          granted_by?: string | null
          lifetime?: boolean
          note?: string | null
          source?: string
          teste?: boolean
          tier?: string
          until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_state: {
        Row: {
          away: Json
          evening: boolean | null
          evening_at: number | null
          gift_carry: number
          gift_from: string | null
          gift_videos: number
          gift_videos_on: string | null
          guide_done: string[]
          hide: string[]
          house_feed: string | null
          household_id: string | null
          last_seen: string | null
          morning: boolean | null
          morning_at: number | null
          mya_fin: Json | null
          notify_done: boolean
          nudges: boolean
          orders: Json | null
          push_cap: number | null
          push_off: string[]
          quiet_from: number | null
          quiet_to: number | null
          rank_from: string | null
          rank_name: string | null
          rank_public: boolean
          share_prices: boolean | null
          user_id: string
        }
        Insert: {
          away?: Json
          evening?: boolean | null
          evening_at?: number | null
          gift_carry?: number
          gift_from?: string | null
          gift_videos?: number
          gift_videos_on?: string | null
          guide_done?: string[]
          hide?: string[]
          house_feed?: string | null
          household_id?: string | null
          last_seen?: string | null
          morning?: boolean | null
          morning_at?: number | null
          mya_fin?: Json | null
          notify_done?: boolean
          nudges?: boolean
          orders?: Json | null
          push_cap?: number | null
          push_off?: string[]
          quiet_from?: number | null
          quiet_to?: number | null
          rank_from?: string | null
          rank_name?: string | null
          rank_public?: boolean
          share_prices?: boolean | null
          user_id: string
        }
        Update: {
          away?: Json
          evening?: boolean | null
          evening_at?: number | null
          gift_carry?: number
          gift_from?: string | null
          gift_videos?: number
          gift_videos_on?: string | null
          guide_done?: string[]
          hide?: string[]
          house_feed?: string | null
          household_id?: string | null
          last_seen?: string | null
          morning?: boolean | null
          morning_at?: number | null
          mya_fin?: Json | null
          notify_done?: boolean
          nudges?: boolean
          orders?: Json | null
          push_cap?: number | null
          push_off?: string[]
          quiet_from?: number | null
          quiet_to?: number | null
          rank_from?: string | null
          rank_name?: string | null
          rank_public?: boolean
          share_prices?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_state_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_state_rank_from_fkey"
            columns: ["rank_from"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      week_checks: {
        Row: {
          household_id: string
          rating: number
          tags: string[]
          updated_at: string
          user_id: string
          week: string
        }
        Insert: {
          household_id: string
          rating: number
          tags?: string[]
          updated_at?: string
          user_id?: string
          week: string
        }
        Update: {
          household_id?: string
          rating?: number
          tags?: string[]
          updated_at?: string
          user_id?: string
          week?: string
        }
        Relationships: [
          {
            foreignKeyName: "week_checks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      write_quota: {
        Row: {
          chg_minute: string | null
          day: string
          minute: string
          n_chg: number
          n_day: number
          n_min: number
          user_id: string
        }
        Insert: {
          chg_minute?: string | null
          day?: string
          minute?: string
          n_chg?: number
          n_day?: number
          n_min?: number
          user_id: string
        }
        Update: {
          chg_minute?: string | null
          day?: string
          minute?: string
          n_chg?: number
          n_day?: number
          n_min?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      abrir_presente: { Args: never; Returns: Json }
      aceite_saude: { Args: never; Returns: Json }
      add_repeat_items: { Args: never; Returns: undefined }
      add_repeat_others: { Args: never; Returns: undefined }
      admin_canal: {
        Args: { p_l: string; p_r: string; p_s: string }
        Returns: string
      }
      admin_contas_teste: { Args: never; Returns: Json }
      admin_dar_pedidos: {
        Args: { p_note?: string; p_quantidade: number; p_user: string }
        Returns: undefined
      }
      admin_dar_plus: {
        Args: {
          p_ate?: string
          p_casa?: boolean
          p_days?: number
          p_lifetime?: boolean
          p_note?: string
          p_user: string
        }
        Returns: undefined
      }
      admin_edit_announcement: {
        Args: { p_body: string; p_id: string; p_title: string }
        Returns: undefined
      }
      admin_engagement: { Args: { p_days?: number }; Returns: Json }
      admin_errors: { Args: { p_days?: number; p_src?: string }; Returns: Json }
      admin_feedback: {
        Args: { p_kind?: string; p_open?: boolean }
        Returns: Json
      }
      admin_feedback_email: { Args: { p_id: string }; Returns: string }
      admin_feedback_reply: {
        Args: { p_id: string; p_reply: string }
        Returns: undefined
      }
      admin_feedback_resolve: {
        Args: { p_done: boolean; p_id: string }
        Returns: undefined
      }
      admin_funil: {
        Args: { p_com_teste?: boolean; p_days?: number }
        Returns: Json
      }
      admin_growth: { Args: { p_days?: number }; Returns: Json }
      admin_h3: { Args: { n: number }; Returns: number }
      admin_households: {
        Args: { p_days?: number; p_q?: string; p_state?: string }
        Returns: Json
      }
      admin_inbox: { Args: never; Returns: number }
      admin_k3: { Args: { n: number }; Returns: number }
      admin_liga: { Args: never; Returns: Json }
      admin_liga_mudar: { Args: { p_liga: number }; Returns: undefined }
      admin_liga_pontos: {
        Args: { p_motivo?: string; p_pts: number }
        Returns: undefined
      }
      admin_liga_zerar: { Args: never; Returns: number }
      admin_marcar_teste: {
        Args: { p_teste: boolean; p_user: string }
        Returns: boolean
      }
      admin_message: {
        Args: { p_text: string; p_user: string }
        Returns: undefined
      }
      admin_overview: { Args: { p_days?: number }; Returns: Json }
      admin_people: { Args: { p_days?: number; p_q?: string }; Returns: Json }
      admin_pessoa_plano: { Args: { p_user: string }; Returns: Json }
      admin_planos: { Args: never; Returns: Json }
      admin_retention: { Args: { p_weeks?: number }; Returns: Json }
      admin_set_config: {
        Args: { p_key: string; p_value: Json }
        Returns: undefined
      }
      admin_set_user_plan: {
        Args: {
          p_days?: number
          p_lifetime?: boolean
          p_note?: string
          p_tier: string
          p_user: string
        }
        Returns: undefined
      }
      admin_stats: { Args: { p_days?: number }; Returns: Json }
      admin_support: { Args: { p_code: string }; Returns: Json }
      admin_surface: { Args: { p: Json }; Returns: string }
      admin_surfaces: { Args: { p_days?: number }; Returns: Json }
      admin_test_gift: { Args: { p_action: string }; Returns: Json }
      admin_test_stage: { Args: { p_stage: number }; Returns: number }
      admin_user_plans: {
        Args: never
        Returns: {
          lifetime: boolean
          note: string
          source: string
          tier: string
          until: string
          updated_at: string
          user_id: string
        }[]
      }
      admin_votes: { Args: { p_days?: number }; Returns: Json }
      advance_market_days: { Args: never; Returns: undefined }
      agenda_link: { Args: { p_new?: boolean }; Returns: string }
      approve_completion: {
        Args: { p_id: string; p_ok?: boolean }
        Returns: {
          completed_at: string
          due_date: string | null
          held: number | null
          household_id: string
          id: string
          logged_by: string | null
          minutes: number | null
          on_time: boolean
          points: number
          private: boolean
          task_id: string | null
          title: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "completions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assign_groups: { Args: { p_ws: string }; Returns: undefined }
      assistente_feedback: {
        Args: {
          p_desfeita?: boolean
          p_id: string
          p_motivo?: string
          p_resultado: string
        }
        Returns: boolean
      }
      assistente_ia_reconciliar: {
        Args: {
          p_custo: number
          p_id: number
          p_latencia: number
          p_pedidos?: number
          p_resultado: string
          p_tokens_in: number
          p_tokens_out: number
        }
        Returns: undefined
      }
      assistente_ia_reservar: {
        Args: {
          p_maximo: number
          p_modelo: string
          p_owner: string
          p_teto_global: number
          p_teto_pessoa: number
        }
        Returns: number
      }
      assistente_ia_reservar_pedido: {
        Args: {
          p_eu?: number
          p_gratis: number
          p_maximo: number
          p_modelo: string
          p_owner: string
          p_pedidos?: number
          p_plus: number
          p_teste?: number
          p_teto_casa?: number
          p_teto_global: number
          p_teto_pagantes?: number
        }
        Returns: Json
      }
      assistente_ia_uso: {
        Args: {
          p_eu?: number
          p_gratis: number
          p_owner: string
          p_plus: number
          p_teste?: number
        }
        Returns: Json
      }
      assistente_memoria_apagar: { Args: { p_id: string }; Returns: boolean }
      assistente_memoria_salvar: {
        Args: {
          p_categoria: string
          p_chave: string
          p_fonte?: string
          p_id: string
          p_valido_ate: string
          p_valor: string
          p_versao: number
        }
        Returns: {
          categoria: string
          chave: string
          created_at: string
          fonte: string
          id: string
          owner_id: string
          updated_at: string
          valido_ate: string | null
          valor: string
          versao: number
        }
        SetofOptions: {
          from: "*"
          to: "memory_facts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assistente_registrar: {
        Args: {
          p_aplicadas: number
          p_dia: string
          p_falhas: number
          p_id: string
          p_intencoes: string[]
        }
        Returns: undefined
      }
      build_league_groups: {
        Args: { p_ids: string[]; p_ws: string }
        Returns: undefined
      }
      cancel_support_code: { Args: never; Returns: undefined }
      cancel_vote: { Args: { p_vote_id: string }; Returns: undefined }
      cast_vote: {
        Args: { p_vote_id: string; p_yes: boolean }
        Returns: {
          change: Json | null
          closed_at: string | null
          created_at: string
          created_by: string
          ends_at: string
          household_id: string
          id: string
          kind: string
          no_ids: string[]
          status: string
          task_id: string | null
          voted_at: Json
          yes_ids: string[]
        }
        SetofOptions: {
          from: "*"
          to: "house_votes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      claim_reward: {
        Args: { p_reward_id: string }
        Returns: {
          cost: number
          created_at: string
          decided_at: string | null
          decided_by: string | null
          household_id: string
          id: string
          reward_id: string | null
          status: string
          title: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "reward_claims"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      close_day: {
        Args: { p_day: string; p_done: number; p_moved: number }
        Returns: undefined
      }
      close_house_month: { Args: { p_month?: string }; Returns: number }
      close_house_week: { Args: { p_ws?: string }; Returns: number }
      close_person_week: { Args: { p_ws?: string }; Returns: number }
      complete_task: {
        Args: {
          p_by?: string[]
          p_day?: string
          p_done_at?: string
          p_task_id: string
          p_today?: string
        }
        Returns: {
          completed_at: string
          due_date: string | null
          held: number | null
          household_id: string
          id: string
          logged_by: string | null
          minutes: number | null
          on_time: boolean
          points: number
          private: boolean
          task_id: string | null
          title: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "completions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_household: {
        Args: { p_avatar?: string; p_display_name: string; p_name: string }
        Returns: {
          aisle_orders: Json | null
          avatar: string
          banner: string | null
          created_at: string
          done_digest_at: string | null
          frame: string | null
          fx: Json | null
          goal_mode: string
          harmony: number
          house_title: string | null
          id: string
          invite_code: string
          league: number
          league_best: number
          league_reached: Json
          league_since: string | null
          lives_alone: boolean
          market_budget: number | null
          market_budget_extra: number | null
          market_budget_extra_from: string | null
          market_budget_period: string
          market_day: string | null
          market_reminded_on: string | null
          market_rep_time: string | null
          market_repeat: string | null
          market_repeat_val: number | null
          market_store: string | null
          market_time: string | null
          money_plan: Json | null
          name: string
          prize_mode: string
          rank_public: boolean
          rooms: Json | null
          rules: string | null
          rules_at: string | null
          rules_by: string | null
          shop_digest_at: string | null
          shopper_at: string | null
          shopper_id: string | null
          tz: string | null
          updated_at: string | null
          week_goal: number
          week_prize: string | null
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_support_code: { Args: never; Returns: Json }
      decide_claim: {
        Args: { p_claim_id: string; p_ok: boolean }
        Returns: {
          cost: number
          created_at: string
          decided_at: string | null
          decided_by: string | null
          household_id: string
          id: string
          reward_id: string | null
          status: string
          title: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "reward_claims"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      delete_purchase_item: {
        Args: { p_item_id: string }
        Returns: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      duo_answer: {
        Args: { p_id: string; p_yes: boolean }
        Returns: {
          accepted_at: string | null
          created_at: string
          created_by: string
          done_at: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          target: number
          updated_at: string | null
          ws: string
        }
        SetofOptions: {
          from: "*"
          to: "duo_missions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      duo_cancel: { Args: { p_id: string }; Returns: undefined }
      duo_claim: {
        Args: { p_id: string }
        Returns: {
          accepted_at: string | null
          created_at: string
          created_by: string
          done_at: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          target: number
          updated_at: string | null
          ws: string
        }
        SetofOptions: {
          from: "*"
          to: "duo_missions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      duo_propose: {
        Args: {
          p_id?: string
          p_kind: string
          p_partner: string
          p_target: number
        }
        Returns: {
          accepted_at: string | null
          created_at: string
          created_by: string
          done_at: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          target: number
          updated_at: string | null
          ws: string
        }
        SetofOptions: {
          from: "*"
          to: "duo_missions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      dupla_convidar: {
        Args: { p_goal: string; p_id?: string; p_partner: string }
        Returns: {
          accepted_at: string | null
          cheer_a: string | null
          cheer_b: string | null
          created_at: string
          created_by: string
          goal_a: string
          goal_b: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          title: string
          updated_at: string | null
          view_a: Json | null
          view_b: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "habit_duos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      dupla_forca: { Args: { p_id: string }; Returns: boolean }
      dupla_mostrar: {
        Args: { p_id: string; p_resumo: Json }
        Returns: undefined
      }
      dupla_responder: {
        Args: { p_goal?: string; p_id: string; p_sim: boolean }
        Returns: {
          accepted_at: string | null
          cheer_a: string | null
          cheer_b: string | null
          created_at: string
          created_by: string
          goal_a: string
          goal_b: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          title: string
          updated_at: string | null
          view_a: Json | null
          view_b: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "habit_duos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      dupla_sair: {
        Args: { p_id: string }
        Returns: {
          accepted_at: string | null
          cheer_a: string | null
          cheer_b: string | null
          created_at: string
          created_by: string
          goal_a: string
          goal_b: string | null
          household_id: string
          id: string
          kind: string
          partner: string
          status: string
          title: string
          updated_at: string | null
          view_a: Json | null
          view_b: Json | null
        }
        SetofOptions: {
          from: "*"
          to: "habit_duos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ean_nome: { Args: { p_ean: string }; Returns: string }
      edit_purchase_item: {
        Args: {
          p_brand: string
          p_item_id: string
          p_price: number
          p_quantity: string
          p_title: string
        }
        Returns: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_league_group: { Args: { p_hid: string }; Returns: number }
      ensure_person_group: { Args: { p_uid: string }; Returns: number }
      excluir_dados_da_conta: { Args: { p_user: string }; Returns: number }
      feedback_seen: { Args: { p_ids: string[] }; Returns: undefined }
      finish_purchase: {
        Args: {
          p_cnpj?: string
          p_date?: string
          p_id?: string
          p_items?: Json
          p_store?: string
        }
        Returns: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_mya_days: { Args: never; Returns: Json }
      get_nudges: { Args: never; Returns: boolean }
      get_orders: { Args: never; Returns: Json }
      get_prefs: { Args: never; Returns: Json }
      gift_state: { Args: never; Returns: Json }
      gift_video: { Args: { p_op?: string }; Returns: Json }
      global_ranking: { Args: { p_range?: string }; Returns: Json }
      goal_can_add: { Args: { p_goal: string }; Returns: boolean }
      goal_day_add: {
        Args: {
          p_day: string
          p_delta: number
          p_goal: string
          p_id?: string
          p_min?: number
          p_op?: string
        }
        Returns: {
          amount: number
          created_at: string
          goal_id: string
          household_id: string
          id: string
          info: Json | null
          note: string | null
          on_day: string
          updated_at: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "goal_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      goal_owner: { Args: { p_goal: string }; Returns: boolean }
      goal_visible: { Args: { p_goal: string }; Returns: boolean }
      h2_ritmo: { Args: { p_max?: number }; Returns: boolean }
      h2_trocar_lista: {
        Args: {
          p_casa: string
          p_entra: Json
          p_lista: string
          p_muda?: Json
          p_privada?: boolean
          p_sai: string[]
        }
        Returns: Json
      }
      house_bills_due: {
        Args: { p_from: string; p_household: string; p_to: string }
        Returns: {
          bill_id: string
          due: string
          month: string
          on_time: boolean
        }[]
      }
      house_detail: { Args: { p_id: string }; Returns: Json }
      house_group_size: {
        Args: { p_grp: number; p_league: number; p_ws: string }
        Returns: number
      }
      house_group_size_of: {
        Args: { p_hid: string; p_ws: string }
        Returns: number
      }
      house_harmony: { Args: { p_household: string }; Returns: number }
      house_parados: { Args: never; Returns: string[] }
      house_ranking: { Args: never; Returns: Json }
      house_revs: { Args: never; Returns: Json }
      house_rooms_ok: { Args: { r: Json }; Returns: boolean }
      house_stats: { Args: never; Returns: Json }
      house_titles_unlocked: {
        Args: { p_household: string }
        Returns: string[]
      }
      house_video: { Args: { p_op?: string }; Returns: Json }
      house_video_state: { Args: never; Returns: Json }
      ia_somar_pacote: {
        Args: { p_evento: string; p_owner: string; p_quantidade?: number }
        Returns: boolean
      }
      is_app_admin: { Args: never; Returns: boolean }
      is_house_admin: { Args: never; Returns: boolean }
      join_household: {
        Args: { p_avatar?: string; p_code: string; p_display_name: string }
        Returns: {
          aisle_orders: Json | null
          avatar: string
          banner: string | null
          created_at: string
          done_digest_at: string | null
          frame: string | null
          fx: Json | null
          goal_mode: string
          harmony: number
          house_title: string | null
          id: string
          invite_code: string
          league: number
          league_best: number
          league_reached: Json
          league_since: string | null
          lives_alone: boolean
          market_budget: number | null
          market_budget_extra: number | null
          market_budget_extra_from: string | null
          market_budget_period: string
          market_day: string | null
          market_reminded_on: string | null
          market_rep_time: string | null
          market_repeat: string | null
          market_repeat_val: number | null
          market_store: string | null
          market_time: string | null
          money_plan: Json | null
          name: string
          prize_mode: string
          rank_public: boolean
          rooms: Json | null
          rules: string | null
          rules_at: string | null
          rules_by: string | null
          shop_digest_at: string | null
          shopper_at: string | null
          shopper_id: string | null
          tz: string | null
          updated_at: string | null
          week_goal: number
          week_prize: string | null
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      league_board: {
        Args: { p_grp: number; p_league: number; p_ws: string }
        Returns: {
          active: number
          household_id: string
          members: number
          pts: number
        }[]
      }
      league_down_n: { Args: { p_n: number }; Returns: number }
      league_marks: { Args: never; Returns: number[] }
      league_of_pts: { Args: { p: number }; Returns: number }
      league_zone_n: { Args: { p_n: number }; Returns: number }
      leave_household: { Args: { p_household_id: string }; Returns: number }
      link_goal_step: {
        Args: { p_goal: string; p_link: Json; p_step: string }
        Returns: Json
      }
      mark_guide_done: { Args: { p_id: string }; Returns: undefined }
      merge_item_titles: {
        Args: { p_from: string[]; p_to: string }
        Returns: number
      }
      money_review: {
        Args: {
          p_id: string
          p_month?: string
          p_note?: string
          p_op: string
          p_t: string
          p_to?: string
        }
        Returns: Json
      }
      month_start_sp: { Args: never; Returns: string }
      mudar_de_casa: {
        Args: {
          p_copiar: boolean
          p_destino: string
          p_id: string
          p_lista: string
          p_tipo: string
        }
        Returns: string
      }
      my_house_titles: { Args: never; Returns: string[] }
      my_household: { Args: never; Returns: string }
      my_households: {
        Args: never
        Returns: {
          active: boolean
          avatar: string
          display_name: string
          house_avatar: string
          house_frame: string
          id: string
          invite_code: string
          member_count: number
          name: string
          notify: boolean
          push_off: string[]
        }[]
      }
      my_perm: { Args: { p_key: string }; Returns: boolean }
      my_support_code: { Args: never; Returns: Json }
      mya_guardar_financas: { Args: { p_dados: Json }; Returns: undefined }
      new_invite_code: { Args: never; Returns: string }
      next_market_day: {
        Args: { p_from: string; p_rep: string; p_val: number }
        Returns: string
      }
      nivo_desligar: { Args: never; Returns: undefined }
      nivo_escolher: { Args: { p_onde: string }; Returns: undefined }
      nivo_ligar: { Args: { p_onde?: string }; Returns: string }
      nivo_marcar: {
        Args: { p_feito: boolean; p_id: string }
        Returns: undefined
      }
      nivo_pegar_mudancas: {
        Args: never
        Returns: {
          em: string
          feito: boolean
          id: string
        }[]
      }
      nivo_trocar_hoje: {
        Args: { p_dia: string; p_itens: Json }
        Returns: number
      }
      open_gift: { Args: never; Returns: Json }
      person_group_size: {
        Args: { p_grp: number; p_league: number; p_ws: string }
        Returns: number
      }
      person_points: {
        Args: { p_ws: string }
        Returns: {
          pts: number
          user_id: string
        }[]
      }
      person_public: { Args: { p_uid: string }; Returns: boolean }
      person_ranking: { Args: never; Returns: Json }
      personal_plan_claim_reminders: {
        Args: never
        Returns: {
          owner_id: string
          reminder_kind: string
        }[]
      }
      personal_plan_compare_record: {
        Args: {
          p_action: string
          p_before: Json
          p_owner: string
          p_payload: Json
          p_plan: string
          p_request: string
          p_revision: number
          p_undo_of: string
        }
        Returns: Json
      }
      personal_plan_day_override: {
        Args: {
          p_active: boolean
          p_activity: string
          p_day: string
          p_duration: number
          p_owner: string
          p_plan: string
          p_request: string
          p_revision: number
          p_time: string
          p_version: number
        }
        Returns: Json
      }
      personal_plan_habit_link: {
        Args: {
          p_expected: number
          p_goal: string
          p_open: string
          p_owner: string
          p_plan: string
          p_request: string
          p_series: string
          p_timezone: string
        }
        Returns: Json
      }
      personal_plan_habit_values: {
        Args: {
          p_fim: string
          p_inicio: string
          p_plan: string
          p_series: string[]
        }
        Returns: {
          dia: string
          estado: string
          series_id: string
          valor: number
        }[]
      }
      personal_plan_mutate: {
        Args: {
          p_action: string
          p_expected: number
          p_owner: string
          p_payload: Json
          p_plan: string
          p_request: string
        }
        Returns: Json
      }
      personal_plan_set_favorites: {
        Args: {
          p_expected: number
          p_favorites: string[]
          p_owner: string
          p_plan: string
          p_request: string
        }
        Returns: Json
      }
      personal_plan_set_reminders: {
        Args: {
          p_activities: boolean
          p_checkin: string
          p_owner: string
          p_plan: string
          p_request: string
          p_version: number
        }
        Returns: Json
      }
      personal_plan_set_skipped: {
        Args: {
          p_activity: string
          p_day: string
          p_owner: string
          p_plan: string
          p_request: string
          p_revision: number
          p_skipped: boolean
          p_version: number
        }
        Returns: Json
      }
      place_league_group: {
        Args: { p_hid: string; p_ws: string }
        Returns: number
      }
      postpone_task: {
        Args: { p_op?: string; p_skip?: boolean; p_task_id: string }
        Returns: string
      }
      precos_regiao: {
        Args: {
          p_cnpj?: string
          p_code?: string
          p_ean?: string
          p_perto?: string[]
        }
        Returns: {
          cidade: string
          cnpj: string
          mercado: string
          notas: number
          preco: number
          semana: string
          uf: string
          unidade: string
        }[]
      }
      prune_usage: { Args: never; Returns: undefined }
      purchase_recalc: {
        Args: { p_purchase_id: string }
        Returns: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      push_config: { Args: never; Returns: Json }
      push_reach: { Args: never; Returns: Json }
      rank_profile: {
        Args: never
        Returns: {
          avatar: string
          border: number
          display_name: string
          title: string
          user_id: string
        }[]
      }
      refresh_all_harmony: { Args: never; Returns: number }
      remove_app_push: { Args: { p_token: string }; Returns: undefined }
      remover_morador: {
        Args: { p_casa: string; p_pessoa: string }
        Returns: undefined
      }
      reward_shop: { Args: never; Returns: Json }
      roll_missed_tasks: { Args: never; Returns: undefined }
      save_app_push: {
        Args: { p_platform?: string; p_token: string }
        Returns: undefined
      }
      save_purchase_item: {
        Args: {
          p_brand: string
          p_item_id: string
          p_price: number
          p_purchase_id: string
          p_quantity: string
          p_title: string
        }
        Returns: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_push_subscription: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_ua?: string
        }
        Returns: undefined
      }
      save_reward: {
        Args: { p_cost: number; p_del?: boolean; p_id: string; p_title: string }
        Returns: string
      }
      season_start_sp: { Args: never; Returns: string }
      seen_announcements: { Args: { p_ids: string[] }; Returns: undefined }
      semana_ia_alvos: {
        Args: {
          p_de: string
          p_limite?: number
          p_so_plus?: boolean
          p_teto_micro: number
        }
        Returns: {
          objetivos: string[]
          plus: boolean
          resumo: Json
          user_id: string
        }[]
      }
      semana_ia_gasto_mes: { Args: never; Returns: number }
      semana_ia_gravar: {
        Args: {
          p_completo: boolean
          p_custo: number
          p_semana: string
          p_texto: Json
          p_user: string
        }
        Returns: undefined
      }
      set_aceite_saude: { Args: { p_aceito: boolean }; Returns: number }
      set_away: { Args: { p_until: string }; Returns: Json }
      set_como_conheceu: { Args: { p_resposta: string }; Returns: undefined }
      set_completion_minutes: {
        Args: { p_completion_id: string; p_minutes: number }
        Returns: undefined
      }
      set_evening: {
        Args: { p_min: number; p_on: boolean }
        Returns: undefined
      }
      set_hide: { Args: { p_hide: string[] }; Returns: undefined }
      set_house_feed: { Args: { p_mode: string }; Returns: undefined }
      set_house_fx: { Args: { p_eur: number; p_usd: number }; Returns: Json }
      set_house_notify: {
        Args: { p_household: string; p_on: boolean }
        Returns: boolean
      }
      set_house_push: {
        Args: { p_household: string; p_off: string[] }
        Returns: string[]
      }
      set_house_tz: { Args: { p_tz: string }; Returns: string }
      set_member_access: {
        Args: { p_perms?: Json; p_role: string; p_user_id: string }
        Returns: undefined
      }
      set_morning: { Args: { p_on: boolean }; Returns: undefined }
      set_morning_at: { Args: { p_min: number }; Returns: undefined }
      set_mya_day: {
        Args: { p_day: string; p_done: number; p_goal: number }
        Returns: undefined
      }
      set_notify_done: { Args: { p_on: boolean }; Returns: undefined }
      set_nudges: { Args: { p_on: boolean }; Returns: undefined }
      set_order: {
        Args: { p_ids: string[]; p_key: string }
        Returns: undefined
      }
      set_origin: {
        Args: {
          p_c?: string
          p_l?: string
          p_m?: string
          p_r?: string
          p_s?: string
        }
        Returns: undefined
      }
      set_photo: { Args: { p_path: string }; Returns: undefined }
      set_purchase_discount: {
        Args: { p_discount: number; p_purchase_id: string }
        Returns: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_purchase_item_price: {
        Args: { p_item_id: string; p_price: number }
        Returns: {
          budget: number | null
          cnpj: string | null
          created_at: string
          created_by: string | null
          discount: number
          household_id: string
          id: string
          item_count: number
          pocket: string | null
          priced_count: number
          private: boolean
          purchased_on: string
          store: string | null
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_push_cat: {
        Args: { p_cat: string; p_on: boolean }
        Returns: undefined
      }
      set_push_prefs: {
        Args: { p_cap: number; p_from: number; p_to: number }
        Returns: undefined
      }
      set_rank_profile: { Args: { p_name: string }; Returns: undefined }
      set_rank_public: { Args: { p_on: boolean }; Returns: undefined }
      set_semana_ia: {
        Args: { p_ligada: boolean; p_objetivos?: string[] }
        Returns: undefined
      }
      set_share_prices: { Args: { p_on: boolean }; Returns: undefined }
      set_shopping: { Args: { p_on: boolean }; Returns: string }
      set_tela: { Args: { p_cfg: Json; p_key: string }; Returns: undefined }
      start_vote: {
        Args: { p_change?: Json; p_kind: string; p_task_id?: string }
        Returns: {
          change: Json | null
          closed_at: string | null
          created_at: string
          created_by: string
          ends_at: string
          household_id: string
          id: string
          kind: string
          no_ids: string[]
          status: string
          task_id: string | null
          voted_at: Json
          yes_ids: string[]
        }
        SetofOptions: {
          from: "*"
          to: "house_votes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      streak_state: { Args: { p_house: string; p_user: string }; Returns: Json }
      switch_household: {
        Args: { p_household_id: string }
        Returns: {
          aisle_orders: Json | null
          avatar: string
          banner: string | null
          created_at: string
          done_digest_at: string | null
          frame: string | null
          fx: Json | null
          goal_mode: string
          harmony: number
          house_title: string | null
          id: string
          invite_code: string
          league: number
          league_best: number
          league_reached: Json
          league_since: string | null
          lives_alone: boolean
          market_budget: number | null
          market_budget_extra: number | null
          market_budget_extra_from: string | null
          market_budget_period: string
          market_day: string | null
          market_reminded_on: string | null
          market_rep_time: string | null
          market_repeat: string | null
          market_repeat_val: number | null
          market_store: string | null
          market_time: string | null
          money_plan: Json | null
          name: string
          prize_mode: string
          rank_public: boolean
          rooms: Json | null
          rules: string | null
          rules_at: string | null
          rules_by: string | null
          shop_digest_at: string | null
          shopper_at: string | null
          shopper_id: string | null
          tz: string | null
          updated_at: string | null
          week_goal: number
          week_prize: string | null
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sync_harmony: { Args: never; Returns: number }
      task_opts_ok: { Args: { o: Json }; Returns: boolean }
      tela_ids: { Args: { j: Json }; Returns: Json }
      touch_seen: { Args: never; Returns: undefined }
      undo_complete: { Args: { p_task_id: string }; Returns: undefined }
      valid_points: {
        Args: { p_from: string; p_to: string }
        Returns: {
          day: string
          household_id: string
          pts: number
          user_id: string
        }[]
      }
      vote_task_points: {
        Args: { p_points: number; p_task_id: string }
        Returns: number
      }
      week_start_sp: { Args: { p_at?: string }; Returns: string }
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
    Enums: {},
  },
} as const

