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
import { AssessmentCycle } from './AssessmentCycle.model';
import { Employee } from './Employee.model';
import { Organization } from './Organization.model';
import { Skill } from './Skill.model';
import { User } from './User.model';

export type AssessmentStatus = 'SELF_RATED' | 'VERIFIED' | 'REJECTED';

export class EmployeeSkillAssessment extends Model<
  InferAttributes<EmployeeSkillAssessment>,
  InferCreationAttributes<EmployeeSkillAssessment>
> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare employee_id: ForeignKey<Employee['id']>;
  declare skill_id: ForeignKey<Skill['id']>;
  declare cycle_id: ForeignKey<AssessmentCycle['id']>;
  declare self_level: number;
  declare verified_level: CreationOptional<number | null>;
  declare evidence_url: CreationOptional<string | null>;
  declare evidence_note: CreationOptional<string | null>;
  declare status: CreationOptional<AssessmentStatus>;
  declare verified_by_user_id: CreationOptional<ForeignKey<User['id']> | null>;
  declare verified_at: CreationOptional<Date | null>;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;

  declare employee?: NonAttribute<Employee>;
  declare skill?: NonAttribute<Skill>;
  declare cycle?: NonAttribute<AssessmentCycle>;
}

EmployeeSkillAssessment.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    employee_id: { type: DataTypes.INTEGER, allowNull: false },
    skill_id: { type: DataTypes.INTEGER, allowNull: false },
    cycle_id: { type: DataTypes.INTEGER, allowNull: false },
    self_level: { type: DataTypes.TINYINT, allowNull: false },
    verified_level: { type: DataTypes.TINYINT, allowNull: true },
    evidence_url: { type: DataTypes.STRING(1000), allowNull: true },
    evidence_note: { type: DataTypes.STRING(1000), allowNull: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'SELF_RATED' },
    verified_by_user_id: { type: DataTypes.INTEGER, allowNull: true },
    verified_at: { type: DataTypes.DATE, allowNull: true },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'EmployeeSkillAssessments',
    modelName: 'EmployeeSkillAssessment',
  }
);
