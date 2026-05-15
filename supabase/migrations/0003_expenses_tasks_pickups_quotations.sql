-- FixFlow Phase 3: Expenses, Tasks, Pickup Jobs, Work Schedules, Reviews, Quotations
-- Plus ticket fields for data recovery, outsource challan, customer portal
-- Migration 0003

-- =============================================
-- TICKET FIELD ADDITIONS
-- =============================================

ALTER TABLE tickets
    ADD COLUMN IF NOT EXISTS ticket_type text DEFAULT 'repair' CHECK (ticket_type IN ('repair','data_recovery','outsourced','pickup')),
    ADD COLUMN IF NOT EXISTS challan_path text,
    ADD COLUMN IF NOT EXISTS storage_device_type text,
    ADD COLUMN IF NOT EXISTS storage_capacity_gb int,
    ADD COLUMN IF NOT EXISTS failure_mode text,
    ADD COLUMN IF NOT EXISTS recovery_success_pct int,
    ADD COLUMN IF NOT EXISTS recovered_data_path text,
    ADD COLUMN IF NOT EXISTS customer_portal_token text UNIQUE,
    ADD COLUMN IF NOT EXISTS signature_path text;

-- =============================================
-- EXPENSES
-- =============================================

CREATE TABLE IF NOT EXISTS expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    category text NOT NULL DEFAULT 'other' CHECK (category IN ('rent','utilities','supplies','salary','marketing','travel','equipment','software','other')),
    description text,
    amount numeric(12,2) NOT NULL DEFAULT 0,
    expense_date date NOT NULL DEFAULT CURRENT_DATE,
    receipt_path text,
    purchase_order_id uuid REFERENCES purchase_orders ON DELETE SET NULL,
    paid_by uuid REFERENCES users ON DELETE SET NULL,
    approved_by uuid REFERENCES users ON DELETE SET NULL,
    is_approved boolean DEFAULT false,
    notes text,
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_expenses_tenant_date ON expenses (tenant_id, expense_date DESC);

-- =============================================
-- TASKS (general-purpose internal task manager)
-- =============================================

CREATE TABLE IF NOT EXISTS tasks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    description text,
    assigned_to uuid REFERENCES users ON DELETE SET NULL,
    created_by uuid REFERENCES users ON DELETE SET NULL,
    due_date timestamptz,
    priority text DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
    status text DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done','cancelled')),
    related_ticket_id uuid REFERENCES tickets ON DELETE SET NULL,
    related_lead_id uuid REFERENCES leads ON DELETE SET NULL,
    completed_at timestamptz,
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tasks_tenant_status ON tasks (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks (assigned_to);

-- =============================================
-- WORK SCHEDULES (technician calendar)
-- =============================================

CREATE TABLE IF NOT EXISTS work_schedules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES users ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    description text,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    related_ticket_id uuid REFERENCES tickets ON DELETE SET NULL,
    event_type text DEFAULT 'work' CHECK (event_type IN ('work','repair','pickup','delivery','meeting','break','off')),
    color text DEFAULT '#0f766e',
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_work_schedules_user_date ON work_schedules (user_id, starts_at);

-- =============================================
-- PICKUP / DROP JOBS
-- =============================================

CREATE TABLE IF NOT EXISTS pickup_jobs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    job_number text NOT NULL,
    job_type text NOT NULL DEFAULT 'pickup' CHECK (job_type IN ('pickup','delivery','both')),
    customer_id uuid REFERENCES customers ON DELETE SET NULL,
    ticket_id uuid REFERENCES tickets ON DELETE SET NULL,
    address text NOT NULL,
    contact_phone text,
    scheduled_at timestamptz,
    assigned_agent_id uuid REFERENCES users ON DELETE SET NULL,
    status text DEFAULT 'requested' CHECK (status IN ('requested','assigned','en_route','picked_up','delivered','cancelled')),
    pickup_otp text,
    delivery_otp text,
    pickup_signature_path text,
    delivery_signature_path text,
    notes text,
    completed_at timestamptz,
    created_at timestamptz DEFAULT now(),
    UNIQUE (tenant_id, job_number)
);

CREATE INDEX IF NOT EXISTS idx_pickup_jobs_status ON pickup_jobs (tenant_id, status);

-- =============================================
-- REVIEWS
-- =============================================

CREATE TABLE IF NOT EXISTS reviews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    ticket_id uuid REFERENCES tickets ON DELETE CASCADE,
    customer_id uuid REFERENCES customers ON DELETE SET NULL,
    rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment text,
    submitted_via text DEFAULT 'portal' CHECK (submitted_via IN ('portal','sms','email','manual')),
    public_token text UNIQUE,
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_tenant ON reviews (tenant_id, created_at DESC);

-- =============================================
-- QUOTATIONS (separate from invoices; supports public approve/reject)
-- =============================================

