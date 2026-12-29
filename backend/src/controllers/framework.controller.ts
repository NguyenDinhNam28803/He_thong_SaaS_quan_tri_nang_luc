import { NextFunction, Request, Response } from 'express';
import * as frameworkService from '../services/framework.service';
import { sendSuccess } from '../utils/response';
import { CreateFrameworkInput, CreateSkillInput } from '../validations/framework.validation';

export async function listFrameworks(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const frameworks = await frameworkService.getFrameworks(req.tenantId!);
    sendSuccess(res, frameworks, 'Lấy danh sách khung năng lực thành công');
  } catch (error) {
    next(error);
  }
}

export async function createFramework(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const framework = await frameworkService.createCustomFramework(
      req.tenantId!,
      req.body as CreateFrameworkInput
    );
    sendSuccess(res, framework, 'Tạo khung năng lực tùy biến thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function listSkills(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const skills = await frameworkService.getSkills(req.tenantId!, {
      frameworkId: req.query.frameworkId ? Number(req.query.frameworkId) : undefined,
      category: req.query.category ? String(req.query.category) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
    });
    sendSuccess(res, skills, 'Lấy danh mục kỹ năng thành công');
  } catch (error) {
    next(error);
  }
}

export async function createSkill(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const skill = await frameworkService.createCustomSkill(
      req.tenantId!,
      req.body as CreateSkillInput
    );
    sendSuccess(res, skill, 'Tạo kỹ năng tùy biến thành công', 201);
  } catch (error) {
    next(error);
  }
}
