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
import { CompetencyFramework } from './CompetencyFramework.model';
import { Organization } from './Organization.model';

export class Skill extends Model<InferAttributes<Skill>, InferCreationAttributes<Skill>> {
  declare id: CreationOptional<number>;
  declare organization_id: CreationOptional<ForeignKey<Organization['id']> | null>;
  declare framework_id: ForeignKey<CompetencyFramework['id']>;
  declare code: string;
  declare name: string;
  declare category: string;
  declare subcategory: CreationOptional<string | null>;
  declare description: CreationOptional<string | null>;
  declare min_level: number;
  declare max_level: number;
  declare created_at: CreationOptional<Date>;
  declare updated_at: CreationOptional<Date>;

  declare framework?: NonAttribute<CompetencyFramework>;
}

Skill.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    organization_id: { type: DataTypes.INTEGER, allowNull: true },
    framework_id: { type: DataTypes.INTEGER, allowNull: false },
    code: { type: DataTypes.STRING(20), allowNull: false },
    name: { type: DataTypes.STRING(200), allowNull: false },
    category: { type: DataTypes.STRING(150), allowNull: false },
    subcategory: { type: DataTypes.STRING(150), allowNull: true },
    description: { type: DataTypes.STRING(2000), allowNull: true },
    min_level: { type: DataTypes.TINYINT, allowNull: false },
    max_level: { type: DataTypes.TINYINT, allowNull: false },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Skills',
    modelName: 'Skill',
  }
);
