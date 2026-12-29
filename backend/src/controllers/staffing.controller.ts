import { NextFunction, Request, Response } from 'express';
import * as staffingService from '../services/staffing.service';
import { sendSuccess } from '../utils/response';
import { StaffingSearchInput } from '../validations/staffing.validation';

export async function searchStaffing(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await staffingService.searchStaffingByRelationalDivision(
      req.tenantId!,
      req.body as StaffingSearchInput
    );
    sendSuccess(
      res,
      result.candidates,
      `Tìm thấy ${result.pagination.total} nhân sự đạt đồng thời ${result.criteriaCount} kỹ năng yêu cầu`,
      200,
      {
        pagination: result.pagination,
        criteriaCount: result.criteriaCount,
      }
    );
  } catch (error) {
    next(error);
  }
}
