const {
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
} = require('../models/affiliateModel');
const { findStoreByUserId, getStoreBySlug } = require('../models/storeModel');

// Helper to get store
const getStore = async (userId) => {
  const storeResult = await findStoreByUserId(userId);
  if (!storeResult.rows || storeResult.rows.length === 0) {
    throw new Error('Store not found');
  }
  return storeResult.rows[0];
};

exports.create = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    const newAffiliate = await createAffiliate(store.id, req.body);
    res.status(201).json({ message: 'Affiliate created', affiliate: newAffiliate });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Create affiliate error:', err);
    res.status(500).json({ error: 'Failed to create affiliate' });
  }
};

exports.getAll = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    const withStats = req.query.stats === 'true';

    let affiliates;
    if (withStats) {
      affiliates = await getAffiliatesWithStats(store.id);
    } else {
      affiliates = await getAffiliatesByStoreId(store.id);
    }

    res.json({ affiliates, count: affiliates.length });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Get affiliates error:', err);
    res.status(500).json({ error: 'Failed to fetch affiliates' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    const withStats = req.query.stats === 'true';

    let affiliate;
    if (withStats) {
      affiliate = await getAffiliateStatsById(store.id, req.params.id);
    } else {
      affiliate = await getAffiliateById(store.id, req.params.id);
    }

    if (!affiliate) return res.status(404).json({ error: 'Affiliate not found' });
    res.json({ affiliate });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Get affiliate error:', err);
    res.status(500).json({ error: 'Failed to fetch affiliate' });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    const stats = await getAffiliateDashboardStats(store.id);
    res.json({ stats });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Get dashboard stats error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
};

exports.update = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    const updated = await updateAffiliate(store.id, req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Affiliate not found' });
    res.json({ message: 'Affiliate updated', affiliate: updated });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Update affiliate error:', err);
    res.status(500).json({ error: 'Failed to update affiliate' });
  }
};

exports.remove = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    const deleted = await deleteAffiliate(store.id, req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Affiliate not found' });
    res.json({ message: 'Affiliate deleted' });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Delete affiliate error:', err);
    res.status(500).json({ error: 'Failed to delete affiliate' });
  }
};

exports.recordPayout = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    const affiliate = await getAffiliateById(store.id, req.params.id);
    if (!affiliate) return res.status(404).json({ error: 'Affiliate not found' });

    const { amount, notes } = req.body;

    // Guard: payout must not exceed commission owed
    const stats = await getAffiliateStatsById(store.id, req.params.id);
    const commissionOwed = stats ? parseFloat(stats.commission_owed) : 0;
    if (parseFloat(amount) > commissionOwed) {
      return res.status(400).json({
        error: `Payout amount ($${parseFloat(amount).toFixed(2)}) exceeds commission owed ($${commissionOwed.toFixed(2)})`
      });
    }

    const payout = await createPayout(store.id, req.params.id, amount, notes);
    res.status(201).json({ message: 'Payout recorded', payout });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Record payout error:', err);
    res.status(500).json({ error: 'Failed to record payout' });
  }
};

exports.getAffiliatePayouts = async (req, res) => {
  try {
    const store = await getStore(req.user.id);
    // Optional: verify affiliate exists first, but the query itself is scoped to store_id and affiliate_id
    const payouts = await getPayoutsByAffiliateId(store.id, req.params.id);
    res.json({ payouts });
  } catch (err) {
    if (err.message === 'Store not found') return res.status(404).json({ error: err.message });
    console.error('Get payouts error:', err);
    res.status(500).json({ error: 'Failed to fetch payouts' });
  }
};

// Public endpoint for checkout validation
exports.validateCoupon = async (req, res) => {
  try {
    const { store_slug, coupon_code } = req.body;

    if (!store_slug || !coupon_code) {
      return res.status(400).json({ valid: false, message: 'Store slug and coupon code are required' });
    }

    const storeResult = await getStoreBySlug(store_slug);
    if (!storeResult.rows || storeResult.rows.length === 0) {
      return res.status(404).json({ valid: false, message: 'Store not found' });
    }

    const store = storeResult.rows[0];
    const affiliate = await getAffiliateByCouponCode(store.id, coupon_code);

    if (!affiliate) {
      return res.status(404).json({ valid: false, message: 'Invalid or inactive coupon code' });
    }

    res.json({
      valid: true,
      affiliate_id: affiliate.id,
      discount_type: affiliate.discount_type,
      discount_value: affiliate.discount_value !== null ? parseFloat(affiliate.discount_value) : null
    });
  } catch (err) {
    console.error('Validate coupon error:', err);
    res.status(500).json({ valid: false, error: 'Failed to validate coupon' });
  }
};
