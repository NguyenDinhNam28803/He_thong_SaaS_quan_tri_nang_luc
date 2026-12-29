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
import { JobRole } from './JobRole.model';
import { Organization } from './Organization.model';
import { Skill } from './Skill.model';

export class RoleSkillRequirement extends Model<
  InferAttributes<RoleSkillRequirement>,
  InferCreationAttributes<RoleSkillRequirement>
> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare job_role_id: ForeignKey<JobRole['id']>;
  declare skill_id: ForeignKey<Skill['id']>;
  declare target_level: number;
  declare is_mandatory: CreationOptional<boolean>;
  declare created_at: CreationOptional<Date>;

  declare skill?: NonAttribute<Skill>;
}

RoleSkillRequirement.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    job_role_id: { type: DataTypes.INTEGER, allowNull: false },
    skill_id: { type: DataTypes.INTEGER, allowNull: false },
    target_level: { type: DataTypes.TINYINT, allowNull: false },
    is_mandatory: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'RoleSkillRequirements',
    modelName: 'RoleSkillRequirement',
    updatedAt: false,
  }
);
