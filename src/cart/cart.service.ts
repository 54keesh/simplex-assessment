import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from '../entities/cart.entity';
import { CartItem } from '../entities/cart-item.entity';
import { AddToCartDto } from '../dto/cart/add-to-cart.dto';
import { UpdateCartItemDto } from '../dto/cart/update-cart-item.dto';
import { ProductsService } from '../products/products.service';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private cartItemRepository: Repository<CartItem>,
    private productsService: ProductsService,
  ) {}

  async getOrCreateCart(userId: string): Promise<Cart> {
    let cart = await this.cartRepository.findOne({
      where: { userId },
      relations: {
        items: {
          product: true,
          variant: true,
        },
      },
    });

    if (!cart) {
      cart = await this.cartRepository.save(
        this.cartRepository.create({ userId, totalAmount: 0 }),
      );
    }

    return cart;
  }

  async addToCart(
    userId: string,
    { quantity, productId, variantId }: AddToCartDto,
  ): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const product = await this.productsService.findById(productId);

    let price = product.basePrice;

    if (variantId) {
      // No need to refetch the variant here, it's already fetched in the product
      const variant = product.variants.find((v) => v.id === variantId);
      if (!variant) {
        throw new NotFoundException(`Product variant with ID ${variantId} not found`);
      }

      price = variant.price;
    }

    const existingItem = await this.cartItemRepository.findOne({
      where: {
        cartId: cart.id,
        productId,
        variantId: variantId || undefined,
      },
    });

    if (existingItem) {
      existingItem.quantity += quantity;
      existingItem.price = price;
      await this.cartItemRepository.save(existingItem);
    } else {
      const cartItemData: Partial<CartItem> = {
        cartId: cart.id,
        productId,
        quantity,
        price,
        variantId: variantId || null,
      };
      const cartItem = this.cartItemRepository.create(cartItemData);
      await this.cartItemRepository.save(cartItem);
    }

    return this.updateCartTotal(cart.id);
  }

  async updateCartItem(
    userId: string,
    itemId: string,
    updateDto: UpdateCartItemDto,
  ): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.cartItemRepository.findOne({
      where: { id: itemId, cartId: cart.id },
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    item.quantity = updateDto.quantity;
    await this.cartItemRepository.save(item);

    return this.updateCartTotal(cart.id);
  }

  async removeFromCart(userId: string, itemId: string): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.cartItemRepository.findOne({
      where: { id: itemId, cartId: cart.id },
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    await this.cartItemRepository.remove(item);
    return this.updateCartTotal(cart.id);
  }

  async getCart(userId: string): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    return this.updateCartTotal(cart.id);
  }

  async clearCart(userId: string): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    await this.cartItemRepository.delete({ cartId: cart.id });

    cart.totalAmount = 0;
    return this.cartRepository.save(cart);
  }

  private async updateCartTotal(cartId: string): Promise<Cart> {
    const cart = await this.cartRepository.findOne({
      where: { id: cartId },
      relations: {
        items: {
          product: true,
          variant: true,
        },
      },
    });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const total = cart.items.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );

    cart.totalAmount = total;
    await this.cartRepository.save(cart);

    return cart;
  }
}
