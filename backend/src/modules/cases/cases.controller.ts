import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CasesService } from './cases.service';
import { CreateCaseDto, UpdateCaseDto, UpdateCaseStatusDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, CaseStatus } from '@prisma/client';

@ApiTags('cases')
@Controller('cases')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CasesController {
  constructor(private casesService: CasesService) {}

  @Post()
  @Roles(UserRole.LAWYER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create new case (Lawyers/Admins only)' })
  async create(@Body() createCaseDto: CreateCaseDto, @CurrentUser() user: any) {
    return this.casesService.create(createCaseDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all cases (filtered by role)' })
  @ApiQuery({ name: 'clientId', required: false })
  @ApiQuery({ name: 'lawyerId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: CaseStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('clientId') clientId?: string,
    @Query('lawyerId') lawyerId?: string,
    @Query('status') status?: CaseStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @CurrentUser() user?: any,
  ) {
    // Filter by role
    let filters: any = { page, limit, status };

    if (user.role === UserRole.CLIENT) {
      // Clients can only see their own cases
      const client = await this.casesService['prisma'].client.findUnique({
        where: { userId: user.id },
      });
      filters.clientId = client?.id;
    } else if (user.role === UserRole.LAWYER) {
      // Lawyers can filter by their cases or specific client
      if (!clientId) {
        filters.lawyerId = user.id;
      } else {
        filters.clientId = clientId;
      }
    } else {
      // Admins can filter freely
      if (clientId) filters.clientId = clientId;
      if (lawyerId) filters.lawyerId = lawyerId;
    }

    return this.casesService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get case by ID' })
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.casesService.findOne(id, user.id, user.role);
  }

  @Patch(':id')
  @Roles(UserRole.LAWYER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update case (Lawyers/Admins only)' })
  async update(
    @Param('id') id: string,
    @Body() updateCaseDto: UpdateCaseDto,
    @CurrentUser() user: any,
  ) {
    return this.casesService.update(id, updateCaseDto, user.id);
  }

  @Patch(':id/status')
  @Roles(UserRole.LAWYER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update case status (Lawyers/Admins only)' })
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateCaseStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.casesService.updateStatus(id, updateStatusDto, user.id);
  }
}
