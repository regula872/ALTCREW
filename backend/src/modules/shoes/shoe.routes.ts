import { Router } from 'express';
import { ShoeController } from './shoe.controller';
import { ShoeValidator } from './shoe.validator';
import { requireAuth } from '../../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', ShoeController.getShoes);
router.post('/', ShoeValidator.validateAddShoe, ShoeController.addShoe);
router.put('/:id/current', ShoeController.setCurrentShoe);
router.patch('/:id', ShoeController.updateShoe);
router.patch('/:id/reminder', ShoeController.setReminder);
router.patch('/:id/photo', ShoeController.updatePhoto);
router.post('/:id/runs', ShoeValidator.validateLogRun, ShoeController.logRun);
router.delete('/:id', ShoeController.deleteShoe);

export const shoeRoutes = router;
