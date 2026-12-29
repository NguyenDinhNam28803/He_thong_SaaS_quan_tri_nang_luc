import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';
import { Skill } from './Skill.model';

export class SkillLevelDefinition extends Model<
  InferAttributes<SkillLevelDefinition>,
  InferCreationAttributes<SkillLevelDefinition>
> {
  declare id: CreationOptional<number>;
  declare skill_id: ForeignKey<Skill['id']>;
  declare level: number;
  declare guiding_phrase: string;
  declare criteria_description: string;
}

SkillLevelDefinition.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    skill_id: { type: DataTypes.INTEGER, allowNull: false },
    level: { type: DataTypes.TINYINT, allowNull: false },
    guiding_phrase: { type: DataTypes.STRING(255), allowNull: false },
    criteria_description: { type: DataTypes.STRING(2000), allowNull: false },
  },
  {
    sequelize,
    tableName: 'SkillLevelDefinitions',
    modelName: 'SkillLevelDefinition',
    timestamps: false,
  }
);
