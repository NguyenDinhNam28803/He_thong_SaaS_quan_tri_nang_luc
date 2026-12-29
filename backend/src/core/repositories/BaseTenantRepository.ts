import {
  Attributes,
  CountOptions,
  CreateOptions,
  CreationAttributes,
  DestroyOptions,
  FindOptions,
  Model,
  ModelStatic,
  UpdateOptions,
  WhereOptions,
} from 'sequelize';

/**
 * BaseTenantRepository:
 * Lớp truy cập dữ liệu cơ sở cho mô hình SaaS Multi-tenant (Shared Database, Shared Schema).
 * Tự động ép buộc và chèn điều kiện `organization_id` vào mọi truy vấn Sequelize để chống rò rỉ dữ liệu chéo Tenant.
 */
export abstract class BaseTenantRepository<TModel extends Model> {
  protected readonly model: ModelStatic<TModel>;

  constructor(model: ModelStatic<TModel>) {
    this.model = model;
  }

  protected withTenantWhere(
    organizationId: number,
    where?: WhereOptions<Attributes<TModel>>
  ): WhereOptions<Attributes<TModel>> {
    return {
      ...(where || {}),
      organization_id: organizationId,
    } as WhereOptions<Attributes<TModel>>;
  }

  async findAllByTenant(
    organizationId: number,
    options: FindOptions<Attributes<TModel>> = {}
  ): Promise<TModel[]> {
    return this.model.findAll({
      ...options,
      where: this.withTenantWhere(organizationId, options.where),
    });
  }

  async findOneByTenant(
    organizationId: number,
    options: FindOptions<Attributes<TModel>> = {}
  ): Promise<TModel | null> {
    return this.model.findOne({
      ...options,
      where: this.withTenantWhere(organizationId, options.where),
    });
  }

  async findByIdByTenant(
    organizationId: number,
    id: number,
    options: Omit<FindOptions<Attributes<TModel>>, 'where'> = {}
  ): Promise<TModel | null> {
    return this.model.findOne({
      ...options,
      where: this.withTenantWhere(organizationId, { id } as unknown as WhereOptions<Attributes<TModel>>),
    });
  }

  async createForTenant(
    organizationId: number,
    payload: Omit<CreationAttributes<TModel>, 'organization_id'>,
    options?: CreateOptions<Attributes<TModel>>
  ): Promise<TModel> {
    return this.model.create(
      {
        ...payload,
        organization_id: organizationId,
      } as unknown as CreationAttributes<TModel>,
      options
    );
  }

  async updateByIdForTenant(
    organizationId: number,
    id: number,
    payload: Partial<Attributes<TModel>>,
    options?: Omit<UpdateOptions<Attributes<TModel>>, 'where'>
  ): Promise<[affectedCount: number]> {
    const safePayload = { ...payload } as Record<string, unknown>;
    delete safePayload.organization_id;

    return this.model.update(safePayload as Partial<Attributes<TModel>>, {
      ...options,
      where: this.withTenantWhere(organizationId, { id } as unknown as WhereOptions<Attributes<TModel>>),
    });
  }

  async deleteByIdForTenant(
    organizationId: number,
    id: number,
    options?: Omit<DestroyOptions<Attributes<TModel>>, 'where'>
  ): Promise<number> {
    return this.model.destroy({
      ...options,
      where: this.withTenantWhere(organizationId, { id } as unknown as WhereOptions<Attributes<TModel>>),
    });
  }

  async countByTenant(
    organizationId: number,
    options: CountOptions<Attributes<TModel>> = {}
  ): Promise<number> {
    return this.model.count({
      ...options,
      where: this.withTenantWhere(organizationId, options.where),
    });
  }
}
