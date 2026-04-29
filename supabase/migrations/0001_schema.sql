-- FixFlow MVP Database Schema
-- Phase 1: Foundation
-- Multi-tenant SaaS with RLS

-- =============================================
-- CORE TABLES
-- =============================================

-- Tenants / Repair Shops
CREATE TABLE IF NOT EXISTS tenants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    subdomain text UNIQUE NOT NULL,
    logo_url text,
    primary_color text DEFAULT '#0f766e',
    phone text,
    email text,
    address text,
    settings jsonb DEFAULT '{}',
    created_at timestamptz DEFAULT now()
);

-- Users (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE,
    full_name text,
    phone text,
    role text NOT NULL DEFAULT 'technician' CHECK (role IN ('owner','manager','technician','receptionist')),
    permissions jsonb DEFAULT '{}',
    avatar_url text,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now()
);

-- Customers
CREATE TABLE IF NOT EXISTS customers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    full_name text NOT NULL,
    phone text,
    email text,
    address text,
    notes text,
    loyalty_pts int DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

-- Ticket Statuses (per tenant)
CREATE TABLE IF NOT EXISTS ticket_statuses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    color text DEFAULT '#6b7280',
    sort_order int DEFAULT 0,
    is_default boolean DEFAULT false,
    is_closed boolean DEFAULT false,
    UNIQUE (tenant_id, name)
);

-- Tickets (central entity)
CREATE TABLE IF NOT EXISTS tickets (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    ticket_number text NOT NULL,
    customer_id uuid REFERENCES customers ON DELETE SET NULL,
    assigned_to uuid REFERENCES users ON DELETE SET NULL,
    device_brand text,
    device_model text,
    device_serial text,
    problem text NOT NULL,
    condition_notes text,
    status text NOT NULL DEFAULT 'Received',
    priority text DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
    estimated_cost numeric(12,2),
    is_outsourced boolean DEFAULT false,
    outsource_vendor_id uuid,
    expected_date date,
    delivered_at timestamptz,
    delivery_otp text,
    cloned_from uuid REFERENCES tickets ON DELETE SET NULL,
    created_at timestamptz DEFAULT now(),
    UNIQUE (tenant_id, ticket_number)
);

-- Ticket Parts (parts used in a ticket)
CREATE TABLE IF NOT EXISTS ticket_parts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id uuid REFERENCES tickets ON DELETE CASCADE NOT NULL,
    inventory_id uuid,
    part_name text NOT NULL,
    quantity int NOT NULL DEFAULT 1,
    unit_cost numeric(12,2),
    sale_price numeric(12,2),
    created_at timestamptz DEFAULT now()
);

-- Ticket Images
CREATE TABLE IF NOT EXISTS ticket_images (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id uuid REFERENCES tickets ON DELETE CASCADE NOT NULL,
    storage_path text NOT NULL,
    caption text,
    taken_at timestamptz DEFAULT now(),
    taken_by uuid REFERENCES users ON DELETE SET NULL
);

-- Ticket Comments
CREATE TABLE IF NOT EXISTS ticket_comments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id uuid REFERENCES tickets ON DELETE CASCADE NOT NULL,
    author_id uuid REFERENCES users ON DELETE SET NULL,
    is_private boolean DEFAULT false,
    body text NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- Ticket Activity Log
CREATE TABLE IF NOT EXISTS ticket_activity_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id uuid REFERENCES tickets ON DELETE CASCADE NOT NULL,
    actor_id uuid REFERENCES users ON DELETE SET NULL,
    action text NOT NULL,
    meta jsonb DEFAULT '{}',
    created_at timestamptz DEFAULT now()
);

-- Inventory Items
CREATE TABLE IF NOT EXISTS inventory_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    category text,
    sku text,
    barcode text,
    quantity int DEFAULT 0,
    min_quantity int DEFAULT 5,
    cost_price numeric(12,2),
    sale_price numeric(12,2),
    supplier_id uuid,
    created_at timestamptz DEFAULT now()
);

-- Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    contact_name text,
    phone text,
    email text,
    address text,
    rating int DEFAULT 5,
    lead_time_days int,
    created_at timestamptz DEFAULT now()
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    ticket_id uuid REFERENCES tickets ON DELETE SET NULL,
    customer_id uuid REFERENCES customers ON DELETE SET NULL,
    invoice_number text UNIQUE NOT NULL,
    subtotal numeric(12,2) DEFAULT 0,
    discount numeric(12,2) DEFAULT 0,
    tax numeric(12,2) DEFAULT 0,
    total numeric(12,2) DEFAULT 0,
    status text DEFAULT 'draft' CHECK (status IN ('draft','sent','partially_paid','paid')),
    due_date date,
    pdf_path text,
    created_at timestamptz DEFAULT now()
);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id uuid REFERENCES invoices ON DELETE CASCADE NOT NULL,
    amount numeric(12,2) NOT NULL,
    method text DEFAULT 'cash' CHECK (method IN ('cash','card','upi','stripe','bank_transfer')),
    reference text,
    received_by uuid REFERENCES users ON DELETE SET NULL,
    created_at timestamptz DEFAULT now()
);

-- Notifications Log
CREATE TABLE IF NOT EXISTS notifications_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE,
    channel text NOT NULL CHECK (channel IN ('sms','email','push')),
    "to" text NOT NULL,
    body text,
    template_id text,
    provider_id text,
    status text DEFAULT 'pending',
    meta jsonb DEFAULT '{}',
    created_at timestamptz DEFAULT now()
);

-- =============================================
-- ADD FOREIGN KEYS for inventory and tickets that reference suppliers
-- =============================================

ALTER TABLE inventory_items
    DROP CONSTRAINT IF EXISTS inventory_items_supplier_id_fkey,
    ADD CONSTRAINT inventory_items_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL;

ALTER TABLE tickets
    DROP CONSTRAINT IF EXISTS tickets_outsource_vendor_id_fkey,
    ADD CONSTRAINT tickets_outsource_vendor_id_fkey FOREIGN KEY (outsource_vendor_id) REFERENCES suppliers(id) ON DELETE SET NULL;

-- =============================================
-- ENABLE ROW LEVEL SECURITY
-- =============================================

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications_log ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES
-- =============================================

-- Helper function to get current user's tenant
CREATE OR REPLACE FUNCTION current_user_tenant_id()
RETURNS uuid AS $$
BEGIN
    RETURN (
        SELECT tenant_id FROM users WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check current user role
CREATE OR REPLACE FUNCTION current_user_role()
RETURNS text AS $$
BEGIN
    RETURN (
        SELECT role FROM users WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Tenants: anyone in the tenant can read their tenant; only owner can update
CREATE POLICY "tenant_staff_read" ON tenants FOR SELECT USING (
    id = current_user_tenant_id()
);
CREATE POLICY "tenant_owner_update" ON tenants FOR UPDATE USING (
    id = current_user_tenant_id() AND current_user_role() = 'owner'
);

-- Users: tenant-scoped; users can read other users in same tenant; self update
CREATE POLICY "users_tenant_read" ON users FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "users_tenant_insert" ON users FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "users_self_update" ON users FOR UPDATE USING (
    id = auth.uid() OR (tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager'))
);

-- Customers
CREATE POLICY "customers_tenant_read" ON customers FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "customers_tenant_insert" ON customers FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "customers_tenant_update" ON customers FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "customers_tenant_delete" ON customers FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- Tickets
CREATE POLICY "tickets_tenant_read" ON tickets FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "tickets_tenant_insert" ON tickets FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "tickets_tenant_update" ON tickets FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "tickets_tenant_delete" ON tickets FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- Ticket Statuses
CREATE POLICY "ticket_statuses_tenant_read" ON ticket_statuses FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "ticket_statuses_tenant_insert" ON ticket_statuses FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "ticket_statuses_tenant_update" ON ticket_statuses FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);

-- Ticket Parts
CREATE POLICY "ticket_parts_tenant_read" ON ticket_parts FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_parts.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "ticket_parts_tenant_insert" ON ticket_parts FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_parts.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "ticket_parts_tenant_delete" ON ticket_parts FOR DELETE USING (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_parts.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);

-- Ticket Images
CREATE POLICY "ticket_images_tenant_read" ON ticket_images FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_images.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "ticket_images_tenant_insert" ON ticket_images FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_images.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);

-- Ticket Comments
CREATE POLICY "ticket_comments_tenant_read" ON ticket_comments FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_comments.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "ticket_comments_tenant_insert" ON ticket_comments FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_comments.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);

-- Ticket Activity Log
CREATE POLICY "ticket_activity_tenant_read" ON ticket_activity_log FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_activity_log.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "ticket_activity_tenant_insert" ON ticket_activity_log FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM tickets t WHERE t.id = ticket_activity_log.ticket_id AND t.tenant_id = current_user_tenant_id()
    )
);

