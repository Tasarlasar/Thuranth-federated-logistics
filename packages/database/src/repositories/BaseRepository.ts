import { Repository, EntityTarget, DataSource, QueryRunner } from 'typeorm';
import { PaginationParams, PaginatedResponse } from '@thuranth/shared-types';

export abstract class BaseRepository<T> {
  protected repository: Repository<T>;
  protected dataSource: DataSource;

  constructor(entity: EntityTarget<T>, dataSource: DataSource) {
    this.dataSource = dataSource;
    this.repository = dataSource.getRepository(entity);
  }

  /**
   * Create a new entity
   */
  async create(data: Partial<T>): Promise<T> {
    try {
      const entity = this.repository.create(data as any);
      const saved = await this.repository.save(entity);
      return Array.isArray(saved) ? saved[0] : saved;
    } catch (error) {
      throw new Error(`Failed to create entity: ${error.message}`);
    }
  }

  /**
   * Find entity by ID
   */
  async findById(id: string): Promise<T | null> {
    try {
      return await this.repository.findOne({ where: { id } as any });
    } catch (error) {
      throw new Error(`Failed to find entity by ID: ${error.message}`);
    }
  }

  /**
   * Find all entities with optional pagination
   */
  async findAll(pagination?: PaginationParams): Promise<PaginatedResponse<T>> {
    try {
      const queryBuilder = this.repository.createQueryBuilder('entity');

      if (pagination) {
        const { page, limit, sortBy, sortOrder } = pagination;
        const skip = (page - 1) * limit;

        queryBuilder.skip(skip).take(limit);

        if (sortBy) {
          queryBuilder.orderBy(`entity.${sortBy}`, sortOrder || 'ASC');
        }
      }

      const [items, total] = await queryBuilder.getManyAndCount();
      const totalPages = pagination ? Math.ceil(total / pagination.limit) : 1;

      return {
        items,
        total,
        page: pagination?.page || 1,
        limit: pagination?.limit || total,
        totalPages,
      };
    } catch (error) {
      throw new Error(`Failed to find entities: ${error.message}`);
    }
  }

  /**
   * Update entity by ID
   */
  async update(id: string, data: Partial<T>): Promise<T | null> {
    try {
      await this.repository.update(id, data as any);
      return await this.findById(id);
    } catch (error) {
      throw new Error(`Failed to update entity: ${error.message}`);
    }
  }

  /**
   * Delete entity by ID
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await this.repository.delete(id);
      return result.affected > 0;
    } catch (error) {
      throw new Error(`Failed to delete entity: ${error.message}`);
    }
  }

  /**
   * Execute operation within a transaction
   */
  async withTransaction<R>(operation: (queryRunner: QueryRunner) => Promise<R>): Promise<R> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await operation(queryRunner);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Check if entity exists by ID
   */
  async exists(id: string): Promise<boolean> {
    try {
      const count = await this.repository.count({ where: { id } as any });
      return count > 0;
    } catch (error) {
      throw new Error(`Failed to check entity existence: ${error.message}`);
    }
  }

  /**
   * Count entities with optional conditions
   */
  async count(conditions?: Partial<T>): Promise<number> {
    try {
      return await this.repository.count({ where: conditions as any });
    } catch (error) {
      throw new Error(`Failed to count entities: ${error.message}`);
    }
  }
}