import { prisma } from "@lib/prisma";

export interface DashboardMetrics {
  revenue: {
    current: number;
    previous: number;
    change: number;
  };
  orders: {
    current: number;
    previous: number;
    change: number;
  };
  customers: {
    current: number;
    previous: number;
    change: number;
  };
  averageOrderValue: {
    current: number;
    previous: number;
    change: number;
  };
  conversionRate: {
    current: number;
    previous: number;
    change: number;
  };
  topProducts: Array<{
    id: string;
    name: string;
    revenue: number;
    quantity: number;
    growth: number;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    timestamp: string;
  }>;
}

export interface RevenueData {
  date: string;
  revenue: number;
  subscriptions: number;
  oneTime: number;
}

export interface CustomerAcquisitionData {
  date: string;
  newCustomers: number;
  churnedCustomers: number;
}

export interface TopCustomer {
  id: string;
  name: string;
  email: string;
  totalSpent: number;
  subscriptionPlan: string;
}

export interface InventoryAnalytics {
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  reorderNeededItems: number;
  inventoryTurnover: number;
  topProductsByValue: Array<{
    id: string;
    name: string;
    value: number;
    quantity: number;
  }>;
}

export interface SalesChannelAnalytics {
  channel: string;
  revenue: number;
  orders: number;
  averageOrderValue: number;
}

export interface ProductAnalytics {
  productId: string;
  name: string;
  revenue: number;
  quantitySold: number;
  profitMargin: number;
  growth: number;
}

export interface AnalyticsFilters {
  dateRange?: {
    from?: string;
    to?: string;
  };
  granularity?: "day" | "week" | "month" | "year";
  categoryId?: string;
  productId?: string;
  customerId?: string;
  warehouseId?: string;
  channel?: string;
}

