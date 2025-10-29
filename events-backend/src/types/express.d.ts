import { CustomUserDetails } from './index';

declare global {
  namespace Express {
    interface Request {
      user?: CustomUserDetails;
    }
  }
}

export {};


