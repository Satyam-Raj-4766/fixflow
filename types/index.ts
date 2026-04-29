export interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  logo_url?: string;
  primary_color?: string;
  phone?: string;
  email?: string;
  address?: string;
  settings?: Record<string, unknown>;
  created_at: string;
}

export interface UserProfile {
  id: string;
  tenant_id: string;
  full_name: string | null;
  phone: string | null;
  role: 'owner' | 'manager' | 'technician' | 'receptionist';
  permissions: Record<string, boolean>;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  tenant_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  loyalty_pts: number;
  created_at: string;
}

export interface TicketStatus {
  id: string;
  tenant_id: string;
  name: string;
  color: string;
  sort_order: number;
  is_default: boolean;
  is_closed: boolean;
}

export interface Ticket {
  id: string;
  tenant_id: string;
  ticket_number: string;
  customer_id: string | null;
  assigned_to: string | null;
  device_brand: string | null;
  device_model: string | null;
  device_serial: string | null;
  problem: string;
  condition_notes: string | null;
  status: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  estimated_cost: number | null;
  is_outsourced: boolean;
  outsource_vendor_id: string | null;
  expected_date: string | null;
  delivered_at: string | null;
  cloned_from: string | null;
  created_at: string;
  // joined fields
  customers?: Customer | null;
  assigned_user?: UserProfile | null;
}

export interface TicketPart {
  id: string;
  ticket_id: string;
  inventory_id: string | null;
  part_name: string;
  quantity: number;
  unit_cost: number | null;
  sale_price: number | null;
  created_at: string;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string | null;
  is_private: boolean;
  body: string;
  created_at: string;
  author?: UserProfile | null;
}

export interface TicketActivity {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  action: string;
  meta: Record<string, unknown>;
  created_at: string;
  actor?: UserProfile | null;
}

export interface InventoryItem {
  id: string;
  tenant_id: string;
  name: string;
  category: string | null;
  sku: string | null;
  barcode: string | null;
  quantity: number;
  min_quantity: number;
  cost_price: number | null;
  sale_price: number | null;
  supplier_id: string | null;
  created_at: string;
}

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  rating: number;
  lead_time_days: number | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  tenant_id: string;
  ticket_id: string | null;
  customer_id: string | null;
  invoice_number: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  status: 'draft' | 'sent' | 'partially_paid' | 'paid';
  due_date: string | null;
  pdf_path: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  method: 'cash' | 'card' | 'upi' | 'stripe' | 'bank_transfer';
  reference: string | null;
  received_by: string | null;
  created_at: string;
}
