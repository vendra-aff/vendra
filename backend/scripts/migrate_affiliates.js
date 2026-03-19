const pool = require('../config/db');

const migrate = async () => {
  try {
    await pool.query(`
      -- Drop old tables first (cascade to handle foreign key dependencies)
      DROP TABLE IF EXISTS affiliate_payouts CASCADE;
      DROP TABLE IF EXISTS affiliates CASCADE;

      -- Recreate affiliates with correct schema
      CREATE TABLE affiliates (
        id              SERIAL PRIMARY KEY,
        store_id        INTEGER      NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        name            VARCHAR(255) NOT NULL,
        coupon_code     VARCHAR(50)  NOT NULL,
        discount_type   VARCHAR(20)  DEFAULT 'percentage',
        discount_value  NUMERIC(10,2) DEFAULT NULL,
        commission_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
        is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
        deleted         BOOLEAN      NOT NULL DEFAULT FALSE,
        created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_affiliate_coupon_per_store UNIQUE (store_id, coupon_code)
      );

      -- Recreate affiliate_payouts
      CREATE TABLE affiliate_payouts (
        id           SERIAL PRIMARY KEY,
        affiliate_id INTEGER      NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
        store_id     INTEGER      NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        amount       NUMERIC(10,2) NOT NULL,
        notes        TEXT,
        paid_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      );

      -- Add affiliate_id to orders if it doesn't exist
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 
          FROM information_schema.columns 
          WHERE table_name='orders' AND column_name='affiliate_id'
        ) THEN
          ALTER TABLE orders ADD COLUMN affiliate_id INTEGER REFERENCES affiliates(id) ON DELETE SET NULL;
        END IF;
      END$$;
    `);
    console.log('✅ Affiliate tables dropped and recreated successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  }
};

migrate();
