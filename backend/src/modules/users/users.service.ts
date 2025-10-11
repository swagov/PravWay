import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto, UpdateClientProfileDto } from './dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        client: true,
        settings: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id },
      data: updateUserDto,
      include: {
        client: true,
        settings: true,
      },
    });
  }

  async updateClientProfile(userId: string, updateClientProfileDto: UpdateClientProfileDto) {
    // Find or create client profile
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { client: true },
    });

    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    if (user.client) {
      // Update existing profile
      return this.prisma.client.update({
        where: { userId },
        data: updateClientProfileDto,
      });
    } else {
      // Create new profile
      return this.prisma.client.create({
        data: {
          userId,
          ...updateClientProfileDto,
        },
      });
    }
  }

  async updateSettings(userId: string, settings: any) {
    // Find or create settings
    const existing = await this.prisma.userSettings.findUnique({
      where: { userId },
    });

    if (existing) {
      return this.prisma.userSettings.update({
        where: { userId },
        data: settings,
      });
    } else {
      return this.prisma.userSettings.create({
        data: {
          userId,
          ...settings,
        },
      });
    }
  }
}
