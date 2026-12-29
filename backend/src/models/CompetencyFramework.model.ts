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

export type FrameworkType = 'SFIA' | 'HR_CUSTOM' | 'TECHNICAL_CUSTOM';

export class CompetencyFramework extends Model<
  InferAttributes<CompetencyFramework>,
  InferCreationAttributes<CompetencyFramework>
> {
  declare id: CreationOptional<number>;
  declare organization_id: CreationOptional<ForeignKey<Organization['id']> | null>;
  declare code: string;
  declare name: string;
  declare version: CreationOptional<string>;
  declare framework_type: CreationOptional<FrameworkType>;
  declare description: CreationOptional<string | null>;
  declare is_system: CreationOptional<boolean>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;
}

CompetencyFramework.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: true },
    code: { type: DataTypes.STRING(50), allowNull: false },
    name: { type: DataTypes.STRING(200), allowNull: false },
    version: { type: DataTypes.STRING(30), allowNull: false, defaultValue: '1.0' },
    framework_type: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'SFIA' },
    description: { type: DataTypes.STRING(1000), allowNull: true },
    is_system: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'CompetencyFrameworks',
    modelName: 'CompetencyFramework',
  }
);
