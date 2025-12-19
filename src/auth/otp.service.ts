import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { OTP } from '../entities/otp.entity';
import { generateOTP } from '../utils/otp-generator.util';

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(OTP)
    private otpRepository: Repository<OTP>,
  ) {}

  async generateAndStore(identifier: string): Promise<string> {
    await this.cleanExpiredOtps();

    const otpCode = generateOTP(6);
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 5);

    const otp = this.otpRepository.create({
      identifier,
      otp: otpCode,
      expiresAt,
    });

    await this.otpRepository.save(otp);

    return otpCode;
  }

  async verify(identifier: string, otp: string): Promise<boolean> {
    await this.cleanExpiredOtps();

    const otpRecord = await this.otpRepository.findOne({
      where: {
        identifier,
        otp,
        isUsed: false,
      },
    });

    if (!otpRecord) {
      return false;
    }

    if (new Date() > otpRecord.expiresAt) {
      await this.otpRepository.delete({ id: otpRecord.id });
      return false;
    }

    otpRecord.isUsed = true;
    await this.otpRepository.save(otpRecord);

    return true;
  }

  private async cleanExpiredOtps() {
    await this.otpRepository.delete({
      expiresAt: LessThan(new Date()),
    });
  }
}
