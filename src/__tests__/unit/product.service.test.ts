import { productService } from "@v1/public/product/product.service";
import {
  createTestUser,
  createTestOrg,
  createTestMember,
  createTestCategory,
  createTestSupplier,
  createTestProduct,
  cleanupTestData,
} from "../helpers";

beforeEach(async () => await cleanupTestData());
afterAll(async () => await cleanupTestData());

describe("Product Service — createProduct()", () => {
  it("should create a product successfully", async () => {
    const user = await createTestUser();
    const org = await createTestOrg();
    const category = await createTestCategory(org.id);
    const supplier = await createTestSupplier(org.id);

    const product = await productService.createProduct(
      {
        name: "Test Product",
        sku: "TEST-001",
        unit: "piece",
        costPrice: 1000,
        sellingPrice: 150,
        categoryId: category.id,
        supplierId: supplier.id,
      },
      org.id,
      user.id,
    );

    expect(product.name).toBe("Test Product");
    expect(product.sku).toBe("TEST-001");
    expect(product.costPrice).toBe(1000);
  });

  it("should create a product with variants", async () => {
    const user = await createTestUser();
    const org = await createTestOrg();

    const product = await productService.createProduct(
      {
        name: "Phone",
        unit: "piece",
        costPrice: 100000,
        sellingPrice: 150000,
        variants: [
          {
            name: "Black",
            costPrice: 100000,
            sellingPrice: 150000,
            attributes: { color: "Black" },
          },
          {
            name: "White",
            costPrice: 100000,
            sellingPrice: 155000,
            attributes: { color: "White" },
          },
        ],
      },
      org.id,
      user.id,
    );

    expect(product.variants).toHaveLength(2);
    expect(product.variants[0].name).toBe("Black");
  });
});

describe("Product Service — getProducts()", () => {
  it("should return paginated products", async () => {
    const user = await createTestUser();
    const org = await createTestOrg();

    await createTestProduct(org.id);
    await createTestProduct(org.id);
    await createTestProduct(org.id);

    const result = await productService.getProducts(org.id, {
      page: 1,
      limit: 2,
    });
    expect(result.products).toHaveLength(2);
    expect(result.pagination.total).toBe(3);
    expect(result.pagination.totalPages).toBe(2);
  });

  it("should filter products by search term", async () => {
    const user = await createTestUser();
    const org = await createTestOrg();

    await productService.createProduct(
      { name: "Laptop", unit: "piece", costPrice: 0, sellingPrice: 0 },
      org.id,
      user.id,
    );
    await productService.createProduct(
      { name: "Phone", unit: "piece", costPrice: 0, sellingPrice: 0 },
      org.id,
      user.id,
    );

    const result = await productService.getProducts(org.id, {
      search: "Laptop",
      page: 1,
      limit: 10,
    });
    expect(result.products).toHaveLength(1);
    expect(result.products[0].name).toBe("Laptop");
  });
});

describe("Product Service — deleteProduct()", () => {
  it("should soft delete a product (isActive = false)", async () => {
    const user = await createTestUser();
    const org = await createTestOrg();
    const product = await createTestProduct(org.id);

    await productService.deleteProduct(product.id, org.id, user.id);

    const result = await productService.getProducts(org.id, {
      isActive: false,
      page: 1,
      limit: 10,
    });
    const deleted = result.products.find((p) => p.id === product.id);
    expect(deleted?.isActive).toBe(false);
  });
});
