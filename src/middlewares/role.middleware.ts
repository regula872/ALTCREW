import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware';
import { AuthService } from '../modules/auth/auth.service';

export const requireRole = (...allowedRoles: Array<'attendee' | 'organiser'>) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User authentication context is required.',
        },
      });
      return;
    }

    let currentRole = req.user.role;
    try {
      const profile = await AuthService.getUserProfile(req.user.sub, req.user);
      if (profile?.role) {
        currentRole = profile.role;
      }
    } catch {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authenticated user account could not be verified.',
        },
      });
      return;
    }

    if (!allowedRoles.includes(currentRole)) {
      res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Access denied. Requires one of roles: [${allowedRoles.join(', ')}]. Current role: ${currentRole}`,
        },
      });
      return;
    }

    next();
  };
};
