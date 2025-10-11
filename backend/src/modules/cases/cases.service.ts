import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CaseStatus, UserRole, NotificationType } from '@prisma/client';
import { CreateCaseDto, UpdateCaseDto, UpdateCaseStatusDto } from './dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class CasesService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  /**
   * Create new bankruptcy case
   */
  async create(createCaseDto: CreateCaseDto, createdBy: string) {
    // Verify client exists
    const client = await this.prisma.client.findUnique({
      where: { id: createCaseDto.clientId },
      include: { user: true },
    });

    if (!client) {
      throw new NotFoundException('Клиент не найден');
    }

    // Create case with initial stage
    const bankruptcyCase = await this.prisma.case.create({
      data: {
        clientId: createCaseDto.clientId,
        lawyerId: createCaseDto.lawyerId,
        totalDebt: createCaseDto.totalDebt,
        creditorsCount: createCaseDto.creditorsCount || 0,
        description: createCaseDto.description,
        status: CaseStatus.DRAFT,
        progress: 0,
        stages: {
          create: [
            {
              type: 'INITIAL_CONSULTATION',
              name: 'Первичная консультация',
              description: 'Изучение ситуации клиента и сбор первичной информации',
              order: 1,
            },
          ],
        },
      },
      include: {
        client: {
          include: { user: true },
        },
        stages: true,
      },
    });

    // Send notification to client
    await this.notificationsService.create({
      userId: client.userId,
      type: NotificationType.CASE_STATUS_CHANGED,
      title: 'Дело создано',
      content: 'Ваше дело о банкротстве успешно создано. Мы свяжемся с вами в ближайшее время.',
      metadata: { caseId: bankruptcyCase.id },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        userId: createdBy,
        action: 'CREATE',
        entityType: 'Case',
        entityId: bankruptcyCase.id,
        newValues: { status: CaseStatus.DRAFT },
      },
    });

    return bankruptcyCase;
  }

  /**
   * Find all cases (with filters)
   */
  async findAll(filters?: {
    clientId?: string;
    lawyerId?: string;
    status?: CaseStatus;
    page?: number;
    limit?: number;
  }) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters?.clientId) where.clientId = filters.clientId;
    if (filters?.lawyerId) where.lawyerId = filters.lawyerId;
    if (filters?.status) where.status = filters.status;

    const [cases, total] = await Promise.all([
      this.prisma.case.findMany({
        where,
        skip,
        take: limit,
        include: {
          client: {
            include: { user: true },
          },
          stages: {
            orderBy: { order: 'asc' },
          },
          _count: {
            select: {
              documents: true,
              messages: true,
              tasks: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.case.count({ where }),
    ]);

    return {
      data: cases,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find one case by ID
   */
  async findOne(id: string, userId?: string, userRole?: UserRole) {
    const bankruptcyCase = await this.prisma.case.findUnique({
      where: { id },
      include: {
        client: {
          include: { user: true },
        },
        stages: {
          orderBy: { order: 'asc' },
        },
        creditors: {
          orderBy: { createdAt: 'desc' },
        },
        hearings: {
          orderBy: { scheduledAt: 'desc' },
          take: 10,
        },
        tasks: {
          where: {
            status: {
              in: ['PENDING', 'IN_PROGRESS', 'OVERDUE'],
            },
          },
          orderBy: { dueDate: 'asc' },
        },
        _count: {
          select: {
            documents: true,
            messages: true,
          },
        },
      },
    });

    if (!bankruptcyCase) {
      throw new NotFoundException('Дело не найдено');
    }

    // Check access rights
    if (userId && userRole) {
      this.checkAccess(bankruptcyCase, userId, userRole);
    }

    return bankruptcyCase;
  }

  /**
   * Update case
   */
  async update(id: string, updateCaseDto: UpdateCaseDto, updatedBy: string) {
    const existingCase = await this.findOne(id);

    const updated = await this.prisma.case.update({
      where: { id },
      data: updateCaseDto,
      include: {
        client: {
          include: { user: true },
        },
        stages: true,
      },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        userId: updatedBy,
        action: 'UPDATE',
        entityType: 'Case',
        entityId: id,
        oldValues: existingCase,
        newValues: updateCaseDto,
      },
    });

    return updated;
  }

  /**
   * Update case status (with state machine validation)
   */
  async updateStatus(
    id: string,
    updateStatusDto: UpdateCaseStatusDto,
    updatedBy: string,
  ) {
    const existingCase = await this.findOne(id);
    const oldStatus = existingCase.status;
    const newStatus = updateStatusDto.status;

    // Validate status transition
    this.validateStatusTransition(oldStatus, newStatus);

    // Calculate new progress based on status
    const progress = this.calculateProgress(newStatus);

    const updated = await this.prisma.case.update({
      where: { id },
      data: {
        status: newStatus,
        progress,
        ...(newStatus === CaseStatus.COMPLETED && {
          completionDate: new Date(),
        }),
      },
      include: {
        client: {
          include: { user: true },
        },
      },
    });

    // Send notification to client
    await this.notificationsService.create({
      userId: updated.client.userId,
      type: NotificationType.CASE_STATUS_CHANGED,
      title: 'Статус дела изменен',
      content: `Ваше дело перешло в статус: ${this.getStatusDisplayName(newStatus)}`,
      metadata: { caseId: id, oldStatus, newStatus },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        userId: updatedBy,
        action: 'UPDATE_STATUS',
        entityType: 'Case',
        entityId: id,
        oldValues: { status: oldStatus },
        newValues: { status: newStatus },
      },
    });

    return updated;
  }

  /**
   * Check if user can access this case
   */
  private checkAccess(bankruptcyCase: any, userId: string, userRole: UserRole) {
    if (userRole === UserRole.ADMIN) {
      return; // Admins can access all
    }

    if (userRole === UserRole.LAWYER) {
      if (bankruptcyCase.lawyerId === userId) {
        return; // Assigned lawyer can access
      }
      throw new ForbiddenException('Вы не назначены на это дело');
    }

    if (userRole === UserRole.CLIENT) {
      if (bankruptcyCase.client.userId === userId) {
        return; // Client can access their own case
      }
      throw new ForbiddenException('Доступ запрещен');
    }

    throw new ForbiddenException('Доступ запрещен');
  }

  /**
   * Validate status transition (state machine)
   */
  private validateStatusTransition(oldStatus: CaseStatus, newStatus: CaseStatus) {
    const validTransitions: Record<CaseStatus, CaseStatus[]> = {
      [CaseStatus.DRAFT]: [CaseStatus.ANALYSIS, CaseStatus.CANCELLED],
      [CaseStatus.ANALYSIS]: [
        CaseStatus.DOCUMENT_PREPARATION,
        CaseStatus.REJECTED,
        CaseStatus.CANCELLED,
      ],
      [CaseStatus.DOCUMENT_PREPARATION]: [
        CaseStatus.COURT_SUBMISSION,
        CaseStatus.ANALYSIS,
        CaseStatus.CANCELLED,
      ],
      [CaseStatus.COURT_SUBMISSION]: [
        CaseStatus.IN_PROGRESS,
        CaseStatus.REJECTED,
        CaseStatus.CANCELLED,
      ],
      [CaseStatus.IN_PROGRESS]: [
        CaseStatus.RESTRUCTURING,
        CaseStatus.ASSET_REALIZATION,
        CaseStatus.COMPLETED,
        CaseStatus.REJECTED,
      ],
      [CaseStatus.RESTRUCTURING]: [
        CaseStatus.ASSET_REALIZATION,
        CaseStatus.COMPLETED,
        CaseStatus.IN_PROGRESS,
      ],
      [CaseStatus.ASSET_REALIZATION]: [CaseStatus.COMPLETED, CaseStatus.IN_PROGRESS],
      [CaseStatus.COMPLETED]: [],
      [CaseStatus.REJECTED]: [],
      [CaseStatus.CANCELLED]: [],
    };

    if (!validTransitions[oldStatus]?.includes(newStatus)) {
      throw new Error(
        `Недопустимый переход статуса: ${oldStatus} → ${newStatus}`,
      );
    }
  }

  /**
   * Calculate progress percentage based on status
   */
  private calculateProgress(status: CaseStatus): number {
    const progressMap: Record<CaseStatus, number> = {
      [CaseStatus.DRAFT]: 0,
      [CaseStatus.ANALYSIS]: 10,
      [CaseStatus.DOCUMENT_PREPARATION]: 25,
      [CaseStatus.COURT_SUBMISSION]: 40,
      [CaseStatus.IN_PROGRESS]: 60,
      [CaseStatus.RESTRUCTURING]: 75,
      [CaseStatus.ASSET_REALIZATION]: 85,
      [CaseStatus.COMPLETED]: 100,
      [CaseStatus.REJECTED]: 0,
      [CaseStatus.CANCELLED]: 0,
    };

    return progressMap[status] || 0;
  }

  /**
   * Get human-readable status name
   */
  private getStatusDisplayName(status: CaseStatus): string {
    const displayNames: Record<CaseStatus, string> = {
      [CaseStatus.DRAFT]: 'Черновик',
      [CaseStatus.ANALYSIS]: 'Анализ документов',
      [CaseStatus.DOCUMENT_PREPARATION]: 'Подготовка документов',
      [CaseStatus.COURT_SUBMISSION]: 'Подача в суд',
      [CaseStatus.IN_PROGRESS]: 'Процедура в суде',
      [CaseStatus.RESTRUCTURING]: 'Реструктуризация долга',
      [CaseStatus.ASSET_REALIZATION]: 'Реализация имущества',
      [CaseStatus.COMPLETED]: 'Завершено (долги списаны)',
      [CaseStatus.REJECTED]: 'Отклонено судом',
      [CaseStatus.CANCELLED]: 'Отменено',
    };

    return displayNames[status] || status;
  }
}
