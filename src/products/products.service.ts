import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { ProductVariant } from '../entities/product-variant.entity';
import { CreateProductDto } from '../dto/product/create-product.dto';
import { PaginationDto, PaginatedResponse } from '../dto/common/pagination.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private variantsRepository: Repository<ProductVariant>,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const { variants, ...productData } = createProductDto;

    const product = this.productsRepository.create(productData);
    const savedProduct = await this.productsRepository.save(product);

    if (variants && variants.length > 0) {
      const productVariants = variants.map((variant) =>
        this.variantsRepository.create({
          ...variant,
          productId: savedProduct.id,
        }),
      );
      await this.variantsRepository.save(productVariants);
    }

    return this.findById(savedProduct.id);
  }

  async findAll(
    paginationDto: PaginationDto = { page: 1, limit: 10 },
  ): Promise<PaginatedResponse<Product>> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.productsRepository.findAndCount({
      where: { isActive: true },
      relations: {
        variants: true,
      },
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

  async findById(id: string): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { id, isActive: true },
      relations: {
        variants: true,
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  /**
   * This method is currently not used, but it's here in case we need to fetch the variant
   */
  async findVariantById(variantId: string): Promise<ProductVariant> {
    const variant = await this.variantsRepository.findOne({
      where: { id: variantId, isAvailable: true },
      relations: {
        product: true,
      },
    });

    if (!variant) {
      throw new NotFoundException(`Product variant with ID ${variantId} not found`);
    }

    return variant;
  }
}