CREATE TABLE IF NOT EXISTS quotations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    quotation_number text NOT NULL,
    ticket_id uuid REFERENCES tickets ON DELETE SET NULL,
    customer_id uuid REFERENCES customers ON DELETE SET NULL,
    subtotal numeric(12,2) DEFAULT 0,
    discount numeric(12,2) DEFAULT 0,
    tax numeric(12,2) DEFAULT 0,
    total numeric(12,2) DEFAULT 0,
    status text DEFAULT 'draft' CHECK (status IN ('draft','sent','approved','rejected','expired')),
    public_token text UNIQUE,
    expires_at timestamptz,
    approved_at timestamptz,
    rejected_at timestamptz,
    response_note text,
    notes text,
    created_at timestamptz DEFAULT now(),
    UNIQUE (tenant_id, quotation_number)
);

CREATE TABLE IF NOT EXISTS quotation_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    quotation_id uuid REFERENCES quotations ON DELETE CASCADE NOT NULL,
    description text NOT NULL,
    quantity numeric(12,2) NOT NULL DEFAULT 1,
    unit_price numeric(12,2) DEFAULT 0,
    total numeric(12,2) DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quotations_token ON quotations (public_token);

-- =============================================
-- INVOICE ITEMS (line items table for invoices)
-- =============================================

CREATE TABLE IF NOT EXISTS invoice_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id uuid REFERENCES invoices ON DELETE CASCADE NOT NULL,
    description text NOT NULL,
    quantity numeric(12,2) NOT NULL DEFAULT 1,
    unit_price numeric(12,2) DEFAULT 0,
    total numeric(12,2) DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

-- =============================================
-- INVENTORY ADJUSTMENTS (audit trail)
-- =============================================

CREATE TABLE IF NOT EXISTS inventory_adjustments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid REFERENCES tenants ON DELETE CASCADE NOT NULL,
    inventory_id uuid REFERENCES inventory_items ON DELETE CASCADE NOT NULL,
    delta int NOT NULL,
    reason text NOT NULL CHECK (reason IN ('theft','damage','return','stocktake','correction','other')),
    notes text,
    adjusted_by uuid REFERENCES users ON DELETE SET NULL,
    created_at timestamptz DEFAULT now()
);

-- =============================================
-- ENABLE RLS
-- =============================================

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE pickup_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_adjustments ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES
-- =============================================

-- Expenses
CREATE POLICY "expenses_tenant_read" ON expenses FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "expenses_tenant_insert" ON expenses FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "expenses_tenant_update" ON expenses FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "expenses_tenant_delete" ON expenses FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- Tasks
CREATE POLICY "tasks_tenant_read" ON tasks FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "tasks_tenant_insert" ON tasks FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "tasks_tenant_update" ON tasks FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "tasks_tenant_delete" ON tasks FOR DELETE USING (
    tenant_id = current_user_tenant_id()
);

-- Work Schedules
CREATE POLICY "work_schedules_tenant_read" ON work_schedules FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "work_schedules_tenant_insert" ON work_schedules FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "work_schedules_tenant_update" ON work_schedules FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "work_schedules_tenant_delete" ON work_schedules FOR DELETE USING (
    tenant_id = current_user_tenant_id()
);

-- Pickup Jobs
CREATE POLICY "pickup_jobs_tenant_read" ON pickup_jobs FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "pickup_jobs_tenant_insert" ON pickup_jobs FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "pickup_jobs_tenant_update" ON pickup_jobs FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "pickup_jobs_tenant_delete" ON pickup_jobs FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- Reviews
CREATE POLICY "reviews_tenant_read" ON reviews FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "reviews_tenant_insert" ON reviews FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);

-- Quotations
CREATE POLICY "quotations_tenant_read" ON quotations FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "quotations_tenant_insert" ON quotations FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "quotations_tenant_update" ON quotations FOR UPDATE USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "quotations_tenant_delete" ON quotations FOR DELETE USING (
    tenant_id = current_user_tenant_id() AND current_user_role() IN ('owner','manager')
);

-- Quotation Items
CREATE POLICY "quotation_items_tenant_read" ON quotation_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM quotations q WHERE q.id = quotation_items.quotation_id AND q.tenant_id = current_user_tenant_id())
);
CREATE POLICY "quotation_items_tenant_insert" ON quotation_items FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM quotations q WHERE q.id = quotation_items.quotation_id AND q.tenant_id = current_user_tenant_id())
);
CREATE POLICY "quotation_items_tenant_update" ON quotation_items FOR UPDATE USING (
    EXISTS (SELECT 1 FROM quotations q WHERE q.id = quotation_items.quotation_id AND q.tenant_id = current_user_tenant_id())
);
CREATE POLICY "quotation_items_tenant_delete" ON quotation_items FOR DELETE USING (
    EXISTS (SELECT 1 FROM quotations q WHERE q.id = quotation_items.quotation_id AND q.tenant_id = current_user_tenant_id())
);

-- Invoice Items
CREATE POLICY "invoice_items_tenant_read" ON invoice_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM invoices i WHERE i.id = invoice_items.invoice_id AND i.tenant_id = current_user_tenant_id())
);
CREATE POLICY "invoice_items_tenant_insert" ON invoice_items FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM invoices i WHERE i.id = invoice_items.invoice_id AND i.tenant_id = current_user_tenant_id())
);
CREATE POLICY "invoice_items_tenant_update" ON invoice_items FOR UPDATE USING (
    EXISTS (SELECT 1 FROM invoices i WHERE i.id = invoice_items.invoice_id AND i.tenant_id = current_user_tenant_id())
);
CREATE POLICY "invoice_items_tenant_delete" ON invoice_items FOR DELETE USING (
    EXISTS (SELECT 1 FROM invoices i WHERE i.id = invoice_items.invoice_id AND i.tenant_id = current_user_tenant_id())
);

