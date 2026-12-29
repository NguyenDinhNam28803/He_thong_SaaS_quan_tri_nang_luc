import { NextFunction, Request, Response } from 'express';
import * as employeeService from '../services/employee.service';
import { sendSuccess } from '../utils/response';
import { CreateEmployeeInput, UpdateEmployeeInput } from '../validations/employee.validation';

export async function listEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employees = await employeeService.getEmployees(req.tenantId!, {
      departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
      jobRoleId: req.query.jobRoleId ? Number(req.query.jobRoleId) : undefined,
      minAvailability:
        req.query.minAvailability !== undefined ? Number(req.query.minAvailability) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
    });
    sendSuccess(res, employees, 'Lấy danh sách nhân sự thành công');
  } catch (error) {
    next(error);
  }
}

export async function getEmployeeById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employee = await employeeService.getEmployeeById(req.tenantId!, Number(req.params.id));
    sendSuccess(res, employee, 'Lấy hồ sơ nhân sự thành công');
  } catch (error) {
    next(error);
  }
}

export async function createEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employee = await employeeService.createEmployee(
      req.tenantId!,
      req.body as CreateEmployeeInput
    );
    sendSuccess(res, employee, 'Tạo hồ sơ nhân sự thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function updateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employee = await employeeService.updateEmployee(
      req.tenantId!,
      Number(req.params.id),
      req.body as UpdateEmployeeInput
    );
    sendSuccess(res, employee, 'Cập nhật hồ sơ nhân sự thành công');
  } catch (error) {
    next(error);
  }
}

export async function deleteEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await employeeService.deleteEmployee(req.tenantId!, Number(req.params.id));
    sendSuccess(res, result, 'Xóa hồ sơ nhân sự thành công');
  } catch (error) {
    next(error);
  }
}

export async function getEmployeeCareerGap(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await employeeService.calculateCareerGap(req.tenantId!, Number(req.params.id), {
      targetRoleId: req.query.targetRoleId ? Number(req.query.targetRoleId) : undefined,
      cycleId: req.query.cycleId ? Number(req.query.cycleId) : undefined,
    });
    sendSuccess(res, result, 'Tính toán Career Gap thành công');
  } catch (error) {
    next(error);
  }
}
