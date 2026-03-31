const db = require('../config/db');

// Create Affiliate with auto-generated coupon code
const createAffiliate = async (storeId, affiliateData) => {
  const { name, discount_value, commission_rate, phone_number } = affiliateData;
  const basePrefix = name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'AFF';
  
  let couponCode;
  while (true) {
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    couponCode = `${basePrefix}-${suffix}`;
    
    // Check uniqueness within the store
    const { rows } = await db.query(
      'SELECT id FROM affiliates WHERE store_id = $1 AND coupon_code = $2',
      [storeId, couponCode]
    );
    
    if (rows.length === 0) break;
  }

  const query = `
    INSERT INTO affiliates (store_id, name, coupon_code, discount_type, discount_value, commission_rate, phone_number)
    VALUES ($1, $2, $3, 'percentage', $4, $5, $6)
    RETURNING *;
  `;
  const values = [storeId, name, couponCode, discount_value || null, commission_rate || 0, phone_number || null];
  
  const result = await db.query(query, values);
  return result.rows[0];
};

// Get all affiliates for a store
const getAffiliatesByStoreId = async (storeId) => {
  const query = `
    SELECT * FROM affiliates 
    WHERE store_id = $1 AND deleted = FALSE 
    ORDER BY created_at DESC;
  `;
  const result = await db.query(query, [storeId]);
  return result.rows;
};

// Get single affiliate by ID
const getAffiliateById = async (storeId, affiliateId) => {
  const query = `
    SELECT * FROM affiliates 
    WHERE id = $1 AND store_id = $2 AND deleted = FALSE;
  `;
  const result = await db.query(query, [affiliateId, storeId]);
  return result.rows[0];
};

// Update affiliate
const updateAffiliate = async (storeId, affiliateId, updates) => {
  const { name, discount_value, commission_rate, is_active, phone_number } = updates;
  const query = `
    UPDATE affiliates 
    SET name = COALESCE($1, name), 
        discount_value = COALESCE($2, discount_value), 
        commission_rate = COALESCE($3, commission_rate), 
        is_active = COALESCE($4, is_active), 
        phone_number = COALESCE($5, phone_number),
        updated_at = NOW()
    WHERE id = $6 AND store_id = $7 AND deleted = FALSE
    RETURNING *;
  `;
  
  const values = [
    name, 
    discount_value !== undefined ? discount_value : null, 
    commission_rate !== undefined ? commission_rate : null, 
    is_active !== undefined ? is_active : null, 
    phone_number !== undefined ? phone_number : null,
    affiliateId, 
    storeId
  ];
  const result = await db.query(query, values);
  return result.rows[0];
};

// Soft delete affiliate
const deleteAffiliate = async (storeId, affiliateId) => {
  const query = `
    UPDATE affiliates 
    SET deleted = TRUE, updated_at = NOW() 
    WHERE id = $1 AND store_id = $2
    RETURNING *;
  `;
  const result = await db.query(query, [affiliateId, storeId]);
  return result.rows[0];
};

// Get aggregate dashboard stats
const getAffiliateDashboardStats = async (storeId) => {
  const query = `
    SELECT
      (SELECT COUNT(*) FROM affiliates WHERE store_id = $1 AND deleted = FALSE) AS total_affiliates,
      COUNT(DISTINCT o.id)                                                      AS total_affiliate_orders,
      COALESCE(SUM(o.total_price), 0)                                           AS total_affiliate_revenue,
      COALESCE((
        SELECT SUM(
          CASE 
            WHEN p.commission_type = 'fixed' THEN oi.quantity * p.commission_rate
            ELSE oi.price * oi.quantity * p.commission_rate / 100
          END
        )
        FROM orders o2
        JOIN order_items oi ON oi.order_id = o2.id
        JOIN products p ON p.id = oi.product_id
        WHERE o2.affiliate_id IS NOT NULL
          AND o2.store_id = $1
          AND o2.status = 'delivered'
          AND p.commission_rate IS NOT NULL
      ), 0)                                                                     AS total_commission_earned,
      COALESCE((SELECT SUM(amount) FROM affiliate_payouts WHERE store_id = $1), 0) AS total_paid
    FROM orders o
    WHERE o.store_id = $1 AND o.affiliate_id IS NOT NULL AND o.status = 'delivered';
  `;
  const result = await db.query(query, [storeId]);
  
  const stats = result.rows[0];
  return {
    total_affiliates: parseInt(stats.total_affiliates, 10),
    total_affiliate_orders: parseInt(stats.total_affiliate_orders, 10),
    total_affiliate_revenue: parseFloat(stats.total_affiliate_revenue),
    total_commission_earned: parseFloat(stats.total_commission_earned),
    total_paid: parseFloat(stats.total_paid),
    total_commission_owed: parseFloat(stats.total_commission_earned) - parseFloat(stats.total_paid)
  };
};