export const analyticsService = {
  
  async getDashboardMetrics(
    organizationId: string,
    filters?: AnalyticsFilters,
  ): Promise<DashboardMetrics> {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );
    const previousMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1,
    );
    const previousMonthEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
      999,
    );

    // Get revenue data
    const [currentMonthRevenue, previousMonthRevenue] = await Promise.all([
      this.getRevenueForPeriod(
        organizationId,
        currentMonthStart,
        currentMonthEnd,
      ),
      this.getRevenueForPeriod(
        organizationId,
        previousMonthStart,
        previousMonthEnd,
      ),
    ]);

    // Get orders data
    const [currentMonthOrders, previousMonthOrders] = await Promise.all([
      this.getOrdersForPeriod(
        organizationId,
        currentMonthStart,
        currentMonthEnd,
      ),
      this.getOrdersForPeriod(
        organizationId,
        previousMonthStart,
        previousMonthEnd,
      ),
    ]);

    // Get customers data
    const [currentMonthCustomers, previousMonthCustomers] = await Promise.all([
      this.getCustomersForPeriod(
        organizationId,
        currentMonthStart,
        currentMonthEnd,
      ),
      this.getCustomersForPeriod(
        organizationId,
        previousMonthStart,
        previousMonthEnd,
      ),
    ]);

    // Calculate average order value
    const currentAOV =
      currentMonthOrders.count > 0
        ? currentMonthRevenue.total / currentMonthOrders.count
        : 0;
    const previousAOV =
      previousMonthOrders.count > 0
        ? previousMonthRevenue.total / previousMonthOrders.count
        : 0;

    // Get top products
    const topProducts = await this.getTopProducts(
      organizationId,
      currentMonthStart,
      currentMonthEnd,
    );

    // Get recent activity
    const recentActivity = await this.getRecentActivity(organizationId);

    return {
      revenue: {
        current: currentMonthRevenue.total,
        previous: previousMonthRevenue.total,
        change: this.calculateChange(
          currentMonthRevenue.total,
          previousMonthRevenue.total,
        ),
      },
      orders: {
        current: currentMonthOrders.count,
        previous: previousMonthOrders.count,
        change: this.calculateChange(
          currentMonthOrders.count,
          previousMonthOrders.count,
        ),
      },
      customers: {
        current: currentMonthCustomers.count,
        previous: previousMonthCustomers.count,
        change: this.calculateChange(
          currentMonthCustomers.count,
          previousMonthCustomers.count,
        ),
      },
      averageOrderValue: {
        current: currentAOV,
        previous: previousAOV,
        change: this.calculateChange(currentAOV, previousAOV),
      },
      conversionRate: {
        current: 3.2, // Placeholder - would need visitor data
        previous: 2.7,
        change: 0.5,
      },
      topProducts,
      recentActivity,
    };
  },

  async getRevenueData(
    organizationId: string,
    filters?: AnalyticsFilters,
  ): Promise<RevenueData[]> {
    const { from, to } = this.parseDateRange(filters);
    const granularity = filters?.granularity || "month";

    // Get sales data grouped by date
    const sales = await prisma.sale.findMany({
      where: {
        organizationId,
        createdAt: {
          gte: from,
          lte: to,
        },
        status: "COMPLETED",
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    // Group by date based on granularity
    const groupedData = this.groupSalesByDate(sales, granularity);

    return groupedData.map((group) => ({
      date: this.formatDateForGranularity(group.date, granularity),
      revenue: group.totalAmount,
      subscriptions: 0, // Placeholder - would need subscription data
      oneTime: group.totalAmount, // Assuming all are one-time for now
    }));
  },

  async getCustomerAcquisition(
    organizationId: string,
    filters?: AnalyticsFilters,
  ): Promise<CustomerAcquisitionData[]> {
    const { from, to } = this.parseDateRange(filters);
    const granularity = filters?.granularity || "month";

    // Get new customers
    const newCustomers = await prisma.customer.findMany({
      where: {
        organizationId,
        createdAt: {
          gte: from,
          lte: to,
        },
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    // Group by date
    const groupedData = this.groupByDate(
      newCustomers,
      granularity,
      "createdAt",
    );

    return groupedData.map((group) => ({
      date: this.formatDateForGranularity(group.date, granularity),
      newCustomers: group.count,
      churnedCustomers: 0, // Placeholder - would need churn calculation logic
    }));
  },

  async getTopCustomers(
    organizationId: string,
    filters?: AnalyticsFilters,
  ): Promise<TopCustomer[]> {
    const { from, to } = this.parseDateRange(filters);

    // Get top customers by total spent
    const topCustomers = await prisma.customer.findMany({
      where: {
        organizationId,
        sales: {
          some: {
            createdAt: {
              gte: from,
              lte: to,
            },
            status: "COMPLETED",
          },
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        sales: {
          where: {
            createdAt: {
              gte: from,
              lte: to,
            },
            status: "COMPLETED",
          },
          select: {
            totalAmount: true,
          },
        },
      },
      orderBy: {
        sales: {
          _count: "desc",
        },
      },
      take: 10,
    });

    return topCustomers.map((customer) => ({
      id: customer.id,
      name: `${customer.firstName} ${customer.lastName || ""}`.trim(),
      email: customer.email || "",
      totalSpent: customer.sales.reduce(
        (sum, sale) => sum + sale.totalAmount,
        0,
      ),
      subscriptionPlan: "None", // Placeholder - would need subscription data
    }));
  },

  async getInventoryAnalytics(
    organizationId: string,
  ): Promise<InventoryAnalytics> {
    // Get inventory data
    const inventoryItems = await prisma.inventory.findMany({
      where: {
        product: {
          organizationId,
        },
      },
      include: {
        product: true,
        variant: true,
      },
    });

    // Calculate metrics
    let totalValue = 0;
    let lowStockItems = 0;
    let outOfStockItems = 0;
    let reorderNeededItems = 0;

    const productValues: Array<{
      id: string;
      name: string;
      value: number;
      quantity: number;
    }> = [];

    for (const item of inventoryItems) {
      const productName = item.variant?.name || item.product.name;
      const costPrice = item.variant?.costPrice || item.product.costPrice;
      const value = item.quantity * costPrice;

      totalValue += value;

      if (item.quantity <= 0) {
        outOfStockItems++;
      } else if (item.quantity <= item.lowStockAlert) {
        lowStockItems++;
      }

      if (item.quantity <= item.reorderPoint) {
        reorderNeededItems++;
      }

      productValues.push({
        id: item.productId,
        name: productName,
        value,
        quantity: item.quantity,
      });
    }

    // Get top products by value
    const topProductsByValue = productValues
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    // Calculate inventory turnover (placeholder)
    const inventoryTurnover = 4.2;

    return {
      totalValue,
      lowStockItems,
      outOfStockItems,
      reorderNeededItems,
      inventoryTurnover,
      topProductsByValue,
    };
  },

  async getSalesChannelAnalytics(
    organizationId: string,
    filters?: AnalyticsFilters,
  ): Promise<SalesChannelAnalytics[]> {
    const { from, to } = this.parseDateRange(filters);

    // Get sales by payment method (as proxy for channel)
    const salesByChannel = await prisma.sale.groupBy({
      by: ["paymentMethod"],
      where: {
        organizationId,
        createdAt: {
          gte: from,
          lte: to,
        },
        status: "COMPLETED",
      },
      _count: {
        id: true,
      },
      _sum: {
        totalAmount: true,
      },
    });

    return salesByChannel.map((channel) => ({
      channel: channel.paymentMethod,
      revenue: channel._sum.totalAmount || 0,
      orders: channel._count.id,
      averageOrderValue:
        channel._count.id > 0
          ? (channel._sum.totalAmount || 0) / channel._count.id
          : 0,
    }));
  },

  async getProductAnalytics(
    organizationId: string,
    filters?: AnalyticsFilters,
  ): Promise<ProductAnalytics[]> {
    const { from, to } = this.parseDateRange(filters);

    // Get product sales data
    const productSales = await prisma.saleItem.findMany({
      where: {
        sale: {
          organizationId,
          createdAt: {
            gte: from,
            lte: to,
          },
          status: "COMPLETED",
        },
      },
      include: {
        product: true,
        sale: true,
      },
    });

    // Group by product
    const productMap = new Map<string, ProductAnalytics>();

    for (const item of productSales) {
      const productId = item.productId;
      const revenue = item.totalAmount;
      const quantity = item.quantity;
      const costPrice = item.product.costPrice;
      const profitMargin =
        costPrice > 0
          ? ((item.unitPrice - costPrice) / item.unitPrice) * 100
          : 0;

      if (!productMap.has(productId)) {
        productMap.set(productId, {
          productId,
          name: item.product.name,
          revenue: 0,
          quantitySold: 0,
          profitMargin,
          growth: 0, // Would need historical data for growth calculation
        });
      }

      const product = productMap.get(productId)!;
      product.revenue += revenue;
      product.quantitySold += quantity;
    }

    return Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 20);
  },

  // Helper methods
  async getRevenueForPeriod(organizationId: string, start: Date, end: Date) {
    const result = await prisma.sale.aggregate({
      where: {
        organizationId,
        createdAt: {
          gte: start,
          lte: end,
        },
        status: "COMPLETED",
      },
      _sum: {
        totalAmount: true,
      },
      _count: {
        id: true,
      },
    });

    return {
      total: result._sum.totalAmount || 0,
      count: result._count.id,
    };
  },

  async getOrdersForPeriod(organizationId: string, start: Date, end: Date) {
    const result = await prisma.sale.count({
      where: {
        organizationId,
        createdAt: {
          gte: start,
          lte: end,
        },
        status: "COMPLETED",
      },
    });

    return { count: result };
  },

  async getCustomersForPeriod(organizationId: string, start: Date, end: Date) {
    const result = await prisma.customer.count({
      where: {
        organizationId,
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    return { count: result };
  },

  async getTopProducts(organizationId: string, start: Date, end: Date) {
    const productSales = await prisma.saleItem.groupBy({
      by: ["productId"],
      where: {
        sale: {
          organizationId,
          createdAt: {
            gte: start,
            lte: end,
          },
          status: "COMPLETED",
        },
      },
      _sum: {
        totalAmount: true,
        quantity: true,
      },
      orderBy: {
        _sum: {
          totalAmount: "desc",
        },
      },
      take: 5,
    });

    // Get product names
    const productIds = productSales.map((ps) => ps.productId);
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
      },
      select: {
        id: true,
        name: true,
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p.name]));

    return productSales.map((ps) => ({
      id: ps.productId,
      name: productMap.get(ps.productId) || "Unknown Product",
      revenue: ps._sum.totalAmount || 0,
      quantity: ps._sum.quantity || 0,
      growth: 0, // Would need historical data for growth calculation
    }));
  },

  async getRecentActivity(organizationId: string) {
    // Get recent sales
    const recentSales = await prisma.sale.findMany({
      where: {
        organizationId,
      },
      select: {
        id: true,
        reference: true,
        totalAmount: true,
        createdAt: true,
        customer: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
    });

    // Get recent inventory movements
    const recentMovements = await prisma.inventoryMovement.findMany({
      where: {
        inventory: {
          product: {
            organizationId,
          },
        },
      },
      select: {
        id: true,
        type: true,
        quantity: true,
        note: true,
        createdAt: true,
        inventory: {
          select: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
    });

    const salesActivities = recentSales.map((sale) => ({
      id: sale.id,
      type: "sale",
      title: `Sale #${sale.reference}`,
      description: sale.customer
        ? `Sale to ${sale.customer.firstName} ${sale.customer.lastName || ""}`
        : "Walk-in sale",
      timestamp: sale.createdAt.toISOString(),
    }));

    const movementActivities = recentMovements.map((movement) => ({
      id: movement.id,
      type: "inventory",
      title: `${movement.type} - ${movement.inventory.product.name}`,
      description:
        movement.note ||
        `${movement.quantity} units ${movement.type.toLowerCase()}`,
      timestamp: movement.createdAt.toISOString(),
    }));

    return [...salesActivities, ...movementActivities]
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )
      .slice(0, 10);
  },

  calculateChange(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  },

  parseDateRange(filters?: AnalyticsFilters): { from: Date; to: Date } {
    const now = new Date();
    const defaultFrom = new Date(now.getFullYear(), now.getMonth() - 6, 1); // Last 6 months by default
    const defaultTo = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );

    if (filters?.dateRange?.from && filters.dateRange.to) {
      return {
        from: new Date(filters.dateRange.from),
        to: new Date(filters.dateRange.to),
      };
    }

    return { from: defaultFrom, to: defaultTo };
  },

  groupSalesByDate(
    sales: Array<{ createdAt: Date; totalAmount: number }>,
    granularity: string,
  ) {
    const groups: Map<string, { date: Date; totalAmount: number }> = new Map();

    for (const sale of sales) {
      const date = this.getDateKey(sale.createdAt, granularity);
      const existing = groups.get(date);

      if (existing) {
        existing.totalAmount += sale.totalAmount;
      } else {
        groups.set(date, {
          date: sale.createdAt,
          totalAmount: sale.totalAmount,
        });
      }
    }

    return Array.from(groups.values()).sort(
      (a, b) => a.date.getTime() - b.date.getTime(),
    );
  },

  groupByDate<T>(
    items: T[],
    granularity: string,
    dateField: keyof T,
  ): Array<{ date: Date; count: number }> {
    const groups: Map<string, { date: Date; count: number }> = new Map();

    for (const item of items) {
      const dateValue = item[dateField];
      if (dateValue instanceof Date) {
        const date = this.getDateKey(dateValue, granularity);
        const existing = groups.get(date);

        if (existing) {
          existing.count += 1;
        } else {
          groups.set(date, {
            date: dateValue,
            count: 1,
          });
        }
      }
    }

    return Array.from(groups.values()).sort(
      (a, b) => a.date.getTime() - b.date.getTime(),
    );
  },

  getDateKey(date: Date, granularity: string): string {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const week = Math.floor((date.getDate() - 1) / 7) + 1;

    switch (granularity) {
      case "day":
        return `${year}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
      case "week":
        return `${year}-W${week.toString().padStart(2, "0")}`;
      case "month":
        return `${year}-${month.toString().padStart(2, "0")}`;
      case "year":
        return year.toString();
      default:
        return `${year}-${month.toString().padStart(2, "0")}`;
    }
  },

  formatDateForGranularity(date: Date, granularity: string): string {
    switch (granularity) {
      case "day":
        return date.toISOString().split("T")[0];
      case "week":
        const weekNumber = Math.floor((date.getDate() - 1) / 7) + 1;
        return `${date.getFullYear()}-W${weekNumber.toString().padStart(2, "0")}`;
      case "month":
        return date.toISOString().substring(0, 7); // YYYY-MM
      case "year":
        return date.getFullYear().toString();
      default:
        return date.toISOString().substring(0, 7);
    }
  },
};
