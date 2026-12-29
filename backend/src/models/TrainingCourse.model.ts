import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database';
import { Organization } from './Organization.model';

export class TrainingCourse extends Model<
  InferAttributes<TrainingCourse>,
  InferCreationAttributes<TrainingCourse>
> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare title: string;
  declare provider: CreationOptional<string | null>;
  declare course_url: CreationOptional<string | null>;
  declare duration_hours: CreationOptional<number | null>;
  declare description: CreationOptional<string | null>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;

  declare courseSkills?: NonAttribute<unknown[]>;
}

TrainingCourse.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING(250), allowNull: false },
    provider: { type: DataTypes.STRING(150), allowNull: true },
    course_url: { type: DataTypes.STRING(1000), allowNull: true },
    duration_hours: { type: DataTypes.DECIMAL(5, 1), allowNull: true },
    description: { type: DataTypes.STRING(1500), allowNull: true },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'TrainingCourses',
    modelName: 'TrainingCourse',
  }
);
