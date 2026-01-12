import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import Stripe from 'stripe';
import { CreatePaymentDto } from './dtos/create-payment.dto';
import { ORDERS_CLIENT, AUTH_CLIENT } from './messaging/constants';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  private stripe: Stripe;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    @Inject(ORDERS_CLIENT) private ordersClient: ClientProxy,
    @Inject(AUTH_CLIENT) private authClient: ClientProxy,
  ) {
    this.stripe = new Stripe(this.configService.get<string>('STRIPE_SECRET_KEY') || '', {
      apiVersion: '2025-12-15.clover',
    });
  }

  getHello(): string {
    return 'Hello World!';
  }

  async createPayment(createPaymentDto: CreatePaymentDto): Promise<any> {
    const { orderId, source, description } = createPaymentDto;

    // Validate Order
    const order = await lastValueFrom(this.ordersClient.send('orders/find-one', { params: { id: orderId } }));
    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    // Verify Order belongs to User
    if (!order.userId) {
      throw new BadRequestException('Order does not belong to the user');
    }

      // Validate User
    const user = await lastValueFrom(this.authClient.send('auth/find_user', { params: { id: order.userId } }));
    if (!user) {
      throw new NotFoundException(`User with ID ${user.id} not found`);
    }

    // Calculate amount in cents (assuming totalPrice is in main currency)
    const amount = Math.round(order.totalPrice * 100);

    try {
      const charge = await this.stripe.charges.create({
        amount,
        currency: 'usd', // Could be dynamic
        source,
        description: description || `Payment for order ${orderId}`,
        metadata: {
          orderId,
          userId: order.userId,
        },
      });

      // Save successful payment
      await this.prisma.payment.create({
        data: {
          amount: order.totalPrice,
          currency: 'usd',
          status: 'SUCCESS',
          orderId,
          userId: order.userId,
          stripeId: charge.id,
        },
      });
      
      return charge;
    } catch (error) {
      // Save failed payment
      await this.prisma.payment.create({
        data: {
          amount: order.totalPrice,
          currency: 'usd',
          status: 'FAILED',
          orderId,
          userId: order.userId,
          failureReason: error.message,
        },
      });

      throw new BadRequestException(`Payment failed: ${error.message}`);
    }
  }
}
