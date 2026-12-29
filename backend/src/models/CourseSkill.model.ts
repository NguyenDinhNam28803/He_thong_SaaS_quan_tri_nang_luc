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
import { Skill } from './Skill.model';
import { TrainingCourse } from './TrainingCourse.model';

export class CourseSkill extends Model<
  InferAttributes<CourseSkill>,
  InferCreationAttributes<CourseSkill>
> {
  declare id: CreationOptional<number>;
  declare organization_id: ForeignKey<Organization['id']>;
  declare course_id: ForeignKey<TrainingCourse['id']>;
  declare skill_id: ForeignKey<Skill['id']>;
  declare from_level: number;
  declare to_level: number;

  declare course?: NonAttribute<TrainingCourse>;
  declare skill?: NonAttribute<Skill>;
}

CourseSkill.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: false },
    course_id: { type: DataTypes.INTEGER, allowNull: false },
    skill_id: { type: DataTypes.INTEGER, allowNull: false },
    from_level: { type: DataTypes.TINYINT, allowNull: false },
    to_level: { type: DataTypes.TINYINT, allowNull: false },
  },
  {
    sequelize,
    tableName: 'CourseSkills',
    modelName: 'CourseSkill',
    timestamps: false,
  }
);