-- Inventory Adjustments
CREATE POLICY "inventory_adjustments_tenant_read" ON inventory_adjustments FOR SELECT USING (
    tenant_id = current_user_tenant_id()
);
CREATE POLICY "inventory_adjustments_tenant_insert" ON inventory_adjustments FOR INSERT WITH CHECK (
    tenant_id = current_user_tenant_id()
);

-- =============================================
-- AUTO-NUMBER TRIGGERS
-- =============================================

-- Pickup job number
CREATE OR REPLACE FUNCTION generate_pickup_job_number()
RETURNS TRIGGER AS $$
DECLARE
    next_num int;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(job_number FROM '[0-9]+') AS int)), 0) + 1
    INTO next_num
    FROM pickup_jobs
    WHERE tenant_id = NEW.tenant_id;

    NEW.job_number := 'PKP-' || LPAD(next_num::text, 5, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_pickup_job_number ON pickup_jobs;
CREATE TRIGGER trigger_generate_pickup_job_number
    BEFORE INSERT ON pickup_jobs
    FOR EACH ROW
    WHEN (NEW.job_number IS NULL)
    EXECUTE FUNCTION generate_pickup_job_number();

-- Quotation number
CREATE OR REPLACE FUNCTION generate_quotation_number()
RETURNS TRIGGER AS $$
DECLARE
    next_num int;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(quotation_number FROM '[0-9]+') AS int)), 0) + 1
    INTO next_num
    FROM quotations
    WHERE tenant_id = NEW.tenant_id;

    NEW.quotation_number := 'QT-' || LPAD(next_num::text, 5, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_quotation_number ON quotations;
CREATE TRIGGER trigger_generate_quotation_number
    BEFORE INSERT ON quotations
    FOR EACH ROW
    WHEN (NEW.quotation_number IS NULL)
    EXECUTE FUNCTION generate_quotation_number();

-- Customer portal token auto-generate on ticket insert
CREATE OR REPLACE FUNCTION generate_customer_portal_token()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.customer_portal_token IS NULL THEN
        NEW.customer_portal_token := encode(gen_random_bytes(18), 'hex');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_customer_portal_token ON tickets;
CREATE TRIGGER trigger_generate_customer_portal_token
    BEFORE INSERT ON tickets
    FOR EACH ROW
    EXECUTE FUNCTION generate_customer_portal_token();

-- Quotation/Review public_token auto-generate
CREATE OR REPLACE FUNCTION generate_public_token()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.public_token IS NULL THEN
        NEW.public_token := encode(gen_random_bytes(18), 'hex');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_quotation_token ON quotations;
CREATE TRIGGER trigger_generate_quotation_token
    BEFORE INSERT ON quotations
    FOR EACH ROW
    EXECUTE FUNCTION generate_public_token();

DROP TRIGGER IF EXISTS trigger_generate_review_token ON reviews;
CREATE TRIGGER trigger_generate_review_token
    BEFORE INSERT ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION generate_public_token();

-- Apply inventory adjustment delta on insert
CREATE OR REPLACE FUNCTION apply_inventory_adjustment()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE inventory_items
       SET quantity = quantity + NEW.delta
     WHERE id = NEW.inventory_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_apply_inventory_adjustment ON inventory_adjustments;
CREATE TRIGGER trigger_apply_inventory_adjustment
    AFTER INSERT ON inventory_adjustments
    FOR EACH ROW
    EXECUTE FUNCTION apply_inventory_adjustment();

-- Auto-mark task completed_at
CREATE OR REPLACE FUNCTION set_task_completed_at()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'done' AND OLD.status <> 'done' THEN
        NEW.completed_at := now();
    ELSIF NEW.status <> 'done' AND OLD.status = 'done' THEN
        NEW.completed_at := NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_task_completed_at ON tasks;
CREATE TRIGGER trigger_set_task_completed_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION set_task_completed_at();

-- =============================================
-- BACKFILL: customer_portal_token on existing tickets
-- =============================================

UPDATE tickets
   SET customer_portal_token = encode(gen_random_bytes(18), 'hex')
 WHERE customer_portal_token IS NULL;

-- =============================================
-- GRANTS
-- =============================================

GRANT ALL ON expenses TO anon, authenticated;
GRANT ALL ON tasks TO anon, authenticated;
GRANT ALL ON work_schedules TO anon, authenticated;
GRANT ALL ON pickup_jobs TO anon, authenticated;
GRANT ALL ON reviews TO anon, authenticated;
GRANT ALL ON quotations TO anon, authenticated;
GRANT ALL ON quotation_items TO anon, authenticated;
GRANT ALL ON invoice_items TO anon, authenticated;
GRANT ALL ON inventory_adjustments TO anon, authenticated;
