import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order, OrderStatus, PaymentType } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { CreateOrderDto } from '../dto/order/create-order.dto';
import { CartService } from '../cart/cart.service';
import { generateOrderId } from '../utils/order-id-generator.util';
import { PaginationDto, PaginatedResponse } from '../dto/common/pagination.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemsRepository: Repository<OrderItem>,
    private cartService: CartService,
    private dataSource: DataSource,
  ) {}

  async createOrder(userId: string, { paymentType }: CreateOrderDto): Promise<Order> {
    const cart = await this.cartService.getCart(userId);

    if (!cart.items || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const orderId = generateOrderId();
      const order = this.ordersRepository.create({
        userId,
        orderId,
        totalAmount: cart.totalAmount,
        paymentType,
        status: paymentType === PaymentType.CASH ? OrderStatus.PENDING : OrderStatus.PAID,
      });

      const savedOrder = await queryRunner.manager.save(order);

      const orderItems = cart.items.map((item) => {
        const orderItemData: Partial<OrderItem> = {
          orderId: savedOrder.id,
          productId: item.productId,
          productName: item.product!.name || 'Unknown Product',
          quantity: item.quantity,
          price: item.price,
          variantName: item.variant?.name,
          variantId: item.variantId,
        };

        return this.orderItemsRepository.create(orderItemData);
      });

      await queryRunner.manager.save(orderItems);

      await this.cartService.clearCart(userId);

      await queryRunner.commitTransaction();

      return this.findById(savedOrder.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(
    userId: string,
    paginationDto: PaginationDto = { page: 1, limit: 10 },
  ): Promise<PaginatedResponse<Order>> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.ordersRepository.findAndCount({
      where: { userId },
      relations: { items: true },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findById(id: string): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: {
        items: {
          product: true,
          variant: true,
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async findByOrderId(orderId: string): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { orderId },
      relations: {
        items: {
          product: true,
          variant: true,
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with order ID ${orderId} not found`);
    }

    return order;
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    const order = await this.findById(orderId);
    order.status = status;
    return this.ordersRepository.save(order);
  }
}
