import { NextFunction, Request, Response } from 'express';
import * as departmentService from '../services/department.service';
import { sendSuccess } from '../utils/response';
import { CreateDepartmentInput, UpdateDepartmentInput } from '../validations/department.validation';

export async function listDepartments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const departments = await departmentService.getDepartments(req.tenantId!);
    sendSuccess(res, departments, 'Lấy danh sách phòng ban thành công');
  } catch (error) {
    next(error);
  }
}

export async function getDepartmentById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const department = await departmentService.getDepartmentById(req.tenantId!, Number(req.params.id));
    sendSuccess(res, department, 'Lấy chi tiết phòng ban thành công');
  } catch (error) {
    next(error);
  }
}

export async function createDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const department = await departmentService.createDepartment(
      req.tenantId!,
      req.body as CreateDepartmentInput
    );
    sendSuccess(res, department, 'Tạo phòng ban thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function updateDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const department = await departmentService.updateDepartment(
      req.tenantId!,
      Number(req.params.id),
      req.body as UpdateDepartmentInput
    );
    sendSuccess(res, department, 'Cập nhật phòng ban thành công');
  } catch (error) {
    next(error);
  }
}

export async function deleteDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await departmentService.deleteDepartment(req.tenantId!, Number(req.params.id));
    sendSuccess(res, result, 'Xóa phòng ban thành công');
  } catch (error) {
    next(error);
  }
}