// Get all affiliates with their individual stats
const getAffiliatesWithStats = async (storeId) => {
  const query = `
    SELECT
      a.id, a.name, a.phone_number, a.coupon_code, a.is_active, a.created_at,
      COALESCE((SELECT COUNT(*) FROM orders WHERE affiliate_id = a.id AND status = 'delivered'), 0) AS total_orders,
      COALESCE((SELECT SUM(total_price) FROM orders WHERE affiliate_id = a.id AND status = 'delivered'), 0) AS total_revenue,
      COALESCE((
        SELECT SUM(
          CASE 
            WHEN p.commission_type = 'fixed' THEN oi.quantity * p.commission_rate
            ELSE oi.price * oi.quantity * p.commission_rate / 100
          END
        )
        FROM orders o2
        JOIN order_items oi ON oi.order_id = o2.id
        JOIN products p ON p.id = oi.product_id
        WHERE o2.affiliate_id = a.id
          AND o2.status = 'delivered'
          AND p.commission_rate IS NOT NULL
      ), 0)                                                             AS commission_earned,
      COALESCE((SELECT SUM(amount) FROM affiliate_payouts WHERE affiliate_id = a.id), 0) AS commission_paid,
      (
        COALESCE((
          SELECT SUM(
            CASE 
              WHEN p.commission_type = 'fixed' THEN oi.quantity * p.commission_rate
              ELSE oi.price * oi.quantity * p.commission_rate / 100
            END
          )
          FROM orders o2
          JOIN order_items oi ON oi.order_id = o2.id
          JOIN products p ON p.id = oi.product_id
          WHERE o2.affiliate_id = a.id
            AND o2.status = 'delivered'
            AND p.commission_rate IS NOT NULL
        ), 0) - COALESCE((SELECT SUM(amount) FROM affiliate_payouts WHERE affiliate_id = a.id), 0)
      )                                                                 AS commission_owed
    FROM affiliates a
    WHERE a.store_id = $1 AND a.deleted = FALSE
    ORDER BY a.created_at DESC;
  `;
  const result = await db.query(query, [storeId]);
  
  return result.rows.map(row => ({
    ...row,
    total_orders: parseInt(row.total_orders, 10),
    total_revenue: parseFloat(row.total_revenue),
    commission_earned: parseFloat(row.commission_earned),
    commission_paid: parseFloat(row.commission_paid),
    commission_owed: parseFloat(row.commission_owed)
  }));
};

// Get single affiliate with stats
const getAffiliateStatsById = async (storeId, affiliateId) => {
  const query = `
    SELECT
      a.id, a.name, a.phone_number, a.coupon_code, a.is_active, a.created_at,
      COUNT(DISTINCT o.id)                                              AS total_orders,
      COALESCE(SUM(o.total_price), 0)                                   AS total_revenue,
      COALESCE((
        SELECT SUM(
          CASE 
            WHEN p.commission_type = 'fixed' THEN oi.quantity * p.commission_rate
            ELSE oi.price * oi.quantity * p.commission_rate / 100
          END
        )
        FROM orders o2
        JOIN order_items oi ON oi.order_id = o2.id
        JOIN products p ON p.id = oi.product_id
        WHERE o2.affiliate_id = $1
          AND o2.status = 'delivered'
          AND p.commission_rate IS NOT NULL
      ), 0)                                                             AS commission_earned,
      COALESCE((SELECT SUM(amount) FROM affiliate_payouts WHERE affiliate_id = $1), 0) AS commission_paid,
      COALESCE((
        SELECT SUM(
          CASE 
            WHEN p.commission_type = 'fixed' THEN oi.quantity * p.commission_rate
            ELSE oi.price * oi.quantity * p.commission_rate / 100
          END
        )
        FROM orders o2
        JOIN order_items oi ON oi.order_id = o2.id
        JOIN products p ON p.id = oi.product_id
        WHERE o2.affiliate_id = $1
          AND o2.status = 'delivered'
          AND p.commission_rate IS NOT NULL
      ), 0) - COALESCE((SELECT SUM(amount) FROM affiliate_payouts WHERE affiliate_id = $1), 0) AS commission_owed
    FROM affiliates a
    LEFT JOIN orders o ON o.affiliate_id = a.id AND o.status = 'delivered'
    WHERE a.id = $1 AND a.store_id = $2 AND a.deleted = FALSE
    GROUP BY a.id;
  `;
  const result = await db.query(query, [affiliateId, storeId]);
  
  if (result.rows.length === 0) return null;
  
  const row = result.rows[0];
  return {
    ...row,
    total_orders: parseInt(row.total_orders, 10),
    total_revenue: parseFloat(row.total_revenue),
    commission_earned: parseFloat(row.commission_earned),
    commission_paid: parseFloat(row.commission_paid),
    commission_owed: parseFloat(row.commission_owed)
  };
};

// Record a payout
const createPayout = async (storeId, affiliateId, amount, notes) => {
  const query = `
    INSERT INTO affiliate_payouts (store_id, affiliate_id, amount, notes)
    VALUES ($1, $2, $3, $4)
    RETURNING *;
  `;
  const result = await db.query(query, [storeId, affiliateId, amount, notes || null]);
  return result.rows[0];
};

// Get payout history for an affiliate
const getPayoutsByAffiliateId = async (storeId, affiliateId) => {
  const query = `
    SELECT * FROM affiliate_payouts 
    WHERE store_id = $1 AND affiliate_id = $2 
    ORDER BY paid_at DESC;
  `;
  const result = await db.query(query, [storeId, affiliateId]);
  return result.rows;
};

// Lookup affiliate by coupon code for checkout
const getAffiliateByCouponCode = async (storeId, couponCode) => {
  const query = `
    SELECT * FROM affiliates 
    WHERE store_id = $1 AND coupon_code = $2 AND is_active = TRUE AND deleted = FALSE;
  `;
  const result = await db.query(query, [storeId, couponCode]);
  return result.rows[0];
};

module.exports = {
  createAffiliate,
  getAffiliatesByStoreId,
  getAffiliateById,
  updateAffiliate,
  deleteAffiliate,
  getAffiliateDashboardStats,
  getAffiliatesWithStats,
  getAffiliateStatsById,
  createPayout,
  getPayoutsByAffiliateId,
  getAffiliateByCouponCode
};
