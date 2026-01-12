// RabbitMQ Client Tokens
export const ORDERS_CLIENT = 'ORDERS_CLIENT';
export const AUTH_CLIENT = 'AUTH_CLIENT';

// Payment Service Message Patterns
export const PAYMENT_PATTERNS = {
  CREATE: 'payment/create',
  VERIFY: 'payment/verify',
  REFUND: 'payment/refund',
} as const;

// Orders message patterns (used when talking to orders service)
export const ORDERS_PATTERNS = {
  ORDER_UPDATE_STATUS: 'orders/update-status',
} as const;
