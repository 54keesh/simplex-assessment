import { registerAs } from '@nestjs/config';
import ms from 'ms';

export default registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production-min-32-chars',
  expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as ms.StringValue,
  refreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    'your-refresh-secret-key-change-in-production-min-32-chars',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
}));
