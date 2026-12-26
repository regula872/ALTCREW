import { Request, Response, NextFunction } from 'express';
import { CommunityService } from './community.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { AuthService } from '../auth/auth.service';

export class CommunityController {
  /**
   * GET /api/v1/communities
   */
  static async getCommunities(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const list = await CommunityService.getCommunities(req.user?.sub);
      res.status(200).json({
        success: true,
        data: { communities: list },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/communities/:id
   */
  static async getCommunityById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const comm = await CommunityService.getCommunityById(id, req.user?.sub);
      res.status(200).json({
        success: true,
        data: { community: comm },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/communities
   */
  static async createCommunity(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const comm = await CommunityService.createCommunity(req.body, user);
      res.status(201).json({
        success: true,
        data: { community: { ...comm, isHost: true, isJoined: true } },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/communities/:id
   */
  static async updateCommunity(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const comm = await CommunityService.updateCommunity(id, req.body, user);
      res.status(200).json({
        success: true,
        data: { community: { ...comm, isHost: true } },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/communities/:id
   */
  static async deleteCommunity(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      await CommunityService.deleteCommunity(id, user);
      res.status(200).json({
        success: true,
        data: { message: `Community '${id}' deleted.` },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/communities/:id/memberships
   */
  static async upsertMembershipTier(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const tier = await CommunityService.upsertMembershipTier(id, req.body, user);
      res.status(201).json({
        success: true,
        data: { tier },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/communities/:id/join
   */
  static async toggleJoin(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const result = await CommunityService.toggleJoin(id, user);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/communities/:id/staff
   * Assign staff member with hashed scanner PIN (Pages 24 & 25)
   */
  static async addStaffMember(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const staff = await CommunityService.addStaffMember(id, req.body, user);
      res.status(201).json({
        success: true,
        data: { staff },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/communities/verify-pin
   * Volunteer field scanner login without full organiser credentials (Page 23)
   */
  static async verifyStaffPin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await CommunityService.verifyStaffPin(req.body);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/communities/:id/announcements
   */
  static async createAnnouncement(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const ann = await CommunityService.createAnnouncement(id, req.body, user);
      res.status(201).json({
        success: true,
        data: { announcement: ann },
      });
    } catch (error) {
      next(error);
    }
  }

  static async getMyMembership(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const result = await CommunityService.getMyMembership(id, req.user!.sub);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async subscribeMembership(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const subscription = await CommunityService.subscribeMembership(id, user, req.body?.paymentMethod);
      res.status(201).json({ success: true, data: { subscription } });
    } catch (error) {
      next(error);
    }
  }

  static async cancelMembership(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await CommunityService.cancelMembership(id, req.user!.sub, req.body?.reason);
      res.status(200).json({ success: true, data: { cancelled: true } });
    } catch (error) {
      next(error);
    }
  }

  static async getMembershipMembers(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const data = await CommunityService.getMembershipMembers(id, user);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
