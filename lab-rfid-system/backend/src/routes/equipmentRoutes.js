const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
  listEquipment,
  getEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  setMaintenance
} = require('../controllers/equipmentController');

router.get('/', requireAuth(), listEquipment);
router.get('/:id', requireAuth(), getEquipment);
router.post('/', requireAuth(['admin']), createEquipment);
router.put('/:id', requireAuth(['admin']), updateEquipment);
router.delete('/:id', requireAuth(['admin']), deleteEquipment);
router.patch('/:id/maintenance', requireAuth(['admin']), setMaintenance);

module.exports = router;
