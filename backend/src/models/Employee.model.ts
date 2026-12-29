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
import { Department } from './Department.model';
import { JobRole } from './JobRole.model';
import { Organization } from './Organization.model';
import { User } from './User.model';

export class Employee extends Model<InferAttributes<Employee>, InferCreationAttributes<Employee>> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare user_id: CreationOptional<ForeignKey<User['id']> | null>;
  declare department_id: CreationOptional<ForeignKey<Department['id']> | null>;
  declare job_role_id: CreationOptional<ForeignKey<JobRole['id']> | null>;
  declare employee_code: string;
  declare full_name: string;
  declare availability_percent: CreationOptional<number>;
  declare joined_date: CreationOptional<string | null>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;

  declare department?: NonAttribute<Department | null>;
  declare jobRole?: NonAttribute<JobRole | null>;
}

Employee.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    user_id: { type: DataTypes.INTEGER, allowNull: true },
    department_id: { type: DataTypes.INTEGER, allowNull: true },
    job_role_id: { type: DataTypes.INTEGER, allowNull: true },
    employee_code: { type: DataTypes.STRING(50), allowNull: false },
    full_name: { type: DataTypes.STRING(150), allowNull: false },
    availability_percent: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 100 },
    joined_date: { type: DataTypes.DATEONLY, allowNull: true },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Employees',
    modelName: 'Employee',
  }
);
