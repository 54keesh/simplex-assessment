import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { RegisterDto } from '../dto/auth/register.dto';
import { isEmail } from '../utils/otp-generator.util';
import { PaginationDto, PaginatedResponse } from '../dto/common/pagination.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: RegisterDto): Promise<User> {
    const user = this.usersRepository.create(createUserDto);
    return this.usersRepository.save(user);
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByEmailOrPhone(
    identifier: string,
    phoneNumber?: string,
  ): Promise<User | null> {
    const conditions: FindOptionsWhere<User>[] = [];

    if (isEmail(identifier)) {
      conditions.push({ email: identifier });
    } else {
      conditions.push({ phoneNumber: identifier });
    }

    if (phoneNumber) {
      conditions.push({ phoneNumber });
    }

    return this.usersRepository.findOne({
      where: conditions,
    });
  }

  async updateRefreshToken(userId: string, refreshToken: string): Promise<void> {
    await this.usersRepository.update(userId, { refreshToken });
  }

  async findAll(
    paginationDto: PaginationDto = { page: 1, limit: 10 },
  ): Promise<PaginatedResponse<User>> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.usersRepository.findAndCount({
      select: ['id', 'name', 'email', 'phoneNumber', 'createdAt', 'updatedAt'],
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
}
