import { NextFunction, Request, Response } from 'express';
import { LearningPlanItemStatus } from '../models';
import * as aiService from '../services/ai.service';
import { sendSuccess } from '../utils/response';
import {
  AnalyzeGapRequestInput,
  GenerateRoadmapRequestInput,
  RecommendTeamRequestInput,
} from '../validations/ai.validation';

export async function analyzeGap(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await aiService.analyzeEmployeeCareerGap(
      req.tenantId!,
      req.body as AnalyzeGapRequestInput
    );
    sendSuccess(res, result, 'Phân tích Career Gap bằng AI thành công');
  } catch (error) {
    next(error);
  }
}

export async function generateRoadmap(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await aiService.generateAndSaveLearningRoadmap(
      req.tenantId!,
      req.body as GenerateRoadmapRequestInput
    );
    sendSuccess(res, result, 'Sinh lộ trình học tập AI và lưu vào cơ sở dữ liệu thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function recommendTeam(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await aiService.recommendProjectTeam(
      req.tenantId!,
      req.body as RecommendTeamRequestInput
    );
    sendSuccess(res, result, 'Bóc tách Project Brief và đề xuất đội hình dự án thành công');
  } catch (error) {
    next(error);
  }
}

export async function getLearningPlans(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const employeeId = req.query.employeeId ? Number(req.query.employeeId) : undefined;
    const plans = await aiService.listLearningPlans(req.tenantId!, employeeId);
    sendSuccess(res, plans, 'Lấy danh sách lộ trình học tập thành công');
  } catch (error) {
    next(error);
  }
}

export async function patchLearningPlanItemStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const itemId = Number(req.params.itemId);
    const { status } = req.body as { status: LearningPlanItemStatus };
    const updated = await aiService.updateLearningPlanItemStatus(req.tenantId!, itemId, status);
    sendSuccess(res, updated, 'Cập nhật tiến độ đầu việc học tập thành công');
  } catch (error) {
    next(error);
  }
}
