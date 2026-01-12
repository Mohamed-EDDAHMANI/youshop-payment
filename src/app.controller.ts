import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AppService } from './app.service';
import { CreatePaymentDto } from './dtos/create-payment.dto';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @MessagePattern('payement/create')
  createPayment(@Payload() payload: { body: CreatePaymentDto }) {
    return this.appService.createPayment(payload.body);
  }
}
