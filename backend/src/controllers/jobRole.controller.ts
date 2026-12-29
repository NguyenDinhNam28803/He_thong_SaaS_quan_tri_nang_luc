import { NextFunction, Request, Response } from 'express';
import * as jobRoleService from '../services/jobRole.service';
import { sendSuccess } from '../utils/response';
import {
  CreateJobRoleInput,
  SetJobRoleRequirementsInput,
  UpdateJobRoleInput,
} from '../validations/jobRole.validation';

export async function listJobRoles(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const roles = await jobRoleService.getJobRoles(req.tenantId!);
    sendSuccess(res, roles, 'Lấy danh sách chức danh thành công');
  } catch (error) {
    next(error);
  }
}

export async function getJobRoleById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const role = await jobRoleService.getJobRoleById(req.tenantId!, Number(req.params.id));
    sendSuccess(res, role, 'Lấy chi tiết chức danh thành công');
  } catch (error) {
    next(error);
  }
}

export async function createJobRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const role = await jobRoleService.createJobRole(req.tenantId!, req.body as CreateJobRoleInput);
    sendSuccess(res, role, 'Tạo chức danh thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function updateJobRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const role = await jobRoleService.updateJobRole(
      req.tenantId!,
      Number(req.params.id),
      req.body as UpdateJobRoleInput
    );
    sendSuccess(res, role, 'Cập nhật chức danh thành công');
  } catch (error) {
    next(error);
  }
}

export async function deleteJobRole(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await jobRoleService.deleteJobRole(req.tenantId!, Number(req.params.id));
    sendSuccess(res, result, 'Xóa chức danh thành công');
  } catch (error) {
    next(error);
  }
}

export async function setJobRoleRequirements(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const saved = await jobRoleService.setJobRoleRequirements(
      req.tenantId!,
      Number(req.params.id),
      req.body as SetJobRoleRequirementsInput
    );
    sendSuccess(res, saved, 'Cập nhật ma trận yêu cầu kỹ năng cho chức danh thành công');
  } catch (error) {
    next(error);
  }
}
