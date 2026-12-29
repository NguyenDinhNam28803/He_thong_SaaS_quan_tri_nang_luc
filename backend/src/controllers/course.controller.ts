import { NextFunction, Request, Response } from 'express';
import * as courseService from '../services/course.service';
import { sendSuccess } from '../utils/response';
import { CreateCourseInput, UpdateCourseInput } from '../validations/course.validation';

export async function listCourses(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const courses = await courseService.getCourses(req.tenantId!);
    sendSuccess(res, courses, 'Lấy danh mục khóa học thành công');
  } catch (error) {
    next(error);
  }
}

export async function getCourseById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const course = await courseService.getCourseById(req.tenantId!, Number(req.params.id));
    sendSuccess(res, course, 'Lấy chi tiết khóa học thành công');
  } catch (error) {
    next(error);
  }
}

export async function createCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const course = await courseService.createCourse(req.tenantId!, req.body as CreateCourseInput);
    sendSuccess(res, course, 'Tạo khóa học đào tạo thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function updateCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const course = await courseService.updateCourse(
      req.tenantId!,
      Number(req.params.id),
      req.body as UpdateCourseInput
    );
    sendSuccess(res, course, 'Cập nhật khóa học thành công');
  } catch (error) {
    next(error);
  }
}

export async function deleteCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await courseService.deleteCourse(req.tenantId!, Number(req.params.id));
    sendSuccess(res, result, 'Xóa khóa học thành công');
  } catch (error) {
    next(error);
  }
}
