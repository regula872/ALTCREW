import { Router } from 'express';
import { CommunityController } from './community.controller';
import { CommunityValidator } from './community.validator';
import { requireAuth, optionalAuth } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/', optionalAuth, CommunityController.getCommunities);
router.get('/:id', optionalAuth, CommunityController.getCommunityById);

// Volunteer field scanner PIN verification (Page 23)
router.post('/verify-pin', CommunityValidator.validateVerifyPin, CommunityController.verifyStaffPin);

// Community creation, update, deletion, and interactions (Authenticated)
router.post('/', requireAuth, CommunityValidator.validateCreateCommunity, CommunityController.createCommunity);
router.patch('/:id', requireAuth, CommunityValidator.validateUpdateCommunity, CommunityController.updateCommunity);
router.delete('/:id', requireAuth, CommunityController.deleteCommunity);
router.post('/:id/join', requireAuth, CommunityController.toggleJoin);
router.post('/:id/memberships', requireAuth, CommunityController.upsertMembershipTier);
router.get('/:id/membership/me', requireAuth, CommunityController.getMyMembership);
router.post('/:id/membership/subscribe', requireAuth, CommunityController.subscribeMembership);
router.post('/:id/membership/cancel', requireAuth, CommunityController.cancelMembership);
router.get('/:id/membership/members', requireAuth, CommunityController.getMembershipMembers);
router.post('/:id/staff', requireAuth, CommunityValidator.validateAddStaff, CommunityController.addStaffMember);
router.post('/:id/announcements', requireAuth, CommunityController.createAnnouncement);

export const communityRoutes = router;
