import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from '../dto/order/create-order.dto';
import { PaginationDto } from '../dto/common/pagination.dto';
import { OrderStatus } from '../entities/order.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from 'src/entities/user.entity';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Place a new order from cart' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Order placed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cart is empty' })
  async createOrder(
    @Request() req: Request & { user: User },
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.createOrder(req.user.id, createOrderDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all user orders with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({ status: HttpStatus.OK, description: 'Orders retrieved successfully' })
  async findAll(
    @Request() req: Request & { user: User },
    @Query() paginationDto: PaginationDto,
  ) {
    return this.ordersService.findAll(req.user.id, paginationDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Order retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Order not found' })
  async findOne(@Param('id') id: string) {
    return this.ordersService.findById(id);
  }

  @Get('order-id/:orderId')
  @ApiOperation({ summary: 'Get order by order ID' })
  @ApiParam({ name: 'orderId', description: 'Order ID (e.g., ORD-XXX)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Order retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Order not found' })
  async findByOrderId(@Param('orderId') orderId: string) {
    return this.ordersService.findByOrderId(orderId);
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update order status' })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order status updated successfully',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Order not found' })
  async updateStatus(@Param('id') id: string, @Body('status') status: OrderStatus) {
    return this.ordersService.updateOrderStatus(id, status);
  }
}
