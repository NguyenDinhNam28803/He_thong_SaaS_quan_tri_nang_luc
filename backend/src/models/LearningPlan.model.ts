import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';
import { Employee } from './Employee.model';
import { JobRole } from './JobRole.model';
import { Organization } from './Organization.model';

export type LearningPlanStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export class LearningPlan extends Model<
  InferAttributes<LearningPlan>,
  InferCreationAttributes<LearningPlan>
> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare employee_id: ForeignKey<Employee['id']>;
  declare target_role_id: CreationOptional<ForeignKey<JobRole['id']> | null>;
  declare title: string;
  declare generated_by_ai: CreationOptional<boolean>;
  declare ai_analysis_summary: CreationOptional<string | null>;
  declare status: CreationOptional<LearningPlanStatus>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;
}

LearningPlan.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    employee_id: { type: DataTypes.INTEGER, allowNull: false },
    target_role_id: { type: DataTypes.INTEGER, allowNull: true },
    title: { type: DataTypes.STRING(250), allowNull: false },
    generated_by_ai: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    ai_analysis_summary: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'ACTIVE' },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'LearningPlans',
    modelName: 'LearningPlan',
  }
);
