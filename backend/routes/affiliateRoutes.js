const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authMiddleware');
const checkSubscription = require('../middleware/checkSubscription');
const validateRequest = require('../middleware/validateRequest');
const { createAffiliateValidator, updateAffiliateValidator, createPayoutValidator } = require('../middleware/validators');
const {
    create, getAll, getOne, update, remove, getDashboardStats,
    recordPayout, getAffiliatePayouts, validateCoupon
} = require('../controllers/affiliateController');

// Public endpoint (no auth required)
router.post('/validate', validateCoupon);

router.use(authenticate);
router.use(checkSubscription);

router.post('/', createAffiliateValidator, validateRequest, create);
router.get('/', getAll);
router.get('/dashboard', getDashboardStats); // Must be above /:id
router.get('/:id', getOne);
router.put('/:id', updateAffiliateValidator, validateRequest, update);
router.delete('/:id', remove);

// Payouts
router.post('/:id/payouts', createPayoutValidator, validateRequest, recordPayout);
router.get('/:id/payouts', getAffiliatePayouts);

module.exports = router;
