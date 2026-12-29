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

export class JobRole extends Model<InferAttributes<JobRole>, InferCreationAttributes<JobRole>> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare title: string;
  declare level_name: CreationOptional<string | null>;
  declare description: CreationOptional<string | null>;
  declare next_role_id: CreationOptional<ForeignKey<JobRole['id']> | null>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;

  declare nextRole?: NonAttribute<JobRole | null>;
}

JobRole.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING(150), allowNull: false },
    level_name: { type: DataTypes.STRING(50), allowNull: true },
    description: { type: DataTypes.STRING(1000), allowNull: true },
    next_role_id: { type: DataTypes.INTEGER, allowNull: true },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'JobRoles',
    modelName: 'JobRole',
  }
);
