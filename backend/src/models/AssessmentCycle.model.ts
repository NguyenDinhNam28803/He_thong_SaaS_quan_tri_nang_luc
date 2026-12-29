import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';
import { Organization } from './Organization.model';

export type AssessmentCycleStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED';

export class AssessmentCycle extends Model<
  InferAttributes<AssessmentCycle>,
  InferCreationAttributes<AssessmentCycle>
> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare name: string;
  declare start_date: string;
  declare end_date: string;
  declare status: CreationOptional<AssessmentCycleStatus>;
  declare created_at: CreationOptional<Date>;
}

AssessmentCycle.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(150), allowNull: false },
    start_date: { type: DataTypes.DATEONLY, allowNull: false },
    end_date: { type: DataTypes.DATEONLY, allowNull: false },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'ACTIVE' },
    created_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'AssessmentCycles',
    modelName: 'AssessmentCycle',
    updatedAt: false,
  }
);
