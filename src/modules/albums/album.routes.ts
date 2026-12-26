import { Router } from 'express';
import { AlbumController } from './album.controller';
import { AlbumValidator } from './album.validator';
import { requireAuth } from '../../middlewares/auth.middleware';

const router = Router();

// Retrieve 24-hour Flash Album photos & countdown (checked-in users & hosts only)
router.get(
  '/:eventId',
  requireAuth,
  AlbumController.getAlbum
);

// Upload batch of up to 25 photos during vault window (Page 14 & Event Builder)
router.post(
  '/:eventId/upload',
  requireAuth,
  AlbumValidator.validateUploadBatch,
  AlbumController.uploadPhotos
);

// Authenticated: Smart photo discovery using reference selfie / gallery image
router.post(
  '/:eventId/find-my-photos',
  requireAuth,
  AlbumController.findMyPhotos
);

// Delete photo (owner or event host moderation)
router.delete(
  '/:eventId/photos/:photoId',
  requireAuth,
  AlbumController.deletePhoto
);

// Photo removal requests & moderation (Screens 67 & Host 59b)
router.get(
  '/:eventId/removals',
  requireAuth,
  AlbumController.getRemovalRequests
);

router.post(
  '/:eventId/photos/:photoId/removal-request',
  requireAuth,
  AlbumController.createRemovalRequest
);

router.post(
  '/:eventId/removals/:requestId/resolve',
  requireAuth,
  AlbumController.resolveRemovalRequest
);

export const albumRoutes = router;
