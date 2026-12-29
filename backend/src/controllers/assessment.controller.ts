import { NextFunction, Request, Response } from 'express';
import * as assessmentService from '../services/assessment.service';
import { sendSuccess } from '../utils/response';
import {
  CreateCycleInput,
  SelfRateInput,
  VerifyAssessmentInput,
} from '../validations/assessment.validation';

export async function listAssessmentCycles(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cycles = await assessmentService.getAssessmentCycles(req.tenantId!);
    sendSuccess(res, cycles, 'Lấy danh sách chu kỳ đánh giá thành công');
  } catch (error) {
    next(error);
  }
}

export async function createAssessmentCycle(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cycle = await assessmentService.createAssessmentCycle(
      req.tenantId!,
      req.body as CreateCycleInput
    );
    sendSuccess(res, cycle, 'Tạo chu kỳ đánh giá thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function listAssessments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const assessments = await assessmentService.getAssessments(req.tenantId!, {
      employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
      cycleId: req.query.cycleId ? Number(req.query.cycleId) : undefined,
      skillId: req.query.skillId ? Number(req.query.skillId) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
    });
    sendSuccess(res, assessments, 'Lấy danh sách đánh giá năng lực thành công');
  } catch (error) {
    next(error);
  }
}

export async function selfRateSkill(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { assessment, created } = await assessmentService.submitSelfRate(
      req.tenantId!,
      req.user!,
      req.body as SelfRateInput
    );
    sendSuccess(
      res,
      assessment,
      created
        ? 'Gửi tự đánh giá kỹ năng kèm bằng chứng thành công'
        : 'Cập nhật tự đánh giá kỹ năng thành công',
      created ? 201 : 200
    );
  } catch (error) {
    next(error);
  }
}

export async function verifyAssessment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const assessment = await assessmentService.verifySkillAssessment(
      req.tenantId!,
      req.user!.userId,
      Number(req.params.id),
      req.body as VerifyAssessmentInput
    );
    sendSuccess(res, assessment, `Đã cập nhật trạng thái đánh giá thành ${assessment.status}`);
  } catch (error) {
    next(error);
  }
}
