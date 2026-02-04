import { DataSource } from 'typeorm';
import { BaseRepository } from './BaseRepository';

// Simple test entity without relations
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('test_entities')
class TestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  value: number;
}

// Mock repository for testing
class TestRepository extends BaseRepository<TestEntity> {
  constructor(dataSource: DataSource) {
    super(TestEntity, dataSource);
  }
}

describe('BaseRepository', () => {
  let dataSource: DataSource;
  let repository: TestRepository;

  beforeAll(async () => {
    // Create in-memory SQLite database for testing
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      entities: [TestEntity],
      synchronize: true,
      logging: false,
    });

    await dataSource.initialize();
    repository = new TestRepository(dataSource);
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  describe('CRUD operations', () => {
    it('should create and retrieve an entity', async () => {
      const entityData = {
        name: 'Test Entity',
        value: 42,
      };

      const created = await repository.create(entityData);
      expect(created).toBeDefined();
      expect(created.id).toBeDefined();
      expect(created.name).toBe(entityData.name);
      expect(created.value).toBe(entityData.value);

      const retrieved = await repository.findById(created.id);
      expect(retrieved).toBeDefined();
      expect(retrieved?.name).toBe(entityData.name);
      expect(retrieved?.value).toBe(entityData.value);
    });

    it('should update an entity', async () => {
      const entityData = {
        name: 'Update Test Entity',
        value: 100,
      };

      const created = await repository.create(entityData);
      const updated = await repository.update(created.id, { value: 200 });
      
      expect(updated).toBeDefined();
      expect(updated?.value).toBe(200);
      expect(updated?.name).toBe(entityData.name);
    });

    it('should delete an entity', async () => {
      const entityData = {
        name: 'Delete Test Entity',
        value: 300,
      };

      const created = await repository.create(entityData);
      const deleted = await repository.delete(created.id);
      
      expect(deleted).toBe(true);
      
      const retrieved = await repository.findById(created.id);
      expect(retrieved).toBeNull();
    });

    it('should check entity existence', async () => {
      const entityData = {
        name: 'Exists Test Entity',
        value: 400,
      };

      const created = await repository.create(entityData);
      const exists = await repository.exists(created.id);
      
      expect(exists).toBe(true);
      
      const notExists = await repository.exists('non-existent-id');
      expect(notExists).toBe(false);
    });

    it('should count entities', async () => {
      const initialCount = await repository.count();
      
      const entityData = {
        name: 'Count Test Entity',
        value: 500,
      };

      await repository.create(entityData);
      const newCount = await repository.count();
      
      expect(newCount).toBe(initialCount + 1);
    });
  });

  describe('Error handling', () => {
    it('should handle creation errors gracefully', async () => {
      // Try to create with invalid data (missing required fields)
      await expect(repository.create({})).rejects.toThrow();
    });

    it('should handle non-existent entity updates', async () => {
      const result = await repository.update('non-existent-id', { name: 'Updated' });
      expect(result).toBeNull();
    });

    it('should handle non-existent entity deletion', async () => {
      const result = await repository.delete('non-existent-id');
      expect(result).toBe(false);
    });
  });

  describe('Pagination', () => {
    beforeEach(async () => {
      // Clean up before each test
      await dataSource.query('DELETE FROM test_entities');
      
      // Create test data
      for (let i = 1; i <= 5; i++) {
        await repository.create({
          name: `Entity ${i}`,
          value: i * 10,
        });
      }
    });

    it('should return paginated results', async () => {
      const result = await repository.findAll({
        page: 1,
        limit: 2,
        sortBy: 'value',
        sortOrder: 'ASC',
      });

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(5);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(2);
      expect(result.totalPages).toBe(3);
      expect(result.items[0].value).toBe(10);
      expect(result.items[1].value).toBe(20);
    });

    it('should return second page of results', async () => {
      const result = await repository.findAll({
        page: 2,
        limit: 2,
        sortBy: 'value',
        sortOrder: 'ASC',
      });

      expect(result.items).toHaveLength(2);
      expect(result.page).toBe(2);
      expect(result.items[0].value).toBe(30);
      expect(result.items[1].value).toBe(40);
    });
  });
});