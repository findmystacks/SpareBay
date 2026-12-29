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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          business_id: string
          collected_at: string | null
          created_at: string
          end_date: string
          id: string
          is_demo: boolean
          listing_id: string
          notes: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          rejection_reason: string | null
          responded_at: string | null
          start_date: string
          status: Database["public"]["Enums"]["booking_status"]
          total_price: number
          units: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          collected_at?: string | null
          created_at?: string
          end_date: string
          id?: string
          is_demo?: boolean
          listing_id: string
          notes?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          rejection_reason?: string | null
          responded_at?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price: number
          units: number
        }
        Update: {
          business_id?: string
          collected_at?: string | null
          created_at?: string
          end_date?: string
          id?: string
          is_demo?: boolean
          listing_id?: string
          notes?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          rejection_reason?: string | null
          responded_at?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price?: number
          units?: number
        }
        Relationships: [
          {
            foreignKeyName: "bookings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          address: string
          availability: Database["public"]["Enums"]["listing_availability"]
          capacity_units: number
          created_at: string
          description: string | null
          id: string
          is_demo: boolean
          lat: number
          lng: number
          neighbourhood: string | null
          owner_id: string
          price_day: number
          price_month: number
          price_week: number
          rejection_reason: string | null
          store_name: string
          updated_at: string
          verification: Database["public"]["Enums"]["listing_verification"]
        }
        ComputedFields: never
        Insert: {
          address: string
          availability?: Database["public"]["Enums"]["listing_availability"]
          capacity_units: number
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          lat: number
          lng: number
          neighbourhood?: string | null
          owner_id: string
          price_day: number
          price_month: number
          price_week: number
          rejection_reason?: string | null
          store_name: string
          updated_at?: string
          verification?: Database["public"]["Enums"]["listing_verification"]
        }
        Update: {
          address?: string
          availability?: Database["public"]["Enums"]["listing_availability"]
          capacity_units?: number
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          lat?: number
          lng?: number
          neighbourhood?: string | null
          owner_id?: string
          price_day?: number
          price_month?: number
          price_week?: number
          rejection_reason?: string | null
          store_name?: string
          updated_at?: string
          verification?: Database["public"]["Enums"]["listing_verification"]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company_name: string | null
          created_at: string
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          created_at?: string
          full_name?: string
          id: string
        }
        Update: {
          company_name?: string | null
          created_at?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_kpis: { Args: Record<PropertyKey, never>; Returns: Json }
      calc_price: {
        Args: { days: number; pd: number; pm: number; pw: number }
        Returns: number
      }
      cancel_booking: { Args: { p_booking: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      listing_free_units: {
        Args: { p_end: string; p_listing: string; p_start: string }
        Returns: number
      }
      mark_collected: { Args: { p_booking: string }; Returns: undefined }
      request_booking: {
        Args: {
          p_end: string
          p_listing: string
          p_notes?: string
          p_start: string
          p_units: number
        }
        Returns: string
      }
      respond_booking: {
        Args: { p_approve: boolean; p_booking: string; p_reason?: string }
        Returns: undefined
      }
      search_listings: {
        Args: {
          p_end: string
          p_lat: number
          p_lng: number
          p_max_price: number
          p_radius_km: number
          p_start: string
          p_units: number
        }
        Returns: {
          address: string
          capacity_units: number
          distance_km: number
          free_units: number
          id: string
          is_demo: boolean
          lat: number
          lng: number
          neighbourhood: string
          price_day: number
          price_month: number
          price_week: number
          store_name: string
        }[]
      }
      set_payment_status: {
        Args: {
          p_booking: string
          p_status: Database["public"]["Enums"]["payment_status"]
        }
        Returns: undefined
      }
      sync_booking_statuses: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      used_units: {
        Args: {
          p_end: string
          p_exclude?: string
          p_listing: string
          p_start: string
        }
        Returns: number
      }
      verify_listing: {
        Args: { p_approve: boolean; p_listing: string; p_reason?: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "owner" | "business"
      booking_status:
        | "requested"
        | "approved"
        | "rejected"
        | "expired"
        | "cancelled"
        | "active"
        | "completed"
      listing_availability: "open" | "paused"
      listing_verification: "pending" | "verified" | "rejected"
      payment_status: "unpaid" | "paid" | "refunded"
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
    Enums: {
      app_role: ["admin", "owner", "business"],
      booking_status: [
        "requested",
        "approved",
        "rejected",
        "expired",
        "cancelled",
        "active",
        "completed",
      ],
      listing_availability: ["open", "paused"],
      listing_verification: ["pending", "verified", "rejected"],
      payment_status: ["unpaid", "paid", "refunded"],
    },
  },
} as const
