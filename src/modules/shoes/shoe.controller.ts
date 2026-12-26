import { Response, NextFunction } from 'express';
import { ShoeService } from './shoe.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { AuthService } from '../auth/auth.service';

export class ShoeController {
  private static async getAuthenticatedUser(req: AuthenticatedRequest) {
    return await AuthService.getUserProfile(req.user!.sub, req.user);
  }

  /**
   * GET /api/v1/shoes
   * Athlete Shoe Locker & Odometers (Page 16)
   */
  static async getShoes(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub;
      const shoes = await ShoeService.getUserShoes(userId);
      res.status(200).json({
        success: true,
        data: { shoes, count: shoes.length },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/shoes
   * Add Shoe Pair to Locker (Page 17)
   */
  static async addShoe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await ShoeController.getAuthenticatedUser(req);
      const shoe = await ShoeService.addShoe(req.body, user);
      res.status(201).json({
        success: true,
        data: { shoe },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/v1/shoes/:id/current
   * Set primary running shoe
   */
  static async setCurrentShoe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await ShoeController.getAuthenticatedUser(req);
      await ShoeService.setCurrentShoe(id, user);
      res.status(200).json({
        success: true,
        data: { message: 'Primary running pair updated.' },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/shoes/:id/runs
   * Log mileage & update odometer
   */
  static async logRun(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await ShoeController.getAuthenticatedUser(req);
      const updatedShoe = await ShoeService.logRun(id, req.body, user);
      res.status(200).json({
        success: true,
        data: { shoe: updatedShoe },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/shoes/:id
   * Remove shoe from locker
   */
  static async deleteShoe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await ShoeController.getAuthenticatedUser(req);
      await ShoeService.deleteShoe(id, user);
      res.status(200).json({
        success: true,
        data: { message: 'Shoe removed from locker.' },
      });
    } catch (error) {
      next(error);
    }
  }

  static async setReminder(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await ShoeController.getAuthenticatedUser(req);
      const remindAtKm = Number(req.body?.remindAtKm ?? req.body?.km ?? 600);
      const shoe = await ShoeService.setReminder(id, remindAtKm, user);
      res.status(200).json({ success: true, data: { shoe } });
    } catch (error) {
      next(error);
    }
  }

  static async updateShoe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await ShoeController.getAuthenticatedUser(req);
      const shoe = await ShoeService.updateShoe(id, req.body || {}, user);
      res.status(200).json({ success: true, data: { shoe } });
    } catch (error) {
      next(error);
    }
  }

  static async updatePhoto(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await ShoeController.getAuthenticatedUser(req);
      const photoUrl = typeof req.body?.photoUrl === 'string' ? req.body.photoUrl : '';
      const shoe = await ShoeService.updatePhoto(id, photoUrl, user);
      res.status(200).json({ success: true, data: { shoe } });
    } catch (error) {
      next(error);
    }
  }
}
