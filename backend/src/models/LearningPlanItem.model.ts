import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';
import { LearningPlan } from './LearningPlan.model';
import { Organization } from './Organization.model';
import { Skill } from './Skill.model';
import { TrainingCourse } from './TrainingCourse.model';

export type LearningPlanItemStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export class LearningPlanItem extends Model<
  InferAttributes<LearningPlanItem>,
  InferCreationAttributes<LearningPlanItem>
> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare learning_plan_id: ForeignKey<LearningPlan['id']>;
  declare skill_id: CreationOptional<ForeignKey<Skill['id']> | null>;
  declare course_id: CreationOptional<ForeignKey<TrainingCourse['id']> | null>;
  declare action_title: string;
  declare action_description: CreationOptional<string | null>;
  declare target_level: CreationOptional<number | null>;
  declare status: CreationOptional<LearningPlanItemStatus>;
  declare due_date: CreationOptional<string | null>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;
}

LearningPlanItem.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    learning_plan_id: { type: DataTypes.INTEGER, allowNull: false },
    skill_id: { type: DataTypes.INTEGER, allowNull: true },
    course_id: { type: DataTypes.INTEGER, allowNull: true },
    action_title: { type: DataTypes.STRING(300), allowNull: false },
    action_description: { type: DataTypes.STRING(1500), allowNull: true },
    target_level: { type: DataTypes.TINYINT, allowNull: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'PENDING' },
    due_date: { type: DataTypes.DATEONLY, allowNull: true },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'LearningPlanItems',
    modelName: 'LearningPlanItem',
  }
);