-- Inventory Items
CREATE POLICY "inventory_tenant_read" ON inventory_items FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "inventory_tenant_insert" ON inventory_items FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "inventory_tenant_update" ON inventory_items FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "inventory_tenant_delete" ON inventory_items FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- Suppliers
CREATE POLICY "suppliers_tenant_read" ON suppliers FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "suppliers_tenant_insert" ON suppliers FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "suppliers_tenant_update" ON suppliers FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);

-- Invoices
CREATE POLICY "invoices_tenant_read" ON invoices FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "invoices_tenant_insert" ON invoices FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "invoices_tenant_update" ON invoices FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);

-- Payments
CREATE POLICY "payments_tenant_read" ON payments FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM invoices i WHERE i.id = payments.invoice_id AND i.tenant_id = current_user_tenant_id()
    )
);
CREATE POLICY "payments_tenant_insert" ON payments FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM invoices i WHERE i.id = payments.invoice_id AND i.tenant_id = current_user_tenant_id()
    )
);

-- Notifications Log
CREATE POLICY "notifications_tenant_read" ON notifications_log FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);

-- =============================================
-- FUNCTIONS & TRIGGERS
-- =============================================

-- Auto-generate ticket number
CREATE OR REPLACE FUNCTION generate_ticket_number()
RETURNS TRIGGER AS $$
DECLARE
    next_num int;
    prefix text := 'TKT-';
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(ticket_number FROM '[0-9]+') AS int)), 0) + 1
    INTO next_num
    FROM tickets
    WHERE tenant_id = NEW.tenant_id;

    NEW.ticket_number := prefix || LPAD(next_num::text, 5, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_ticket_number ON tickets;
CREATE TRIGGER trigger_generate_ticket_number
    BEFORE INSERT ON tickets
    FOR EACH ROW
    WHEN (NEW.ticket_number IS NULL)
    EXECUTE FUNCTION generate_ticket_number();

-- Log ticket activity on status change
CREATE OR REPLACE FUNCTION log_ticket_activity()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO ticket_activity_log (ticket_id, actor_id, action, meta, created_at)
        VALUES (NEW.id, auth.uid(), 'status_changed', jsonb_build_object('before', OLD.status, 'after', NEW.status), now());
    ELSIF TG_OP = 'UPDATE' AND OLD.assigned_to IS DISTINCT FROM NEW.assigned_to THEN
        INSERT INTO ticket_activity_log (ticket_id, actor_id, action, meta, created_at)
        VALUES (NEW.id, auth.uid(), 'assigned', jsonb_build_object('before', OLD.assigned_to, 'after', NEW.assigned_to), now());
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO ticket_activity_log (ticket_id, actor_id, action, meta, created_at)
        VALUES (NEW.id, auth.uid(), 'created', '{}'::jsonb, now());
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_log_ticket_activity ON tickets;
CREATE TRIGGER trigger_log_ticket_activity
    AFTER INSERT OR UPDATE ON tickets
    FOR EACH ROW
    EXECUTE FUNCTION log_ticket_activity();

-- Update customer loyalty points when ticket closed
CREATE OR REPLACE FUNCTION award_loyalty_on_close()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'Delivered' AND OLD.status <> 'Delivered' THEN
        UPDATE customers SET loyalty_pts = loyalty_pts + 10 WHERE id = NEW.customer_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_award_loyalty_on_close ON tickets;
CREATE TRIGGER trigger_award_loyalty_on_close
    AFTER UPDATE ON tickets
    FOR EACH ROW
    WHEN (NEW.status = 'Delivered')
    EXECUTE FUNCTION award_loyalty_on_close();

-- =============================================
-- EXPOSE TABLES TO DATA API
-- =============================================

GRANT ALL ON tenants TO anon, authenticated;
GRANT ALL ON users TO anon, authenticated;
GRANT ALL ON customers TO anon, authenticated;
GRANT ALL ON tickets TO anon, authenticated;
GRANT ALL ON ticket_statuses TO anon, authenticated;
GRANT ALL ON ticket_parts TO anon, authenticated;
GRANT ALL ON ticket_images TO anon, authenticated;
GRANT ALL ON ticket_comments TO anon, authenticated;
GRANT ALL ON ticket_activity_log TO anon, authenticated;
GRANT ALL ON inventory_items TO anon, authenticated;
GRANT ALL ON suppliers TO anon, authenticated;
GRANT ALL ON invoices TO anon, authenticated;
GRANT ALL ON payments TO anon, authenticated;
GRANT ALL ON notifications_log TO anon, authenticated;

-- Allow function execution
GRANT EXECUTE ON FUNCTION current_user_tenant_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION current_user_role() TO anon, authenticated;
